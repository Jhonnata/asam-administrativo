import { Component, computed, effect, input, output, signal } from '@angular/core';
import { ui } from '../../ui/tw';

/**
 * Recorte de foto antes do envio (o legado usava o Croppie num modal). A API guarda a foto quadrada, então o
 * recorte é quadrado: arraste para posicionar, use o controle (ou a roda do mouse) para aproximar. Sai um JPEG
 * de até 512 px.
 */
@Component({
  selector: 'app-photo-crop',
  standalone: true,
  templateUrl: './photo-crop.component.html',
})
export class PhotoCropComponent {
  readonly ui = ui;
  readonly file = input.required<File>();
  readonly cropped = output<File>();
  readonly cancelled = output<void>();

  /** Lado do quadro e da área recortada, em px na tela. */
  private readonly box = 260;
  private readonly frame = 220;
  private readonly inset = 20;

  readonly url = signal('');
  readonly image = signal<HTMLImageElement | null>(null);
  readonly zoom = signal(1);
  readonly x = signal(0);
  readonly y = signal(0);
  /** Escala mínima: a imagem cobre o quadro recortado. */
  private readonly base = computed(() => {
    const img = this.image();
    return img ? this.frame / Math.min(img.naturalWidth, img.naturalHeight) : 1;
  });
  readonly scale = computed(() => this.base() * this.zoom());
  private drag: { id: number; startX: number; startY: number; x: number; y: number } | null = null;

  constructor() {
    effect(onCleanup => {
      const url = URL.createObjectURL(this.file());
      const img = new Image();
      img.onload = () => {
        this.url.set(url);
        this.image.set(img);
        this.zoom.set(1);
        this.center();
      };
      img.src = url;
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  start(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: this.x(), y: this.y() };
  }

  move(event: PointerEvent): void {
    if (!this.drag || this.drag.id !== event.pointerId) return;
    this.place(this.drag.x + event.clientX - this.drag.startX, this.drag.y + event.clientY - this.drag.startY);
  }

  end(event: PointerEvent): void {
    if (this.drag?.id === event.pointerId) this.drag = null;
  }

  wheel(event: WheelEvent): void {
    event.preventDefault();
    this.setZoom(this.zoom() * (event.deltaY < 0 ? 1.08 : 1 / 1.08));
  }

  /** Aproxima mantendo o centro do quadro no mesmo ponto da imagem. */
  setZoom(value: number): void {
    const zoom = Math.min(4, Math.max(1, value));
    const before = this.scale();
    const center = this.box / 2;
    const pointX = (center - this.x()) / before;
    const pointY = (center - this.y()) / before;
    this.zoom.set(zoom);
    this.place(center - pointX * this.scale(), center - pointY * this.scale());
  }

  async confirm(): Promise<void> {
    const img = this.image();
    if (!img) return;
    const scale = this.scale();
    const side = this.frame / scale;
    const sx = (this.inset - this.x()) / scale;
    const sy = (this.inset - this.y()) / scale;
    const size = Math.min(512, Math.round(side));
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, size, size);
    context.drawImage(img, sx, sy, side, side, 0, 0, size, size);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (blob) this.cropped.emit(new File([blob], 'foto.jpg', { type: 'image/jpeg' }));
  }

  private center(): void {
    const img = this.image();
    if (!img) return;
    const scale = this.scale();
    this.place((this.box - img.naturalWidth * scale) / 2, (this.box - img.naturalHeight * scale) / 2);
  }

  /** Posiciona sem deixar o quadro recortado sair da imagem. */
  private place(x: number, y: number): void {
    const img = this.image();
    if (!img) return;
    const scale = this.scale();
    const far = this.inset + this.frame;
    this.x.set(Math.min(this.inset, Math.max(far - img.naturalWidth * scale, x)));
    this.y.set(Math.min(this.inset, Math.max(far - img.naturalHeight * scale, y)));
  }
}
