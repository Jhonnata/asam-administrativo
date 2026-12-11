import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { CERTIFICATE_MAX_BYTES, CERTIFICATE_POSITIONS, CERTIFICATE_WILDCARDS } from '../../configs/courses.configs';
import { CertificateFormStore } from '../../states/certificate-form.store';

/**
 * Modelo de certificado como no legado: nome, texto com curingas e a imagem de fundo (png/jpg até 2 MB).
 * Na criação a imagem sobe logo depois do cadastro; na edição sobe na hora (como o dropzone do legado).
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-certificate-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  providers: [CertificateFormStore],
  templateUrl: './certificate-form.component.html',
})
export class CertificateFormComponent implements OnInit {
  readonly ui = ui;
  readonly positions = CERTIFICATE_POSITIONS;
  readonly wildcards = CERTIFICATE_WILDCARDS;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly store = inject(CertificateFormStore);
  private readonly aside = inject(AsideService);

  name = '';
  template = '';
  position: string | null = 'center';
  activated = true;
  file: File | null = null;
  readonly preview = signal<string | null>(null);
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.store.form().error);
  readonly errors = computed(() => this.store.form().errors);
  readonly clearError = this.store.clearError;

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.template = String(record['template'] ?? '');
    this.position = (record['position'] as string | null) ?? null;
    this.activated = record['activated'] !== false;
    this.preview.set((record['image_url'] as string | null) ?? null);
  }

  pick(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.take(target.files?.[0] ?? null);
    target.value = '';
  }

  drop(event: DragEvent): void {
    event.preventDefault();
    this.take(event.dataTransfer?.files?.[0] ?? null);
  }

  private take(file: File | null): void {
    if (!file) return;
    this.clearError('image');
    if (!/\.(png|jpe?g)$/i.test(file.name)) { this.store.setErrors({ ...this.errors(), image: 'Escolha uma imagem png/jpeg/jpg.' }); return; }
    if (file.size > CERTIFICATE_MAX_BYTES) { this.store.setErrors({ ...this.errors(), image: 'A imagem deve ter no máximo 2MB.' }); return; }
    this.file = file;
    this.preview.set(URL.createObjectURL(file));
  }

  async removeImage(): Promise<void> {
    const record = this.record();
    if (!record || !(await this.store.removeImage(record['id']))) return;
    this.preview.set(null);
    this.saved.emit({ ...record, image_url: null, image: null });
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o nome do curso.';
    if (!this.template.trim()) problems['template'] = 'Você deve informar o texto.';
    this.store.setErrors(problems);
    if (Object.keys(problems).length) return;

    const body: Record<string, unknown> = { name: this.name.trim(), template: this.template, position: this.position ?? null };
    const result = await this.store.save(record?.['id'] ?? null, record ? { ...body, activated: this.activated } : body, this.file);
    if (!result) return;
    this.saved.emit(result as CrudRow);
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}
