import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { Row, Mode } from '../../models/class-structure.models';
import { ClassStructureStore } from '../../states/class-structure.store';

/**
 * Detalhe da turma na lista do legado (`asideClassDetail`): as atividades socioeducativas (educador, média e carga
 * horária do tema em minutos editáveis; adicionar teste de conhecimento e temas; remover), os temas da turma
 * (remover) e as avaliações ainda sem data (trocar o tema; remover).
 *
 * É um painel do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-class-structure',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  providers: [ClassStructureStore],
  templateUrl: './class-structure.component.html',
})
export class ClassStructureComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly store = inject(ClassStructureStore);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);

  readonly classRow = computed(() => this.row() as Row);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly rooms = this.store.rooms;
  readonly lessons = this.store.lessons;
  readonly applications = this.store.applications;
  readonly lessonTerm = this.store.lessonTerm;
  readonly filteredLessons = this.store.filteredLessons;
  readonly classLessons = this.store.classLessons;
  readonly mode = this.store.mode;
  readonly busy = this.store.busy;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly subjects = this.store.subjects;
  readonly employees = this.store.employees;
  readonly lessonCatalog = this.store.lessonCatalog;
  readonly tests = this.store.tests;
  readonly setLessonTerm = this.store.setLessonTerm;
  readonly close = this.store.close;

  subjectId: PublicId | null = null;
  employeeId: PublicId | null = null;
  minimumGrade: number | string | null = null;
  lessonIds: PublicId[] = [];
  testIds: number[] = [];
  applicationLesson: number | null = null;

  private get id(): PublicId { return String(this.row()['id']); }

  ngOnInit(): void { this.store.init(this.id); }

  lessonCount(room: Row): number {
    return this.lessons().filter(lesson => lesson['classroom_id'] === room['id']).length;
  }

  /** Abre um dos formulários do painel com os campos limpos. */
  open(mode: Mode): void {
    this.subjectId = null;
    this.lessonIds = [];
    this.testIds = [];
    this.store.open(mode);
  }

  editRoom(room: Row): void {
    this.open({ kind: 'room', room });
    this.employeeId = room['employee_id'] ?? null;
    this.minimumGrade = room['minimum_grade'] ?? null;
  }

  editApplication(application: Row): void {
    this.open({ kind: 'application', application });
    this.applicationLesson = application['lesson_id'] ?? null;
  }

  async submit(mode: Mode): Promise<void> {
    const request = this.request(mode);
    if (!request) {
      this.store.setError('Preencha os campos obrigatórios.');
      return;
    }
    if (await this.store.submit(...request)) this.changed.emit();
  }

  /** O que cada formulário envia; `null` quando falta um campo obrigatório. */
  private request(mode: Mode): ['post' | 'patch', string, Record<string, unknown>, string] | null {
    switch (mode.kind) {
      case 'subject': return this.subjectId ? ['post', `classes/${this.id}/classrooms`, { subject_id: this.subjectId }, 'Atividade socioeducativa adicionada.'] : null;
      case 'room': return ['patch', `classrooms/${mode.room['id']}`, { employee_id: this.employeeId, minimum_grade: this.minimumGrade === '' || this.minimumGrade === null ? null : Number(this.minimumGrade) }, 'Atividade socioeducativa atualizada.'];
      case 'lessons': return this.lessonIds.length ? ['post', `classes/${this.id}/lessons`, { classroom_id: mode.room['id'], lesson_ids: this.lessonIds }, 'Temas adicionados.'] : null;
      case 'knowledge': return this.testIds.length ? ['post', 'knowledge-tests/class-applications', { class_id: this.id, classroom_id: mode.room['id'], knowledge_ids: this.testIds }, 'Teste(s) de conhecimento adicionado(s).'] : null;
      case 'application': return ['patch', `knowledge-tests/class-applications/${mode.application['uuid']}`, { lesson_id: this.applicationLesson }, 'Teste de conhecimento atualizado.'];
    }
  }

  async saveWorkload(room: Row, value: string): Promise<void> {
    if (await this.store.saveWorkload(room['id'], value === '' ? null : Number(value))) this.changed.emit();
  }

  async removeRoom(room: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: `Deletar Atividade Socioeducativa | ${room['subject_name']}`, message: 'Remover esta atividade socioeducativa da turma?', confirmLabel: 'Remover', danger: true }))) return;
    if (await this.store.removeRoom(room['id'])) this.changed.emit();
  }

  async removeLesson(lesson: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Deletar Tema', message: `Remover o tema "${lesson['name']}" da turma?`, confirmLabel: 'Remover', danger: true }))) return;
    if (await this.store.removeLesson(lesson['classroom_id'], lesson['lesson_id'])) this.changed.emit();
  }

  async removeApplication(application: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Deletar Teste de Conhecimento', message: `Remover "${application['test_name']}" da turma?`, confirmLabel: 'Remover', danger: true }))) return;
    if (await this.store.removeApplication(application['uuid'])) this.changed.emit();
  }
}
