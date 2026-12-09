import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';

export interface AdmissionStep { step_id: number; order: number | null; name: string; icon: string | null; description: string | null }

/**
 * "Criar Etapa" e "Editar Etapa" do legado: título, ícone, passo (ordem neste processo) e descrição, que vai no
 * e-mail. Título, ícone e descrição pertencem à etapa e valem para todos os processos que a usam.
 */
@Component({
  selector: 'app-admission-step-form',
  standalone: true,
  imports: [FormsModule, InputComponent, RichTextComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="step-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (step()) {<div [class]="ui.notice + ' mb-0'">Título, ícone e descrição mudam a etapa em todos os processos que a usam; o passo vale só para este.</div>}
        <div>
          <alg-input mode="floating-label" label="Título da etapa *" name="name" maxlength="50" autocomplete="off" [(ngModel)]="name" data-testid="step-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div class="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2.5">
          <alg-input mode="floating-label" label="Ícone" name="icon" maxlength="50" autocomplete="off" [(ngModel)]="icon" data-testid="step-icon" />
          <div>
            <alg-input mode="floating-label" label="Passo (ordem) *" type="number" min="1" max="100" name="order" [(ngModel)]="order" data-testid="step-order" />
            @if (errors()['order']) {<div [class]="ui.fieldError">{{ errors()['order'] }}</div>}
          </div>
        </div>
        <div>
          <span class="mb-1 block text-[11px] font-semibold uppercase tracking-[.04em] text-ink-3">Descrição da etapa</span>
          <app-rich-text label="Descrição da etapa" placeholder="Essa descrição aparecerá no e-mail recebido." [value]="description" (valueChange)="description = $event" data-testid="step-description" />
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="step-save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class AdmissionStepFormComponent implements OnInit {
  readonly ui = ui;
  readonly processId = input.required<string | number>();
  readonly step = input<AdmissionStep | null>(null);
  readonly nextOrder = input(1);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  icon = '';
  order: number | string = 1;
  description = '';
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const step = this.step();
    this.order = step?.order ?? this.nextOrder();
    if (!step) return;
    this.name = step.name;
    this.icon = step.icon ?? '';
    this.description = step.description ?? '';
  }

  async save(): Promise<void> {
    const problems: Record<string, string> = {};
    const order = Number(this.order);
    if (!this.name.trim()) problems['name'] = 'Informe o título da etapa.';
    if (!Number.isInteger(order) || order < 1) problems['order'] = 'Informe o passo (1 ou mais).';
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    this.saving.set(true);
    this.error.set(null);
    const body = { name: this.name.trim(), icon: this.icon.trim() || null, description: this.description || null, order };
    try {
      const step = this.step();
      const result = step
        ? await this.api.update<CrudRow>(`admission-processes/${this.processId()}/steps`, step.step_id, body)
        : await this.api.create<CrudRow>(`admission-processes/${this.processId()}/steps`, body);
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
