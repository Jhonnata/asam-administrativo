import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { MarkdownEditorComponent } from '../../../../shared/components/markdown/markdown-editor.component';
import { MarkdownViewerComponent } from '../../../../shared/components/markdown/markdown-viewer.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { CrudRow } from '../../../crud/crud.models';
import { QUESTION_ALTERNATIVES } from '../../question-alternatives.config';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { QUESTION_ISSUES } from '../../question-styles';

interface Alternative { id: number; description: string; order: number | null; is_correct: boolean; activated?: boolean }

/** "Visualizar Questão" do legado: alternativas e a prévia da questão como o aprendiz vê. */
@Component({
  selector: 'app-question-view',
  standalone: true,
  imports: [CrudTableComponent, MarkdownViewerComponent, MarkdownEditorComponent],
  template: `
    <div class="grid gap-4 p-4" data-testid="question-view">
      @for (issue of issues(); track issue) {<div class="rounded-[8px] border border-warn/40 bg-warn-bg px-3 py-2 text-[12px] text-ink" role="status" data-testid="question-issue">{{ issue }}</div>}
      @if (open()) {
        <p class="m-0 rounded-[8px] border border-line bg-soft/60 px-3 py-2 text-[12px] text-ink-2">Questão aberta: o aprendiz responde com texto livre, sem alternativas.</p>
      } @else {
        <app-crud-table [config]="alternativesConfig" [pathParams]="{ id: questionId() }" (updated)="reload()" />
      }
      <section class="grid gap-3 rounded-[10px] border border-line p-4" data-testid="question-preview">
        <h4 class="m-0 text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">Preview da questão</h4>
        <h3 class="m-0 text-[15px] font-bold text-ink">{{ question()['name'] }}</h3>
        <app-markdown-viewer [value]="description()" testId="preview-description" />
        @if (open()) {
          <app-markdown-editor height="200px" placeholder="Escreva sua resposta." testId="preview-answer" />
        } @else {
          <ul class="m-0 grid list-none gap-2 p-0">
            @for (item of alternatives(); track item.id) {
              <li class="flex items-start gap-3 rounded-[8px] border border-line px-3 py-2" [attr.data-testid]="'preview-alternative-' + item.id">
                <input class="mt-1 size-4 shrink-0 accent-unip" [type]="question()['style'] === 'checkbox' ? 'checkbox' : 'radio'" name="preview-answer" [attr.aria-label]="'Alternativa ' + (item.order ?? '')">
                <app-markdown-viewer class="min-w-0 flex-1" [value]="item.description" />
              </li>
            } @empty {<li class="text-[12px] text-ink-3">Nenhuma alternativa cadastrada.</li>}
          </ul>
        }
      </section>
    </div>
  `,
})
export class QuestionViewComponent implements OnInit {
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly alternativesConfig = QUESTION_ALTERNATIVES;

  private readonly api = inject(ApiResource);
  private readonly loaded = signal<CrudRow | null>(null);

  readonly question = computed(() => this.loaded() ?? this.row());
  readonly questionId = computed(() => Number(this.row()['id']));
  readonly open = computed(() => this.question()['style'] === 'textarea');
  readonly description = computed(() => String(this.question()['description'] ?? ''));
  readonly alternatives = computed(() => [...((this.question()['alternatives'] as Alternative[] | undefined) ?? [])]
    .filter(item => item.activated !== false)
    .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)));
  readonly issues = computed(() => ((this.question()['issues'] as string[] | undefined) ?? []).map(code => QUESTION_ISSUES[code] ?? code));

  ngOnInit(): void { void this.reload(false); }

  async reload(notify = true): Promise<void> {
    try {
      this.loaded.set(await this.api.get<CrudRow>(`questions/${this.questionId()}`));
      if (notify) this.changed.emit();
    } catch {
      /* a prévia fica com os dados da linha */
    }
  }
}
