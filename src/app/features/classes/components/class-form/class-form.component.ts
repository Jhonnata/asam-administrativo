import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudConfig, CrudOption, CrudRow } from '../../../crud/crud.models';

type Row = Record<string, any>;

const day = (value: unknown) => (value ? String(value).slice(0, 10) : '');

/** Dias do select "Dia da Semana" do legado (só de segunda a sexta). */
export const CLASS_WEEK_DAYS: CrudOption[] = [
  { id: 'SEGUNDA', text: 'Segunda-feira' }, { id: 'TERÇA', text: 'Terça-feira' }, { id: 'QUARTA', text: 'Quarta-feira' },
  { id: 'QUINTA', text: 'Quinta-feira' }, { id: 'SEXTA', text: 'Sexta-feira' },
];

/** Texto do curso no select do legado: "{nome} ({modalidade}) | ({duração}hrs)". */
export const courseText = (row: Row) => `${row['name']} (${row['modality']?.['name'] ?? ''}) | (${row['duration'] ?? ''}hrs)`;

/**
 * "Cadastrar Turma" e "Atualizar Turma" do legado: nome (mínimo de 10 letras), curso, "Turma de Empresa?" e
 * "Turma de Ambientação?" (uma desliga a outra; as duas apagam e travam o término; a de empresa mostra o dia da
 * semana), período, nº de vagas, média, grupo e descrição. O curso não muda depois de criada: as atividades
 * socioeducativas da turma vêm dele (a v2 recusa a troca).
 */
@Component({
  selector: 'app-class-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" data-testid="crud-form" novalidate>
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="class-error">{{ error() }}</div>}
        <div class="grid gap-4">
          <div>
            <alg-input mode="floating-label" label="Nome *" placeholder="Nome da Turma" name="name" [(ngModel)]="name" (ngModelChange)="clear('name')" data-testid="field-name" />
            @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
          </div>
          <div>
            <alg-select-box mode="floating-label" label="Curso *" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [disabled]="!!record()"
                            [data]="courses()" field-value="id" field-text="text" name="course" [(ngModel)]="courseId" (ngModelChange)="clear('course_id')" data-testid="field-course_id" />
            @if (errors()['course_id']) {<div [class]="ui.fieldError">{{ errors()['course_id'] }}</div>}
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <alg-toggle-switch label="Turma de Empresa?" name="only_with_contract" [disabled]="ambiance" [ngModel]="onlyWithContract" (ngModelChange)="setCompany($event)" data-testid="field-only_with_contract" />
            <alg-toggle-switch label="Turma de Ambientação?" name="ambiance" [disabled]="onlyWithContract" [ngModel]="ambiance" (ngModelChange)="setAmbiance($event)" data-testid="field-ambiance" />
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <alg-input mode="floating-label" type="date" label="Data Início *" name="started_at" [(ngModel)]="startedAt" (ngModelChange)="clear('started_at')" data-testid="field-started_at" />
              @if (errors()['started_at']) {<div [class]="ui.fieldError">{{ errors()['started_at'] }}</div>}
            </div>
            <div>
              <alg-input mode="floating-label" type="date" label="Data Término" name="ended_at" [disabled]="ambiance || onlyWithContract" [(ngModel)]="endedAt" (ngModelChange)="clear('ended_at')" data-testid="field-ended_at" />
              @if (errors()['ended_at']) {<div [class]="ui.fieldError">{{ errors()['ended_at'] }}</div>}
            </div>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div>
              <alg-input mode="floating-label" type="number" label="Nº de Vagas" placeholder="Ex.: 30" name="offered_places" [(ngModel)]="offeredPlaces" (ngModelChange)="clear('offered_places')" data-testid="field-offered_places" />
              @if (errors()['offered_places']) {<div [class]="ui.fieldError">{{ errors()['offered_places'] }}</div>}
            </div>
            <div>
              <alg-input mode="floating-label" type="number" label="Média" placeholder="Ex.: 60.5" name="minimum_grades" [(ngModel)]="minimumGrades" (ngModelChange)="clear('minimum_grades')" data-testid="field-minimum_grades" />
              @if (errors()['minimum_grades']) {<div [class]="ui.fieldError">{{ errors()['minimum_grades'] }}</div>}
            </div>
          </div>
          @if (onlyWithContract) {
            <alg-select-box mode="floating-label" label="Dia da Semana" placeholder="Selecione..." dropdown-parent="body" [data]="days" field-value="id" field-text="text"
                            name="day_of_week" [(ngModel)]="dayOfWeek" data-testid="field-day_of_week" />
          }
          <alg-select-box mode="floating-label" label="Grupo" placeholder="Selecione..." dropdown-parent="body" [filter]="true" [data]="groups()" field-value="id" field-text="text"
                          name="module_id" [(ngModel)]="moduleId" data-testid="field-module_id" />
          <label class="grid gap-1"><span [class]="ui.fieldLabel">Descrição:</span>
            <textarea class="min-h-28 w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip" rows="7" name="description"
                      placeholder="Informe uma breve descrição." [(ngModel)]="description" data-testid="field-description"></textarea></label>
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="save">{{ saving() ? 'Salvando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class ClassFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input<CrudConfig | null>(null);
  readonly record = input<CrudRow | null>(null);
  readonly resource = input<string | null>(null);
  readonly saved = output<CrudRow>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);
  readonly days = CLASS_WEEK_DAYS;

  name = '';
  courseId: number | null = null;
  onlyWithContract = false;
  ambiance = false;
  startedAt = '';
  endedAt = '';
  offeredPlaces: number | string | null = null;
  minimumGrades: number | string | null = null;
  dayOfWeek: string | null = null;
  moduleId: number | null = null;
  description = '';
  readonly courses = signal<CrudOption[]>([]);
  readonly groups = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (record) {
      this.name = String(record['name'] ?? '');
      this.courseId = record['course_id'] ?? null;
      this.onlyWithContract = record['only_with_contract'] === true;
      this.ambiance = record['ambiance'] === true;
      this.startedAt = day(record['started_at']);
      this.endedAt = this.onlyWithContract || this.ambiance ? '' : day(record['ended_at']);
      this.offeredPlaces = record['offered_places'] || null;
      this.minimumGrades = record['minimum_grades'] ?? null;
      this.dayOfWeek = record['day_of_week'] ?? null;
      this.moduleId = record['module_id'] ?? null;
      this.description = String(record['description'] ?? '');
    }
    void this.load();
  }

  private async load(): Promise<void> {
    try {
      const [courses, groups] = await Promise.all([this.api.all<Row>('courses', {}), this.api.all<Row>('class-groups', {})]);
      this.courses.set(courses.map(row => ({ id: row['id'], text: courseText(row) })));
      this.groups.set(groups.map(row => ({ id: row['id'], text: String(row['name']) })));
      this.changes.markForCheck();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  /** "Turma de Empresa?": apaga e trava o término, mostra o dia da semana e trava a ambientação. */
  setCompany(value: boolean): void {
    this.onlyWithContract = value;
    if (value) this.endedAt = '';
    else this.dayOfWeek = null;
  }

  /** "Turma de Ambientação?": apaga e trava o término e trava a de empresa. */
  setAmbiance(value: boolean): void {
    this.ambiance = value;
    if (value) {
      this.endedAt = '';
      this.dayOfWeek = null;
    }
  }

  clear(key: string): void {
    if (this.errors()[key]) this.errors.update(list => { const { [key]: _, ...rest } = list; return rest; });
  }

  private problems(): Record<string, string> {
    const problems: Record<string, string> = {};
    if (!this.name.trim() || this.name.trim().length < 10) problems['name'] = 'Você deve informar o nome da turma';
    if (!this.record() && !this.courseId) problems['course_id'] = 'Você deve informar um Curso.';
    if (!this.startedAt) problems['started_at'] = 'Informe da data de Início';
    else if (this.endedAt && this.endedAt < this.startedAt) problems['ended_at'] = 'O término não pode ser anterior ao início.';
    return problems;
  }

  async save(): Promise<void> {
    const problems = this.problems();
    this.errors.set(problems);
    if (Object.keys(problems).length) return;
    const number = (value: number | string | null) => (value === null || value === '' ? null : Number(value));
    const body: Record<string, unknown> = {
      name: this.name.trim().toUpperCase(), started_at: this.startedAt, ended_at: this.ambiance || this.onlyWithContract ? null : this.endedAt || null,
      only_with_contract: this.onlyWithContract, ambiance: this.ambiance, offered_places: number(this.offeredPlaces) ?? 0, minimum_grades: number(this.minimumGrades),
      day_of_week: this.onlyWithContract ? this.dayOfWeek : null, module_id: this.moduleId, description: this.description.trim() || null,
    };
    const record = this.record();
    if (!record) body['course_id'] = this.courseId;
    this.saving.set(true);
    this.error.set(null);
    try {
      const saved = record ? await this.api.update<CrudRow>('classes', record['id'], body) : await this.api.create<CrudRow>('classes', body);
      this.saved.emit(saved);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
