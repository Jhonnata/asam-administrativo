import { Component, computed, effect, inject, input, OnInit, output, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, EAsideCustomSize, SafeHtmlPipe, SelectBox } from '@algures/components';
import { shortDate } from '@core/utils/format';
import { GridRemoteConfig, GridTableComponent, NGridColumn } from '@shared/components/grid-table';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { ROW_ICONS } from '@shared/components/row-icons';
import { gridPreferencesUrl } from '@shared/grid/services/grid-comments';
import { v2Table } from '@shared/grid/utils/v2-table';
import { column } from '@shared/records/records.utils';
import { tag, ui } from '@shared/ui/tw';
import { ANSWER_STATUS } from '../../configs/forms.configs';
import { FormSubmission } from '../../models/form-answers.models';
import { FormItem } from '../../models/form-list.models';
import { FormAnswersStore } from '../../states/form-answers.store';
import { FormAnswerComponent } from '../form-answer/form-answer.component';

const TABLE_KEY = 'admin-form-answers-v1';

/** Os envios de um formulário, com a situação de cada aprendiz. */
@Component({
  selector: 'app-form-answers',
  standalone: true,
  imports: [FormsModule, SelectBox, SafeHtmlPipe, GridTableComponent, NGridColumn, ListCardComponent],
  providers: [FormAnswersStore],
  templateUrl: './form-answers.component.html',
})
export class FormAnswersComponent implements OnInit {
  readonly row = input.required<FormItem>();
  readonly changed = output<void>();

  readonly store = inject(FormAnswersStore);
  private readonly aside = inject(AsideService);
  private readonly grid = viewChild(GridTableComponent);

  readonly ui = ui;
  readonly tag = tag;
  readonly icons = ROW_ICONS;
  readonly statusMap = ANSWER_STATUS;
  readonly statusOptions = [{ id: 'all', text: 'Todos' }, ...Object.entries(ANSWER_STATUS).map(([id, { label }]) => ({ id, text: label }))];
  readonly tableKey = TABLE_KEY;
  readonly preferencesUrl = gridPreferencesUrl(TABLE_KEY);
  readonly remote = signal<GridRemoteConfig | null>(null);
  readonly columns = computed(() => [
    column('apprentice_name', 'Aprendiz', { minWidth: 220 }),
    column('status', 'Situação', { width: '180px' }),
    column('responses', 'Versões', { width: '90px', align: 'center' }),
    column('updated_at', 'Atualizado em', { width: '150px' }),
    { ...column('actions', 'Ações', { width: '90px', resizable: false }), field: 'id' },
  ]);

  readonly date = (value: string | null): string => (value ? shortDate(value, true) : '—');

  constructor() {
    effect(() => {
      this.store.answerStatus();
      untracked(() => this.grid()?.reload());
    });
  }

  ngOnInit(): void {
    this.remote.set(v2Table(`forms/${this.row().id}/submissions`, () => this.store.query()));
  }

  open(answer: FormSubmission): void {
    this.aside.open(FormAnswerComponent, {
      inputs: { formId: String(this.row().id), answerId: answer.id },
      outputs: { changed: () => this.grid()?.reload() },
      title: `Resposta de ${answer.apprentice_name}`,
      target: 'custom',
      size: EAsideCustomSize.w40,
      id: `form-answer-${answer.id}`,
    });
  }
}
