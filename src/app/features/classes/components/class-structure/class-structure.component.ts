import { ChangeDetectorRef, Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudOption, CrudRow } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;
type Mode = { kind: 'subject' } | { kind: 'room'; room: Row } | { kind: 'lessons'; room: Row } | { kind: 'knowledge'; room: Row } | { kind: 'application'; application: Row };

/**
 * Detalhe da turma na lista do legado (`asideClassDetail`): as atividades socioeducativas (educador, média e carga
 * horária do tema em minutos editáveis; adicionar teste de conhecimento e temas; remover), os temas da turma
 * (remover) e as avaliações ainda sem data (trocar o tema; remover).
 */
@Component({
  selector: 'app-class-structure',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox],
  template: `
    <div [class]="ui.asideBody" data-testid="class-structure">
      @if (error()) {<div [class]="ui.formError" role="alert" data-testid="structure-error">{{ error() }}</div>}
      @if (notice()) {<div class="rounded-[7px] border border-teal/30 bg-teal-pale px-3.5 py-2.5 text-[12px] text-teal" role="status">{{ notice() }}</div>}

      @if (mode(); as current) {
        <section class="grid gap-3 rounded-[10px] border border-line bg-soft p-3" data-testid="structure-form">
          @switch (current.kind) {
            @case ('subject') {
              <div class="text-[12.5px] font-semibold text-ink">Adicionar Atividade Socioeducativa</div>
              <alg-select-box mode="floating-label" label="Atividade Socioeducativa *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="subjects()" field-value="id" field-text="text"
                              [(ngModel)]="subjectId" data-testid="structure-subject" />
            }
            @case ('room') {
              <div class="text-[12.5px] font-semibold text-ink">Atualizar | {{ current.room['subject_name'] }}</div>
              <alg-select-box mode="floating-label" label="Educador" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="employees()" field-value="id" field-text="text"
                              [(ngModel)]="employeeId" data-testid="structure-employee" />
              <alg-input mode="floating-label" type="number" label="Média" placeholder="Ex.: 60.5" [(ngModel)]="minimumGrade" data-testid="structure-minimum-grade" />
            }
            @case ('lessons') {
              <div class="text-[12.5px] font-semibold text-ink">Adicionar Tema | {{ current.room['subject_name'] }}</div>
              <alg-select-box mode="floating-label" label="Temas *" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true" [data]="lessonCatalog()" field-value="id" field-text="text"
                              [(ngModel)]="lessonIds" data-testid="structure-lessons" />
            }
            @case ('knowledge') {
              <div class="text-[12.5px] font-semibold text-ink">Adicionar Teste de Conhecimento | {{ current.room['subject_name'] }}</div>
              <alg-select-box mode="floating-label" label="Testes de Conhecimento *" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true" [data]="tests()" field-value="id" field-text="text"
                              [(ngModel)]="testIds" data-testid="structure-tests" />
            }
            @case ('application') {
              <div class="text-[12.5px] font-semibold text-ink">Teste de Conhecimento: {{ current.application['test_name'] }}</div>
              <alg-select-box mode="floating-label" label="Selecionar Tema" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="classLessons()" field-value="id" field-text="text"
                              [(ngModel)]="applicationLesson" data-testid="structure-application-lesson" />
            }
          }
          <div class="flex justify-end gap-2">
            <button type="button" [class]="ui.btnOutline" (click)="mode.set(null)">Cancelar</button>
            <button type="button" [class]="ui.btnPrimary" [disabled]="busy()" (click)="submit(current)" data-testid="structure-submit">Continuar</button>
          </div>
        </section>
      }

      <section class="grid gap-2" aria-labelledby="structure-rooms">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 id="structure-rooms" class="m-0 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><i class="pli-bookmark" aria-hidden="true"></i> Disciplinas:</h3>
          @if (canUpdate()) {
            <button type="button" [class]="ui.btnPrimary + ' min-h-7 px-2.5 text-[11.5px]'" (click)="open({ kind: 'subject' })" data-testid="structure-add-subject"><i class="pli-add" aria-hidden="true"></i> Adicionar Atividade Socioeducativa</button>
          }
        </div>
        <div class="overflow-x-auto rounded-[8px] border border-line">
          <table class="w-full border-collapse text-[12px]" data-testid="structure-rooms">
            <thead class="bg-soft text-left text-[11px] text-ink-3"><tr>
              <th class="px-2.5 py-2">Turma | Disciplina</th><th class="px-2.5 py-2">Educador(a)</th><th class="px-2.5 py-2 text-center">Média</th>
              <th class="px-2.5 py-2 text-center">Carga Horária Tema <small class="block font-normal">(em minutos)</small></th><th class="px-2.5 py-2 text-center">Ações</th>
            </tr></thead>
            <tbody>
              @for (room of rooms(); track room['id']) {
                <tr class="border-t border-line" [attr.data-testid]="'structure-room-' + room['id']">
                  <td class="px-2.5 py-2 font-semibold text-ink">{{ classRow()['name'] }} | {{ room['subject_name'] }} <span [class]="tag('b')" title="Temas">{{ lessonCount(room) }}</span></td>
                  <td class="px-2.5 py-2">{{ room['employee_name'] || '—' }}</td>
                  <td class="px-2.5 py-2 text-center">{{ room['minimum_grade'] ?? '—' }}</td>
                  <td class="px-2.5 py-1 text-center">
                    @if (canUpdate()) {
                      <input type="number" min="0" class="w-24 rounded-[6px] border border-line bg-card px-2 py-1 text-center text-[12px]" [attr.aria-label]="'Carga horária do tema de ' + room['subject_name']"
                             [ngModel]="room['workload']" (change)="saveWorkload(room, $any($event.target).value)" [attr.data-testid]="'structure-workload-' + room['id']" />
                    } @else { {{ room['workload'] ?? '—' }} }
                  </td>
                  <td class="px-2.5 py-2">
                    <div class="flex justify-center gap-1">
                      @if (canUpdate()) {
                        <button type="button" [class]="ui.btnIcon" title="Editar" aria-label="Editar" (click)="editRoom(room)" [attr.data-testid]="'structure-edit-' + room['id']"><i class="pli-pen-4" aria-hidden="true"></i></button>
                      }
                      <button type="button" [class]="ui.btnIcon" title="Add Teste de Conhecimento" aria-label="Adicionar teste de conhecimento" (click)="open({ kind: 'knowledge', room })" [attr.data-testid]="'structure-add-knowledge-' + room['id']"><i class="pli-check-2" aria-hidden="true"></i></button>
                      <button type="button" [class]="ui.btnIcon" title="Add Tema" aria-label="Adicionar tema" (click)="open({ kind: 'lessons', room })" [attr.data-testid]="'structure-add-lessons-' + room['id']"><i class="pli-box-with-folders" aria-hidden="true"></i></button>
                      <button type="button" [class]="ui.btnIcon" title="Remove" aria-label="Remover" (click)="removeRoom(room)" [attr.data-testid]="'structure-remove-room-' + room['id']"><i class="pli-trash" aria-hidden="true"></i></button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="px-2.5 py-4 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhuma atividade socioeducativa.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="grid gap-2" aria-labelledby="structure-lessons-title">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 id="structure-lessons-title" class="m-0 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><i class="pli-box-with-folders" aria-hidden="true"></i> Temas:</h3>
          <input type="search" class="w-56 rounded-[6px] border border-line bg-card px-2.5 py-1 text-[12px]" placeholder="Pesquisar" aria-label="Pesquisar temas" [ngModel]="lessonTerm()" (ngModelChange)="lessonTerm.set($event)" data-testid="structure-lessons-search" />
        </div>
        <div class="overflow-x-auto rounded-[8px] border border-line">
          <table class="w-full border-collapse text-[12px]" data-testid="structure-lessons-table">
            <thead class="bg-soft text-left text-[11px] text-ink-3"><tr><th class="px-2.5 py-2">Tema</th><th class="px-2.5 py-2">Atividade Socioeducativa</th><th class="px-2.5 py-2 text-center">Ações</th></tr></thead>
            <tbody>
              @for (lesson of filteredLessons(); track lesson['classroom_id'] + '-' + lesson['lesson_id']) {
                <tr class="border-t border-line">
                  <td class="px-2.5 py-2 font-semibold text-ink">{{ lesson['name'] }}</td>
                  <td class="px-2.5 py-2">{{ lesson['subject_name'] }}</td>
                  <td class="px-2.5 py-2 text-center"><button type="button" [class]="ui.btnIcon" title="Remove" aria-label="Remover tema" (click)="removeLesson(lesson)" [attr.data-testid]="'structure-remove-lesson-' + lesson['lesson_id']"><i class="pli-trash" aria-hidden="true"></i></button></td>
                </tr>
              } @empty {
                <tr><td colspan="3" class="px-2.5 py-4 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhum tema.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <section class="grid gap-2" aria-labelledby="structure-knowledge-title">
        <h3 id="structure-knowledge-title" class="m-0 flex items-center gap-1.5 text-[13px] font-semibold text-ink"><i class="pli-box-with-folders" aria-hidden="true"></i> Avaliações:</h3>
        <div class="overflow-x-auto rounded-[8px] border border-line">
          <table class="w-full border-collapse text-[12px]" data-testid="structure-knowledge-table">
            <thead class="bg-soft text-left text-[11px] text-ink-3"><tr><th class="px-2.5 py-2">Avaliação</th><th class="px-2.5 py-2">Atividade Socioeducativa</th><th class="px-2.5 py-2 text-center">Ações</th></tr></thead>
            <tbody>
              @for (application of applications(); track application['uuid']) {
                <tr class="border-t border-line">
                  <td class="px-2.5 py-2 font-semibold text-ink">{{ application['test_name'] }}@if (application['lesson_name']) {<small class="block font-normal text-ink-3">Tema: {{ application['lesson_name'] }}</small>}</td>
                  <td class="px-2.5 py-2">{{ application['subject_name'] }}</td>
                  <td class="px-2.5 py-2">
                    <div class="flex justify-center gap-1">
                      <button type="button" [class]="ui.btnIcon" title="Editar" aria-label="Editar avaliação" (click)="editApplication(application)" [attr.data-testid]="'structure-edit-application-' + application['uuid']"><i class="pli-edit" aria-hidden="true"></i></button>
                      <button type="button" [class]="ui.btnIcon" title="Remove" aria-label="Remover avaliação" (click)="removeApplication(application)" [attr.data-testid]="'structure-remove-application-' + application['uuid']"><i class="pli-trash" aria-hidden="true"></i></button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="3" class="px-2.5 py-4 text-center text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhuma avaliação.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `,
})
export class ClassStructureComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  readonly classRow = computed(() => this.row() as Row);
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly rooms = signal<Row[]>([]);
  readonly lessons = signal<Row[]>([]);
  readonly applications = signal<Row[]>([]);
  readonly lessonTerm = signal('');
  readonly filteredLessons = computed(() => {
    const term = this.lessonTerm().trim().toLowerCase();
    return term ? this.lessons().filter(row => `${row['name']} ${row['subject_name']}`.toLowerCase().includes(term)) : this.lessons();
  });
  readonly classLessons = computed<CrudOption[]>(() => this.lessons().map(row => ({ id: row['lesson_id'], text: `${row['name']} · ${row['subject_name']}` })));
  readonly mode = signal<Mode | null>(null);
  readonly busy = signal(false);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly subjects = signal<CrudOption[]>([]);
  readonly employees = signal<CrudOption[]>([]);
  readonly lessonCatalog = signal<CrudOption[]>([]);
  readonly tests = signal<CrudOption[]>([]);
  subjectId: number | null = null;
  employeeId: number | null = null;
  minimumGrade: number | string | null = null;
  lessonIds: number[] = [];
  testIds: number[] = [];
  applicationLesson: number | null = null;

  private get id(): PublicId { return String(this.row()['id']); }

  ngOnInit(): void { void this.load(); }

  async load(): Promise<void> {
    try {
      const [rooms, lessons, applications] = await Promise.all([
        this.api.get<Row[]>(`classes/${this.id}/classrooms`),
        this.api.get<Row[]>(`classes/${this.id}/lessons`),
        this.api.get<Row[]>('knowledge-tests/class-applications', { class_id: this.id, scheduled: 0, per_page: 200 }),
      ]);
      this.rooms.set(rooms);
      this.lessons.set(lessons);
      this.applications.set(applications);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.loading.set(false);
    this.changes.markForCheck();
  }

  lessonCount(room: Row): number {
    return this.lessons().filter(lesson => lesson['classroom_id'] === room['id']).length;
  }

  /** Abre um dos formulários do painel, buscando a lista que ele usa só na primeira vez. */
  open(mode: Mode): void {
    this.error.set(null);
    this.notice.set(null);
    this.subjectId = null;
    this.lessonIds = [];
    this.testIds = [];
    this.mode.set(mode);
    const load = async (target: ReturnType<typeof signal<CrudOption[]>>, resource: string, params: Record<string, string | number>, text: (row: Row) => string) => {
      if (target().length) return;
      try {
        target.set((await this.api.all<Row>(resource, params)).map(row => ({ id: row['id'], text: text(row) })));
        this.changes.markForCheck();
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      }
    };
    if (mode.kind === 'subject') void load(this.subjects, 'subjects', {}, row => row['name']);
    if (mode.kind === 'room') void load(this.employees, 'employees', { designation_id: 4 }, row => row['name']);
    if (mode.kind === 'lessons') void load(this.lessonCatalog, 'lessons', {}, row => `${row['id']} - ${row['name']}`);
    if (mode.kind === 'knowledge') void load(this.tests, 'knowledge-tests', {}, row => row['name']);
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
    const body = (): [string, string, Record<string, unknown>, string] | null => {
      switch (mode.kind) {
        case 'subject': return this.subjectId ? ['post', `classes/${this.id}/classrooms`, { subject_id: this.subjectId }, 'Atividade socioeducativa adicionada.'] : null;
        case 'room': return ['patch', `classrooms/${mode.room['id']}`, { employee_id: this.employeeId, minimum_grade: this.minimumGrade === '' || this.minimumGrade === null ? null : Number(this.minimumGrade) }, 'Atividade socioeducativa atualizada.'];
        case 'lessons': return this.lessonIds.length ? ['post', `classes/${this.id}/lessons`, { classroom_id: mode.room['id'], lesson_ids: this.lessonIds }, 'Temas adicionados.'] : null;
        case 'knowledge': return this.testIds.length ? ['post', 'knowledge-tests/class-applications', { class_id: this.id, classroom_id: mode.room['id'], knowledge_ids: this.testIds }, 'Teste(s) de conhecimento adicionado(s).'] : null;
        case 'application': return ['patch', `knowledge-tests/class-applications/${mode.application['uuid']}`, { lesson_id: this.applicationLesson }, 'Teste de conhecimento atualizado.'];
      }
    };
    const request = body();
    if (!request) {
      this.error.set('Preencha os campos obrigatórios.');
      return;
    }
    const [method, path, payload, done] = request;
    await this.run(async () => {
      if (method === 'post') await this.api.create(path, payload);
      else await this.api.update(path.slice(0, path.lastIndexOf('/')), path.slice(path.lastIndexOf('/') + 1), payload);
    }, done);
    if (!this.error()) this.mode.set(null);
  }

  async saveWorkload(room: Row, value: string): Promise<void> {
    await this.run(() => this.api.update('classrooms', room['id'], { workload: value === '' ? null : Number(value) }), 'Carga horária atualizada.');
  }

  async removeRoom(room: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: `Deletar Atividade Socioeducativa | ${room['subject_name']}`, message: 'Remover esta atividade socioeducativa da turma?', confirmLabel: 'Remover', danger: true }))) return;
    await this.run(() => this.api.remove(`classes/${this.id}/classrooms`, room['id']), 'Atividade socioeducativa removida.');
  }

  async removeLesson(lesson: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Deletar Tema', message: `Remover o tema "${lesson['name']}" da turma?`, confirmLabel: 'Remover', danger: true }))) return;
    await this.run(() => this.api.remove(`classes/${this.id}/classrooms/${lesson['classroom_id']}/lessons`, lesson['lesson_id']), 'Tema removido.');
  }

  async removeApplication(application: Row): Promise<void> {
    if (!(await this.confirm.ask({ title: 'Deletar Teste de Conhecimento', message: `Remover "${application['test_name']}" da turma?`, confirmLabel: 'Remover', danger: true }))) return;
    await this.run(() => this.api.remove('knowledge-tests/class-applications', application['uuid']), 'Teste de conhecimento removido.');
  }

  private async run(action: () => Promise<unknown>, done: string): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      await action();
      this.notice.set(done);
      this.changed.emit();
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
      this.changes.markForCheck();
    }
  }
}
