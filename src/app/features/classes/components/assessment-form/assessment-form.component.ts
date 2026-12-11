import { Component, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, AsideService, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { AssessmentFormStore } from '../../states/assessment-form.store';

const FIELD = 'h-9 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-unip';

/**
 * "Adicionar Avaliação" (`overview.addKnowledge`: atividade socioeducativa, testes de conhecimento e o período) e
 * "Criar Lista Avaliação (Avulso)" (`overview.addExams`: atividade socioeducativa, título, nota máxima, data e
 * descrição) do overview. Os inscritos da atividade entram na avaliação.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-assessment-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, FormsModule, SelectBox],
  providers: [AssessmentFormStore],
  templateUrl: './assessment-form.component.html',
})
export class AssessmentFormComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly field = FIELD;
  readonly kind = input.required<'knowledge' | 'exam'>();
  readonly classId = input.required<PublicId>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(AssessmentFormStore);

  classroomId: PublicId | null = null;
  testIds: number[] = [];
  startAt = '';
  finishAt = '';
  name = '';
  grade: number | null = 10;
  description = '';
  readonly classrooms = this.store.classrooms;
  readonly tests = this.store.tests;
  readonly saving = this.store.saving;
  readonly error = this.store.error;

  ngOnInit(): void { void this.store.load(this.classId(), this.kind() === 'knowledge'); }

  async save(): Promise<void> {
    const knowledge = this.kind() === 'knowledge';
    if (!this.classroomId) { this.store.setError('Selecione a atividade socioeducativa.'); return; }
    if (knowledge && !this.testIds.length) { this.store.setError('Selecione ao menos um teste de conhecimento.'); return; }
    if (!knowledge && (!this.name.trim() || !this.grade)) { this.store.setError('Informe o título e a nota máxima.'); return; }
    const ok = knowledge
      ? await this.store.create('knowledge-tests/class-applications', { class_id: this.classId(), classroom_id: this.classroomId, knowledge_ids: this.testIds, start_at: this.startAt || null, finish_at: this.finishAt || null })
      : await this.store.create('exams', { classroom_id: this.classroomId, name: this.name.trim(), grade: Number(this.grade), performed_at: this.startAt || null, description: this.description.trim() || null });
    if (!ok) return;
    this.changed.emit();
    this.aside.close('custom');
  }
}
