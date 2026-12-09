import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { SafeHtmlPipe } from '../../../../shared/pipes/safe-html.pipe';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { AdmissionStep, AdmissionStepFormComponent } from '../admission-step-form/admission-step-form.component';
import { CrudRow } from '../../../crud/crud.models';

interface CatalogStep { id: number; name: string; icon: string | null; description: string | null }

/**
 * Etapas de um processo de admissão como na linha expandida do legado: um cartão por etapa ("Nº Etapa: nome" e a
 * descrição) com Editar e Remover; "Adicionar etapa" cria uma etapa nova; e uma etapa já existente se inclui pela
 * busca, informando o passo.
 */
@Component({
  selector: 'app-admission-steps',
  standalone: true,
  imports: [FormsModule, SelectBox, InputComponent, SafeHtmlPipe],
  template: `
    <div class="grid gap-3 p-3.5" data-testid="admission-steps">
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      @if (notice()) {<div [class]="ui.notice + ' mb-0'" role="status">{{ notice() }}</div>}
      @if (canEdit()) {
        <div class="flex flex-wrap items-start gap-2">
          <button type="button" [class]="ui.btnPrimary + ' h-[38px]'" (click)="openForm(null)" data-testid="create-step">+ Adicionar etapa</button>
          <div class="ml-auto flex flex-wrap items-start gap-2">
            <alg-select-box class="w-72" mode="floating-label" label="Incluir etapa existente" placeholder="Procurar na base de dados" [data]="available()" field-value="id" field-text="name" [filter]="true" dropdown-parent="body" [ngModel]="choice()" (ngModelChange)="choice.set($event)" data-testid="step-choice" />
            <alg-input class="w-28" mode="floating-label" label="Nº da etapa" type="number" min="1" max="100" name="choice-order" [ngModel]="choiceOrder()" (ngModelChange)="choiceOrder.set($event)" data-testid="step-choice-order" />
            <button type="button" [class]="ui.btnOutline + ' h-[38px]'" [disabled]="!choice() || busy()" (click)="add()" data-testid="add-step">Incluir</button>
          </div>
        </div>
      }
      @for (step of steps(); track step.step_id) {
        <article class="rounded-lg border border-line" [attr.data-testid]="'step-' + step.step_id">
          <header class="flex items-center gap-2 border-b border-line px-3.5 py-2">
            <span class="grid size-6 shrink-0 place-items-center rounded-full bg-unip-light text-[11px] font-bold text-unip">{{ step.order }}</span>
            <h3 class="m-0 min-w-0 flex-1 truncate text-[13px] font-semibold text-ink">{{ step.order }}ª Etapa: {{ step.name }}</h3>
            @if (step.icon) {<span class="text-[11px] text-ink-3" title="Ícone">{{ step.icon }}</span>}
            @if (canEdit()) {
              <button type="button" [class]="ui.btnOutline" (click)="openForm(step)" [attr.data-testid]="'edit-step-' + step.step_id">Editar</button>
              <button type="button" [class]="ui.btnOutline + ' hover:enabled:border-bad! hover:enabled:text-bad!'" (click)="remove(step)" [attr.data-testid]="'remove-step-' + step.step_id">Remover</button>
            }
          </header>
          <div class="px-3.5 py-2.5 text-[12.5px] text-ink-2" [innerHTML]="(step.description || '<span class=&quot;text-ink-3&quot;>Sem descrição.</span>') | safeHtml"></div>
        </article>
      } @empty {
        <p class="m-0 rounded-lg border border-dashed border-line px-3 py-6 text-center text-[12.5px] text-ink-3">Nenhuma etapa neste processo.</p>
      }
    </div>
  `,
})
export class AdmissionStepsComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);

  readonly steps = signal<AdmissionStep[]>([]);
  readonly catalog = signal<CatalogStep[]>([]);
  readonly choice = signal<number | null>(null);
  readonly choiceOrder = signal<number | string>(1);
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly canEdit = computed(() => this.auth.can()('admission-processes', 'update'));
  readonly available = computed(() => this.catalog().filter(item => !this.steps().some(step => step.step_id === item.id)));
  readonly nextOrder = computed(() => Math.max(0, ...this.steps().map(step => step.order ?? 0)) + 1);

  constructor() {
    effect(() => {
      const record = this.record();
      untracked(() => this.show((record?.['steps'] ?? []) as AdmissionStep[]));
    });
    void this.loadCatalog();
  }

  openForm(step: AdmissionStep | null): void {
    this.aside.open(AdmissionStepFormComponent, {
      inputs: { processId: this.id(), step, nextOrder: this.nextOrder() },
      outputs: { saved: (process: CrudRow) => { this.show((process['steps'] ?? []) as AdmissionStep[]); this.notice.set(step ? 'Etapa atualizada.' : 'Etapa criada.'); void this.loadCatalog(); } },
      title: step ? 'Editar etapa' : 'Criar etapa',
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `admission-step-${step?.step_id ?? 'new'}`,
    });
  }

  async add(): Promise<void> {
    const order = Number(this.choiceOrder());
    if (!this.choice()) return;
    if (!Number.isInteger(order) || order < 1) { this.error.set('Informe o Nº da etapa.'); return; }
    await this.change(() => this.api.create<CrudRow>(`admission-processes/${this.id()}/steps`, { step_id: this.choice(), order }), 'Etapa incluída.');
    this.choice.set(null);
  }

  async remove(step: AdmissionStep): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover etapa', message: `Remover a etapa "${step.name}" do processo?`, confirmLabel: 'Remover', danger: true })) return;
    await this.change(async () => { await this.api.remove(`admission-processes/${this.id()}/steps`, step.step_id); return this.api.get<CrudRow>(`admission-processes/${this.id()}`); }, 'Etapa removida.');
  }

  private show(steps: AdmissionStep[]): void {
    // O cabeçalho do detalhe conta as etapas do registro: mantém a contagem em dia sem recarregar a página.
    const record = this.record();
    if (record) record['steps'] = steps;
    this.steps.set([...steps].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    this.choiceOrder.set(this.nextOrder());
  }

  private async loadCatalog(): Promise<void> {
    this.catalog.set(await this.api.all<CatalogStep>('admission-steps').catch(() => [] as CatalogStep[]));
  }

  private async change(action: () => Promise<CrudRow>, message: string): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    this.busy.set(true);
    try {
      const process = await action();
      this.show((process['steps'] ?? []) as AdmissionStep[]);
      this.notice.set(message);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
