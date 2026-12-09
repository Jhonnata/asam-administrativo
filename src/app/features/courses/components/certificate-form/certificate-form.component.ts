import { HttpClient } from '@angular/common/http';
import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';

export const CERTIFICATE_POSITIONS = [{ id: 'left', text: 'Esquerda' }, { id: 'center', text: 'Centralizado' }, { id: 'right', text: 'Direita' }];
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * Modelo de certificado como no legado: nome, texto com curingas e a imagem de fundo (png/jpg até 2 MB).
 * Na criação a imagem sobe logo depois do cadastro; na edição sobe na hora (como o dropzone do legado).
 */
@Component({
  selector: 'app-certificate-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Certificado *" name="name" maxlength="50" autocomplete="off" placeholder="ex.: Modelo 1" [(ngModel)]="name" (ngModelChange)="clearError('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <alg-select-box mode="floating-label" label="Alinhamento" placeholder="Selecione" dropdown-parent="body" [data]="positions" field-value="id" field-text="text" name="position" [(ngModel)]="position" data-testid="field-position" />
        <label>
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Texto *</span>
          <textarea class="w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" name="template" rows="7" placeholder="Informe o texto." [(ngModel)]="template" (ngModelChange)="clearError('template')" data-testid="field-template"></textarea>
          @if (errors()['template']) {<div [class]="ui.fieldError">{{ errors()['template'] }}</div>}
        </label>
        <div class="rounded-[10px] border border-line bg-soft/50 p-3 text-[11px] text-ink-2" data-testid="certificate-wildcards">
          <strong>Curingas:</strong>
          <ul class="m-0 mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 pl-4 max-md:grid-cols-1">
            @for (item of wildcards; track item[1]) {<li><strong>{{ item[0] }}:</strong> {{ item[1] }}</li>}
          </ul>
        </div>
        <div>
          <p class="m-0 mb-2 text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Template</p>
          <label class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-line p-4 text-center hover:border-unip"
                 (dragover)="$event.preventDefault()" (drop)="drop($event)" data-testid="certificate-dropzone">
            @if (preview()) {<img class="max-h-40 max-w-full rounded border border-line object-contain" [src]="preview()" alt="Imagem do certificado" data-testid="certificate-preview">}
            <span class="text-[12px] font-semibold">Arraste o arquivo para fazer upload</span>
            <span class="text-[11px] text-ink-3">ou clique aqui para escolher manualmente</span>
            <input class="hidden" type="file" accept=".png,.jpg,.jpeg" (change)="pick($event)" data-testid="certificate-file">
          </label>
          <div class="mt-2 flex items-center justify-between gap-2">
            <small class="text-[11px] font-semibold text-ink-3">Escolha uma imagem png/jpeg/jpg com tamanho máximo de 2MB.</small>
            @if (record()?.['image_url'] && !file) {<button type="button" [class]="ui.btnLink + ' text-bad'" [disabled]="saving()" (click)="removeImage()" data-testid="certificate-remove-image">Remover imagem</button>}
          </div>
          @if (errors()['image']) {<div [class]="ui.fieldError">{{ errors()['image'] }}</div>}
        </div>
        @if (record()) {<alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : (record() ? 'Editar Certificado' : 'Criar Certificado') }}</button>
      </div>
    </form>
  `,
})
export class CertificateFormComponent implements OnInit {
  readonly ui = ui;
  readonly positions = CERTIFICATE_POSITIONS;
  readonly wildcards = [
    ['Curso', '{course}'], ['Duração do curso', '{duration}'], ['Data Início', '{startedAt}'],
    ['Horas', '{workload}'], ['Data Término', '{endedAt}'], ['Porcentagem hora', '{workloadPercent}'],
  ];
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly http = inject(HttpClient);
  private readonly aside = inject(AsideService);

  name = '';
  template = '';
  position: string | null = 'center';
  activated = true;
  file: File | null = null;
  readonly preview = signal<string | null>(null);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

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
    if (!/\.(png|jpe?g)$/i.test(file.name)) { this.errors.update(list => ({ ...list, image: 'Escolha uma imagem png/jpeg/jpg.' })); return; }
    if (file.size > MAX_BYTES) { this.errors.update(list => ({ ...list, image: 'A imagem deve ter no máximo 2MB.' })); return; }
    this.file = file;
    this.preview.set(URL.createObjectURL(file));
  }

  async removeImage(): Promise<void> {
    const record = this.record();
    if (!record) return;
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.delete(apiUrl(`certificates/${record['id']}/image`)));
      this.preview.set(null);
      this.saved.emit({ ...record, image_url: null, image: null });
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar o nome do curso.';
    if (!this.template.trim()) problems['template'] = 'Você deve informar o texto.';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const body: Record<string, unknown> = { name: this.name.trim(), template: this.template, position: this.position ?? null };
    this.saving.set(true);
    this.error.set(null);
    try {
      const result = record
        ? await this.api.update<CrudRow>('certificates', record['id'] as number, { ...body, activated: this.activated })
        : await this.api.create<CrudRow>('certificates', body);
      if (this.file) await this.api.upload(`certificates/${result['id']}/image`, 'image', this.file);
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  clearError(key: string): void {
    if (this.errors()[key]) this.errors.update(({ [key]: _, ...rest }) => rest);
  }

  close(): void { this.aside.close('custom'); }
}
