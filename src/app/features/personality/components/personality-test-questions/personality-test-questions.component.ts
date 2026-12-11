import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal, TemplateRef, ViewContainerRef } from '@angular/core';
import { TemplateAside } from '../../../../shared/services/template-aside';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { TestQuestion } from '../../models/personality-test-questions.models';
import { PersonalityTestQuestionsStore } from '../../states/personality-test-questions.store';

/**
 * Painel "Questões" de um teste (legado): as questões na ordem, "Adicionar Questão" (só do mesmo tipo) e remover.
 *
 * É um painel do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-personality-test-questions',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  providers: [PersonalityTestQuestionsStore],
  templateUrl: './personality-test-questions.component.html',
})
export class PersonalityTestQuestionsComponent implements OnInit {
  readonly ui = ui;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly panels = inject(TemplateAside);
  private readonly panelView = inject(ViewContainerRef);
  private closePanel: (() => void) | null = null;
  private readonly store = inject(PersonalityTestQuestionsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly questions = this.store.questions;
  readonly options = this.store.options;
  readonly loading = this.store.loading;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly available = this.store.available;
  readonly problem = signal<string | null>(null);
  readonly canUpdate = computed(() => this.auth.can()('personality-tests', 'update'));

  questionId: PublicId | null = null;
  order: string | number = '';

  ngOnInit(): void { void this.store.load(String(this.row()['id']), String(this.row()['type'])); }

  /** Texto das alternativas da questão, tirado do mesmo texto do select. */
  summary(id: PublicId): string {
    const text = this.options().find(option => String(option.id) === String(id))?.text ?? '';
    const match = /- \((.*)\)$/.exec(text);
    return match ? match[1] : '';
  }

  async add(): Promise<void> {
    if (!this.questionId) { this.problem.set('Informe a questão'); return; }
    const order = String(this.order ?? '').trim();
    if (order && !/^\d+$/.test(order)) { this.problem.set('Informe a ordem com um número inteiro.'); return; }
    if (!await this.store.add({ question_id: this.questionId, ...(order ? { order: Number(order) } : {}) })) return;
    this.questionId = null;
    this.order = '';
    this.closePanel?.();
    this.changed.emit();
    this.changes.markForCheck();
  }

  async remove(item: TestQuestion): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover questão', message: `Remover "${item.description}" deste teste? A questão continua no banco de questões.`, confirmLabel: 'Remover', danger: true })) return;
    if (await this.store.remove(item.question_id)) this.changed.emit();
  }

  openForm(panel: TemplateRef<unknown>): void {
    this.problem.set(null);
    this.closePanel = this.panels.open(panel, this.panelView, 'Adicionar questão');
  }
}
