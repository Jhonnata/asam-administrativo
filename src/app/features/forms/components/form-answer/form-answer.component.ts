import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { AsideService } from '@algures/components';
import { apiErrorMessage } from '@core/models/api-error';
import { ApiResource } from '@shared/services/api-resource';
import { ui } from '@shared/ui/tw';
import { ANSWER_STATUS } from '../../configs/forms.configs';
import { FormAnswer, FormField } from '../../models/form.models';

/** A resposta mais recente de um aprendiz; quando o formulário exige, é aqui que se aprova ou devolve. */
@Component({
  selector: 'app-form-answer',
  standalone: true,
  templateUrl: './form-answer.component.html',
})
export class FormAnswerComponent implements OnInit {
  readonly formId = input.required<string>();
  readonly answerId = input.required<number>();
  readonly changed = output<void>();

  readonly ui = ui;
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly answer = signal<FormAnswer | null>(null);
  readonly note = signal('');
  readonly saving = signal(false);
  readonly error = signal('');

  readonly latest = computed(() => this.answer()?.versions[0] ?? null);
  readonly status = computed(() => ANSWER_STATUS[this.answer()?.status ?? '']?.label ?? '');
  readonly canDecide = computed(() => this.answer()?.status === 'awaiting_approval');

  private get path(): string {
    return `forms/${this.formId()}/submissions/${this.answerId()}`;
  }

  async ngOnInit(): Promise<void> {
    try {
      this.answer.set(await this.api.get<FormAnswer>(this.path));
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    }
  }

  text(field: FormField): string {
    const value = field.type === 'auto'
      ? (this.latest()?.auto_values ?? this.answer()?.auto_values)?.[field.source ?? '']
      : this.latest()?.answers[field.key];
    if (Array.isArray(value)) return value.join(', ');
    if (value === null || value === undefined || value === '') return '—';
    return field.type === 'scale' ? `${value} de ${field.max ?? 5}` : String(value);
  }

  files(field: FormField) {
    return this.latest()?.attachments.filter(file => file.field === field.key) ?? [];
  }

  async decide(decision: 'approve' | 'return'): Promise<void> {
    if (this.saving()) return;
    if (decision === 'return' && !this.note().trim()) {
      this.error.set('Explique o que precisa ser corrigido.');
      return;
    }
    this.saving.set(true);
    this.error.set('');
    try {
      this.answer.set(await this.api.create<FormAnswer>(`${this.path}/decision`, { decision, note: this.note().trim() || null }));
      this.changed.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void {
    this.aside.close('custom');
  }
}
