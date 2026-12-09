import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';

interface DraftStep { name: string; icon: string; description: string }

/**
 * Cadastro do processo de admissão como no legado: título e descrição (editor) e, na criação, as etapas
 * ("Add Passo": título, ícone e descrição de cada uma, na ordem em que aparecem). Na edição só título,
 * descrição e situação; as etapas se mudam na aba Etapas do processo.
 */
@Component({
  selector: 'app-admission-process-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent, RichTextComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input mode="floating-label" label="Título *" name="name" maxlength="100" autocomplete="off" [(ngModel)]="name" (ngModelChange)="clearError('name')" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div>
          <span [class]="caption">Descrição *</span>
          <app-rich-text label="Descrição" placeholder="Informe uma breve descrição." [value]="description" (valueChange)="description = $event; clearError('description')" data-testid="field-description" />
          @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
        </div>
        @if (record()) {
          <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />
        } @else {
          <section class="grid gap-3" data-testid="new-steps">
            <div class="flex items-center justify-between border-y border-line py-2">
              <span class="text-[12px] font-semibold text-ink">Etapas</span>
              <button type="button" [class]="ui.btnOutline" (click)="addStep()" data-testid="add-draft-step">+ Add passo</button>
            </div>
            @if (errors()['steps']) {<div [class]="ui.fieldError">{{ errors()['steps'] }}</div>}
            @for (step of steps(); track $index; let index = $index) {
              <div class="grid gap-3 rounded-lg border border-line p-3.5" [attr.data-testid]="'draft-step-' + index">
                <div class="flex items-center justify-between">
                  <span class="text-[12.5px] font-semibold text-ink">Etapa {{ index + 1 }}</span>
                  <button type="button" [class]="ui.btnLink + ' text-bad!'" (click)="removeStep(index)" [attr.data-testid]="'remove-draft-step-' + index">Remover</button>
                </div>
                <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2.5 max-md:grid-cols-1">
                  <alg-input mode="floating-label" label="Título da etapa *" maxlength="50" [name]="'step_name_' + index" [ngModel]="step.name" (ngModelChange)="patch(index, 'name', $event)" [attr.data-testid]="'draft-step-name-' + index" />
                  <alg-input mode="floating-label" label="Ícone" maxlength="50" [name]="'step_icon_' + index" [ngModel]="step.icon" (ngModelChange)="patch(index, 'icon', $event)" />
                </div>
                @if (errors()['steps.' + index + '.name']) {<div [class]="ui.fieldError">{{ errors()['steps.' + index + '.name'] }}</div>}
                <div>
                  <span [class]="caption">Descrição da etapa (aparece no e-mail recebido)</span>
                  <app-rich-text label="Descrição da etapa" [value]="step.description" (valueChange)="patch(index, 'description', $event)" />
                </div>
              </div>
            }
          </section>
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class AdmissionProcessFormComponent implements OnInit {
  readonly ui = ui;
  readonly caption = 'mb-1 block text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3';

  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  description = '';
  activated = true;
  readonly steps = signal<DraftStep[]>([{ name: '', icon: '', description: '' }]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = String(record['name'] ?? '');
    this.description = String(record['description'] ?? '');
    this.activated = record['activated'] !== false;
  }

  addStep(): void {
    this.steps.update(steps => [...steps, { name: '', icon: '', description: '' }]);
  }

  removeStep(index: number): void {
    this.steps.update(steps => steps.filter((_, i) => i !== index));
  }

  patch(index: number, key: keyof DraftStep, value: string): void {
    this.steps.update(steps => steps.map((step, i) => (i === index ? { ...step, [key]: value ?? '' } : step)));
    if (key === 'name') this.clearError(`steps.${index}.name`);
  }

  async save(): Promise<void> {
    const record = this.record();
    const problems: Record<string, string> = {};
    if (!this.name.trim()) problems['name'] = 'Você deve informar um título.';
    if (!this.plain(this.description)) problems['description'] = 'Informe uma breve descrição.';
    if (!record) {
      if (!this.steps().length) problems['steps'] = 'Adicione ao menos uma etapa.';
      this.steps().forEach((step, index) => { if (!step.name.trim()) problems[`steps.${index}.name`] = 'Informe o título da etapa.'; });
    }
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    this.saving.set(true);
    this.error.set(null);
    try {
      const body: Record<string, unknown> = { name: this.name.trim(), description: this.description };
      const result = record
        ? await this.api.update<CrudRow>('admission-processes', record['id'] as number, { ...body, activated: this.activated })
        : await this.api.create<CrudRow>('admission-processes', {
          ...body,
          steps: this.steps().map((step, index) => ({ name: step.name.trim(), icon: step.icon.trim() || null, description: step.description || null, order: index + 1 })),
        });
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

  private plain(html: string): string {
    return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
  }
}
