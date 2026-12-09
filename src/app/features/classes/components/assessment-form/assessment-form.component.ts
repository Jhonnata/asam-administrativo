import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;
const FIELD = 'h-9 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink outline-none focus:border-unip';

/**
 * "Adicionar Avaliação" (`overview.addKnowledge`: atividade socioeducativa, testes de conhecimento e o período) e
 * "Criar Lista Avaliação (Avulso)" (`overview.addExams`: atividade socioeducativa, título, nota máxima, data e
 * descrição) do overview. Os inscritos da atividade entram na avaliação.
 */
@Component({
  selector: 'app-assessment-form',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" novalidate data-testid="assessment-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-select-box mode="floating-label" label="Atividade Socioeducativa *" placeholder="Selecione..." dropdown-parent="body" [filter]="true"
                          [data]="classrooms()" field-value="id" field-text="text" name="classroom" [(ngModel)]="classroomId" data-testid="assessment-classroom" />
        </div>
        @if (kind() === 'knowledge') {
          <div>
            <alg-select-box mode="floating-label" label="Testes de conhecimento *" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true"
                            [data]="tests()" field-value="id" field-text="text" name="tests" [(ngModel)]="testIds" data-testid="assessment-tests" />
          </div>
          <div class="grid gap-3 md:grid-cols-2">
            <div><label [class]="ui.fieldLabel" for="assessment-start">Data Avaliação</label><input id="assessment-start" type="date" [class]="field" name="start" [(ngModel)]="startAt" data-testid="assessment-start" /></div>
            <div><label [class]="ui.fieldLabel" for="assessment-finish">Encerramento</label><input id="assessment-finish" type="date" [class]="field" name="finish" [(ngModel)]="finishAt" /></div>
          </div>
        } @else {
          <div><label [class]="ui.fieldLabel" for="exam-name">Título *</label><input id="exam-name" [class]="field" name="name" maxlength="100" [(ngModel)]="name" data-testid="exam-name" /></div>
          <div class="grid gap-3 md:grid-cols-2">
            <div><label [class]="ui.fieldLabel" for="exam-grade">Nota máxima *</label><input id="exam-grade" type="number" min="0.1" step="0.1" [class]="field" name="grade" [(ngModel)]="grade" data-testid="exam-grade" /></div>
            <div><label [class]="ui.fieldLabel" for="exam-date">Data Avaliação</label><input id="exam-date" type="date" [class]="field" name="date" [(ngModel)]="startAt" data-testid="exam-date" /></div>
          </div>
          <div><label [class]="ui.fieldLabel" for="exam-description">Descrição</label><textarea id="exam-description" rows="3" class="w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none focus:border-unip" name="description" [(ngModel)]="description"></textarea></div>
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="assessment-save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class AssessmentFormComponent implements OnInit {
  readonly ui = ui;
  readonly field = FIELD;
  readonly kind = input.required<'knowledge' | 'exam'>();
  readonly classId = input.required<PublicId>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);

  classroomId: number | null = null;
  testIds: number[] = [];
  startAt = '';
  finishAt = '';
  name = '';
  grade: number | null = 10;
  description = '';
  readonly classrooms = signal<CrudOption[]>([]);
  readonly tests = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      const rooms = await this.api.get<Row[]>(`classes/${this.classId()}/classrooms`);
      this.classrooms.set(rooms.map(room => ({ id: room['id'], text: room['subject_name'] })));
      if (this.kind() === 'knowledge') this.tests.set((await this.api.all<Row>('knowledge-tests')).map(row => ({ id: row['id'], text: row['name'] })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }

  async save(): Promise<void> {
    if (!this.classroomId) { this.error.set('Selecione a atividade socioeducativa.'); return; }
    if (this.kind() === 'knowledge' && !this.testIds.length) { this.error.set('Selecione ao menos um teste de conhecimento.'); return; }
    if (this.kind() === 'exam' && (!this.name.trim() || !this.grade)) { this.error.set('Informe o título e a nota máxima.'); return; }
    this.saving.set(true);
    this.error.set(null);
    try {
      if (this.kind() === 'knowledge') {
        await this.api.create('knowledge-tests/class-applications', { class_id: this.classId(), classroom_id: this.classroomId, knowledge_ids: this.testIds, start_at: this.startAt || null, finish_at: this.finishAt || null });
      } else {
        await this.api.create('exams', { classroom_id: this.classroomId, name: this.name.trim(), grade: Number(this.grade), performed_at: this.startAt || null, description: this.description.trim() || null });
      }
      this.changed.emit();
      this.aside.close('custom');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
      this.changes.markForCheck();
    }
  }
}
