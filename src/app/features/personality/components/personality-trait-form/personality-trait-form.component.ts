import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { FloatingTextareaComponent } from '../../../../shared/components/floating-textarea/floating-textarea.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { BIG_FIVE_TRAITS, TRAIT_OPTIONS, traitLabel } from '../../personality-traits';

/**
 * "Adicionar Mensagem" / "Editar Mensagem" do legado: o fator, a faixa de pontuação em que a mensagem aparece
 * (Big Five de 0 a 5; DISC e MBTI de 0 a 100) e o texto. A descrição gravada é o nome do fator, como no legado.
 */
@Component({
  selector: 'app-personality-trait-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent, FloatingTextareaComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="personality-trait-error">{{ error() }}</div>}
        <div>
          <alg-select-box mode="floating-label" label="Tipo da Mensagem *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="traits" field-value="id" field-text="text"
                          name="trait" [(ngModel)]="trait" (ngModelChange)="clear('trait')" data-testid="field-trait" />
          @if (errors()['trait']) {<div [class]="ui.fieldError">{{ errors()['trait'] }}</div>}
        </div>
        <div>
          <span class="mb-1 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Pontuação <small class="normal-case tracking-normal text-unip">(mostra a mensagem quando estiver entre esses valores)</small></span>
          <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
            <div>
              <alg-input mode="floating-label" label="Valor Mínimo *" name="min_score" inputmode="numeric" placeholder="Valor Mínimo" [(ngModel)]="min" (ngModelChange)="clear('min_score')" data-testid="field-min_score" />
              @if (errors()['min_score']) {<div [class]="ui.fieldError">{{ errors()['min_score'] }}</div>}
            </div>
            <span class="pt-3 text-[12px] text-ink-3">Até</span>
            <div>
              <alg-input mode="floating-label" label="Valor Máximo *" name="max_score" inputmode="numeric" placeholder="Valor Máximo" [(ngModel)]="max" (ngModelChange)="clear('max_score')" data-testid="field-max_score" />
              @if (errors()['max_score']) {<div [class]="ui.fieldError">{{ errors()['max_score'] }}</div>}
            </div>
          </div>
        </div>
        <div>
          <app-floating-textarea label="Mensagem *" name="message" [rows]="7" [(ngModel)]="message" (ngModelChange)="clear('message')" data-testid="field-message" />
          @if (errors()['message']) {<div [class]="ui.fieldError">{{ errors()['message'] }}</div>}
        </div>
        @if (record()) {<alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class PersonalityTraitFormComponent implements OnInit {
  readonly ui = ui;
  readonly traits = TRAIT_OPTIONS;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  trait: string | null = null;
  min = '';
  max = '';
  message = '';
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.trait = (record['trait'] as string | null) ?? null;
    this.min = String(record['min_score'] ?? '');
    this.max = String(record['max_score'] ?? '');
    this.message = String(record['message'] ?? '');
    this.activated = record['activated'] !== false;
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  private score(value: string, empty: string, limit: number): string | null {
    const text = String(value ?? '').trim();
    if (!text) return empty;
    if (!/^\d+$/.test(text)) return 'O valor deve ser um número inteiro';
    if (Number(text) > limit) return `O valor deve estar entre 0 e ${limit}`;
    return null;
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.trait) problems['trait'] = 'Informe o tipo';
    if (!this.message.trim()) problems['message'] = 'Informe a mensagem';
    else if (this.message.trim().length > 255) problems['message'] = 'A mensagem pode ter até 255 caracteres.';
    const limit = this.trait && BIG_FIVE_TRAITS.includes(this.trait) ? 5 : 100;
    const min = this.score(this.min, 'Informe o valor mínimo', limit);
    const max = this.score(this.max, 'Informe o valor máximo', limit);
    if (min) problems['min_score'] = min;
    if (max) problems['max_score'] = max;
    if (!min && !max && Number(this.min) > Number(this.max)) problems['max_score'] = 'O máximo não pode ser menor que o mínimo.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    const unchanged = record && record['trait'] === this.trait && record['description'];
    const body = {
      trait: this.trait,
      description: unchanged ? record['description'] : traitLabel(this.trait),
      min_score: Number(this.min),
      max_score: Number(this.max),
      message: this.message.trim(),
    };
    this.saving.set(true);
    this.error.set(null);
    try {
      const result = record
        ? await this.api.update<CrudRow>('personality-traits', record['id'] as number, { ...body, activated: this.activated })
        : await this.api.create<CrudRow>('personality-traits', body);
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
