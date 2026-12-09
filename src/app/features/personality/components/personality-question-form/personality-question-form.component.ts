import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { AGREEMENT_SCALE, BIG_FIVE_FACTORS, DISC_INPUTS, MBTI_FACTORS, PersonalityAlternative, PERSONALITY_TYPES } from '../../personality-traits';

interface AlternativeBody { text: string; trait: string; score: number }

/**
 * "Cadastrar Questão" / "Editar Questão" do Teste de Personalidade do legado.
 * DISC: quatro palavras, uma por fator (D, I, S, C). Big Five e MBTI: o fator da questão e a escala fixa
 * "Discordo totalmente" … "Concordo totalmente" (1 a 5). Na edição o tipo não muda.
 */
@Component({
  selector: 'app-personality-question-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="personality-question-error">{{ error() }}</div>}
        @if (record()?.['locked']) {<div class="rounded-[8px] border border-warn/40 bg-warn-bg px-3 py-2 text-[12px] text-ink" role="status">Questão já respondida: só o enunciado e a situação podem mudar.</div>}
        <div>
          <alg-input mode="floating-label" label="Pergunta *" name="description" autocomplete="off" placeholder="Ex.: Escolha a palavra que melhor descreve você:"
                     [(ngModel)]="description" (ngModelChange)="clear('description')" data-testid="field-description" />
          @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
        </div>
        <div>
          <alg-select-box mode="floating-label" [label]="record() ? 'Tipo do Teste * Não pode ser alterado' : 'Tipo do Teste *'" placeholder="Selecione..." dropdown-parent="body" [data]="types" field-value="id" field-text="text"
                          name="type" [disabled]="!!record()" [(ngModel)]="type" (ngModelChange)="changeType()" data-testid="field-type" />
          @if (errors()['type']) {<div [class]="ui.fieldError">{{ errors()['type'] }}</div>}
        </div>
        @if (type) {
          <section class="grid gap-3 rounded-[10px] border border-line p-3" data-testid="personality-options">
            @switch (type) {
              @case ('DISC') {
                @for (item of disc; track item.trait; let index = $index) {
                  <alg-input mode="floating-label" [label]="item.label" [name]="'option-' + item.trait" autocomplete="off" [placeholder]="item.placeholder"
                             [(ngModel)]="words[index]" (ngModelChange)="clear('alternatives')" [attr.data-testid]="'option-' + item.trait" />
                }
              }
              @default {
                <alg-select-box mode="floating-label" label="Fator de Personalidade *" placeholder="Selecione..." dropdown-parent="body" [data]="type === 'MBTI' ? mbti : bigFive" field-value="id" field-text="text"
                                name="factor" [disabled]="locked()" [(ngModel)]="factor" (ngModelChange)="clear('alternatives')" data-testid="field-factor" />
                <ol class="m-0 grid list-none gap-1.5 p-0 text-[12px] text-ink-2">
                  @for (option of scale; track option.score) {<li class="flex justify-between rounded-[6px] border border-line px-3 py-1.5"><span>{{ option.text }}</span><span class="text-ink-3">{{ option.score }}</span></li>}
                </ol>
              }
            }
            @if (errors()['alternatives']) {<div [class]="ui.fieldError">{{ errors()['alternatives'] }}</div>}
          </section>
        }
        @if (record()) {<alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" data-testid="field-activated" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class PersonalityQuestionFormComponent implements OnInit {
  readonly ui = ui;
  readonly types = PERSONALITY_TYPES;
  readonly disc = DISC_INPUTS;
  readonly bigFive = BIG_FIVE_FACTORS;
  readonly mbti = MBTI_FACTORS;
  readonly scale = AGREEMENT_SCALE;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  private current: PersonalityAlternative[] = [];
  private lastType: string | null = null;

  description = '';
  type: string | null = null;
  factor: string | null = null;
  words = ['', '', '', ''];
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.description = String(record['description'] ?? '');
    this.type = (record['type'] as string | null) ?? null;
    this.lastType = this.type;
    this.activated = record['activated'] !== false;
    void this.loadAlternatives(record['id'] as number);
  }

  locked(): boolean { return this.record()?.['locked'] === true; }

  changeType(): void {
    if (this.type === this.lastType) return;
    this.lastType = this.type;
    this.clear('type');
    this.clear('alternatives');
    this.factor = null;
    this.words = ['', '', '', ''];
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  private async loadAlternatives(id: number): Promise<void> {
    try {
      const question = await this.api.get<CrudRow>(`personality-questions/${id}`);
      this.current = (question['alternatives'] as PersonalityAlternative[] | undefined) ?? [];
      if (this.type === 'DISC') this.words = DISC_INPUTS.map(item => this.current.find(alternative => alternative.trait === item.trait)?.text ?? '');
      else this.factor = this.current[0]?.trait ?? null;
      this.changes.markForCheck();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** As alternativas do formulário, na ordem do legado. */
  private alternatives(): AlternativeBody[] {
    if (this.type === 'DISC') return DISC_INPUTS.map((item, index) => ({ text: this.words[index].trim(), trait: item.trait, score: item.score }));
    return AGREEMENT_SCALE.map(option => ({ text: option.text, score: option.score, trait: this.factor ?? '' }));
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.description.trim()) problems['description'] = 'Informe a questão';
    if (!this.type) problems['type'] = 'Selecione o tipo do teste';
    else if (this.type === 'DISC' && this.words.some(word => !word.trim())) problems['alternatives'] = 'Informe as quatro palavras (uma para cada fator).';
    else if (this.type !== 'DISC' && !this.factor) problems['alternatives'] = 'Selecione o fator de personalidade.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.errors.set(problems);
    if (Object.keys(problems).length) return;

    const record = this.record();
    this.saving.set(true);
    this.error.set(null);
    try {
      let result: CrudRow;
      if (record) {
        const id = record['id'] as number;
        result = await this.api.update<CrudRow>('personality-questions', id, { description: this.description.trim(), activated: this.activated });
        if (!this.locked()) {
          for (const [index, body] of this.alternatives().entries()) {
            const existing = this.type === 'DISC' ? this.current.find(item => item.trait === body.trait) : this.current[index];
            if (!existing) await this.api.create(`personality-questions/${id}/alternatives`, body);
            else if (existing.text !== body.text || existing.trait !== body.trait || existing.score !== body.score) await this.api.update(`personality-questions/${id}/alternatives`, existing.id, body);
          }
        }
      } else {
        result = await this.api.create<CrudRow>('personality-questions', { description: this.description.trim(), type: this.type, alternatives: this.alternatives() });
      }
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
