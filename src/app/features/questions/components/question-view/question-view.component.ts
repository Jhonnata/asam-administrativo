import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { MarkdownEditorComponent } from '@shared/components/markdown/markdown-editor.component';
import { MarkdownViewerComponent } from '@shared/components/markdown/markdown-viewer.component';
import { CrudRow } from '@shared/crud/models/crud.models';
import { QUESTION_ALTERNATIVES } from '../../../crud/configs/question-alternatives.config';
import { CrudTableComponent } from '@shared/crud/components/crud-table/crud-table.component';
import { QUESTION_ISSUES } from '@shared/configs/question-styles';
import { Alternative } from '../../models/question-view.models';
import { QuestionViewStore } from '../../states/question-view.store';

/**
 * "Visualizar Questão" do legado: alternativas e a prévia da questão como o aprendiz vê.
 *
 * É um painel do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-question-view',
  standalone: true,
  imports: [CrudTableComponent, MarkdownViewerComponent, MarkdownEditorComponent],
  providers: [QuestionViewStore],
  templateUrl: './question-view.component.html',
})
export class QuestionViewComponent implements OnInit {
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly alternativesConfig = QUESTION_ALTERNATIVES;

  private readonly store = inject(QuestionViewStore);

  readonly question = computed(() => (this.store.question() as CrudRow | null) ?? this.row());
  readonly questionId = computed(() => String(this.row()['id']));
  readonly open = computed(() => this.question()['style'] === 'textarea');
  readonly description = computed(() => String(this.question()['description'] ?? ''));
  readonly alternatives = computed(() => [...((this.question()['alternatives'] as Alternative[] | undefined) ?? [])]
    .filter(item => item.activated !== false)
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)));
  readonly issues = computed(() => ((this.question()['issues'] as string[] | undefined) ?? []).map(code => QUESTION_ISSUES[code] ?? code));

  ngOnInit(): void { void this.reload(false); }

  async reload(notify = true): Promise<void> {
    if (await this.store.load(this.questionId()) && notify) this.changed.emit();
  }
}
