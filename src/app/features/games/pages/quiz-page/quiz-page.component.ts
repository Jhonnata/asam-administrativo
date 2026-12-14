import { Component, effect, inject, untracked, viewChild } from '@angular/core';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { SelectBox } from '@algures/components';
import { FormsModule } from '@angular/forms';
import { ListCardComponent } from '@shared/components/list-card/list-card.component';
import { v2Table } from '@shared/grid/utils/v2-table';
import { confirmRemove } from '@shared/records/records.utils';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { QuizItemFormComponent } from '../../components/quiz-form/quiz-form.component';
import { QuizItemTableComponent } from '../../components/quiz-table/quiz-table.component';
import { QuizItem, QuizItemBody } from '../../models/quiz.models';
import { QuizItemStore } from '../../states/quiz.store';
import { Router } from '@angular/router';
/** Quizzes (módulo `assessments`). */
@Component({
  selector: 'app-quiz-page',
  standalone: true,
  host: { '[class]': 'ui.gridMedia' },
  imports: [ListCardComponent, QuizItemTableComponent, SelectBox, FormsModule],
  providers: [QuizItemStore],
  templateUrl: './quiz-page.component.html',
})
export class QuizItemPageComponent {
  readonly ui = ui;
  readonly store = inject(QuizItemStore);

  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  private readonly table = viewChild(QuizItemTableComponent);

  readonly remote = v2Table('quizzes', () => this.store.query(), { name: 'name', created_at: 'created_at' });
  readonly publishedOptions = [{ id: 'all', text: 'Todos' }, { id: 1, text: 'Publicados' }, { id: 0, text: 'Rascunhos' }];
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      this.store.status();
      this.store.filters();
      this.store.version();
      untracked(() => this.table()?.reload());
    });
  }

  open(record: QuizItem | null): void {
    this.store.resetForm();
    this.aside.open(QuizItemFormComponent, {
      inputs: { record, state: this.store.form },
      outputs: {
        submitted: (body: QuizItemBody) => void this.save(record, body),
        cancelled: () => this.aside.close('custom'),
      },
      title: record ? 'Editar quiz' : 'Novo quiz',
      target: 'custom',
      size: EAsideCustomSize.w50,
      id: `quizzes-${record?.id ?? 'new'}`,
    });
  }

  async remove(record: QuizItem): Promise<void> {
    const ok = await confirmRemove(this.confirm, { singular: 'quiz', feminine: false, name: record.name });
    if (ok) await this.store.removeRecord(record.id);
  }

  private async save(record: QuizItem | null, body: QuizItemBody): Promise<void> {
    if (await this.store.save(record, body)) this.aside.close('custom');
  }

  openQuestions(record: QuizItem): void {
    void this.router.navigate(['/academico/quizzes', record.id]);
  }

  openResults(record: QuizItem): void {
    void this.router.navigate(['/academico/quizzes', record.id, 'resultados']);
  }
}
