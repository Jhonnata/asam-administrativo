import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { PublicId } from '../../../../core/public-id';
import { Row } from '../../models/assessment-subscribers.models';
import { AssessmentSubscribersStore } from '../../states/assessment-subscribers.store';

/**
 * Aprendizes de uma avaliação da turma. `knowledge` = teste de conhecimento aplicado (`overview.asideKnowledge`:
 * concluído, pontuação e remover); `exam` = lista de avaliação avulsa (`overview.asideExam`: nota editável).
 * Os dois adicionam aprendizes da turma.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-assessment-subscribers',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [AssessmentSubscribersStore],
  templateUrl: './assessment-subscribers.component.html',
})
export class AssessmentSubscribersComponent implements OnInit {
  readonly ui = ui;
  readonly kind = input.required<'knowledge' | 'exam'>();
  /** uuid da aplicação ou id da prova. */
  readonly assessmentId = input.required<string>();
  readonly classId = input.required<PublicId>();
  readonly maxGrade = input<number | null>(null);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(AssessmentSubscribersStore);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  toAdd: number[] = [];
  readonly rows = this.store.rows;
  readonly missing = this.store.missing;
  readonly loading = this.store.loading;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly canWrite = computed(() => (this.kind() === 'exam' ? this.auth.canLaunchClasses() : this.auth.canManageClasses()));

  person(row: Row): Row { return row['apprentice'] ?? {}; }
  key(row: Row): string { return String(row['uuid'] ?? this.person(row)['id']); }
  date(value: unknown): string { return shortDate(value); }

  ngOnInit(): void {
    const base = this.kind() === 'knowledge' ? `knowledge-tests/class-applications/${this.assessmentId()}/subscribers` : `exams/${this.assessmentId()}/subscribers`;
    void this.store.load(base, this.classId());
  }

  async add(): Promise<void> {
    if (await this.store.add([...this.toAdd])) this.changed.emit();
    this.toAdd = [];
    this.changes.markForCheck();
  }

  async grade(row: Row, value: string): Promise<void> {
    if (value === '') return;
    if (await this.store.grade(this.person(row)['id'], Number(value))) this.changed.emit();
  }

  async remove(row: Row): Promise<void> {
    if (!await this.confirm.ask({ title: 'Remover aprendiz', message: `Remover ${this.person(row)['name']} desta avaliação?`, confirmLabel: 'Remover', danger: true })) return;
    if (await this.store.remove(this.kind() === 'knowledge' ? row['uuid'] : this.person(row)['id'])) this.changed.emit();
  }
}
