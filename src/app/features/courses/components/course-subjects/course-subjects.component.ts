import { ChangeDetectorRef, Component, inject, input, OnInit, output } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { Classification, CourseSubject, Mode } from '../../models/course-subjects.models';
import { CourseSubjectsStore } from '../../states/course-subjects.store';

const FIELD = 'h-9 w-full rounded-[7px] border border-line bg-card px-3 text-[12px] outline-none focus:border-unip';

/**
 * Atividades socioeducativas do curso (o painel do "detalhe" do legado): incluir atividades da base,
 * tirar do curso e, por atividade, cadastrar classificação nova, ligar uma existente com a performance
 * mínima e editar/remover as classificações já ligadas.
 *
 * É um painel do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-course-subjects',
  standalone: true,
  imports: [FormsModule, DecimalPipe, InputComponent, SelectBox],
  providers: [CourseSubjectsStore],
  templateUrl: './course-subjects.component.html',
})
export class CourseSubjectsComponent implements OnInit {
  readonly ui = ui;
  readonly tag = tag;
  readonly field = FIELD;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();

  private readonly store = inject(CourseSubjectsStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  readonly subjects = this.store.subjects;
  readonly loading = this.store.loading;
  readonly busy = this.store.busy;
  readonly error = this.store.error;
  readonly formError = this.store.formError;
  readonly mode = this.store.mode;
  readonly available = this.store.available;
  readonly classificationOptions = this.store.classificationOptions;
  readonly closePanel = this.store.close;
  toAdd: number[] = [];
  existingId: number | null = null;
  draft = { name: '', abbreviation: '', performance: '', description: '' };
  performances: Record<number, string> = {};

  ngOnInit(): void { void this.store.load(String(this.row()['id'])); }

  panelTitle(mode: Mode): string {
    return { new: 'Cadastrar Classificação', existing: 'Adicionar Classificação', list: 'Editar Classificações' }[mode.kind] + ' | ' + mode.subject.name;
  }

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }

  open(kind: Mode['kind'], subject: CourseSubject): void {
    this.draft = { name: '', abbreviation: '', performance: '', description: '' };
    this.existingId = null;
    if (kind === 'list') this.fillPerformances(subject);
    this.store.open({ kind, subject } as Mode);
  }

  async addSubjects(): Promise<void> {
    if (!this.toAdd.length) return;
    if (await this.store.addSubjects(this.toAdd)) this.done(() => (this.toAdd = []));
  }

  async removeSubject(subject: CourseSubject): Promise<void> {
    if (!await this.confirm.ask({ title: `Remover Atividade Socioeducativa | ${subject.name}`, message: 'Realmente deseja remover esta Atividade Socioeducativa do curso?', confirmLabel: 'Remover', danger: true })) return;
    if (await this.store.removeSubject(subject.id)) this.done();
  }

  async saveClassification(mode: Mode): Promise<void> {
    const performanceProblem = this.performanceError(this.draft.performance);
    const performance = Number(String(this.draft.performance).replace(',', '.'));
    if (mode.kind === 'new') {
      const problem = !this.draft.name.trim() ? 'Você deve informar o nome.' : !this.draft.abbreviation.trim() ? 'Você deve informar o código da classificação.' : performanceProblem || (!this.draft.description.trim() ? 'Você deve informar a descrição.' : '');
      this.store.setFormError(problem);
      if (problem) return;
      const body = { name: this.draft.name.trim(), abbreviation: this.draft.abbreviation.trim(), description: this.draft.description.trim(), performance };
      if (await this.store.createClassification(mode.subject.id, body)) this.done();
    } else if (mode.kind === 'existing') {
      const problem = !this.existingId ? 'Você deve informar a classificação.' : performanceProblem;
      this.store.setFormError(problem);
      if (problem) return;
      if (await this.store.linkClassification(mode.subject.id, this.existingId!, performance)) this.done();
    }
  }

  async savePerformance(subject: CourseSubject, item: Classification): Promise<void> {
    const value = this.performances[item.id];
    const problem = this.performanceError(value);
    this.store.setFormError(problem);
    if (problem) return;
    if (await this.store.savePerformance(subject.id, item.id, Number(String(value).replace(',', '.')))) this.done();
  }

  async removeClassification(subject: CourseSubject, item: Classification): Promise<void> {
    if (!await this.confirm.ask({ title: `Remover Classificação | ${item.name}`, message: 'Realmente deseja remover esta classificação da Atividade Socioeducativa neste curso?', confirmLabel: 'Remover', danger: true })) return;
    if (await this.store.removeClassification(subject.id, item.id)) this.done();
  }

  /** Depois de gravar: atualiza as performances do painel aberto e avisa a lista de cursos. */
  private done(then?: () => void): void {
    then?.();
    const current = this.mode();
    if (current?.kind === 'list') this.fillPerformances(current.subject);
    this.changed.emit();
    this.changes.markForCheck();
  }

  private fillPerformances(subject: CourseSubject): void {
    this.performances = Object.fromEntries(subject.classifications.map(item => [item.id, String(item.performance)]));
  }

  private performanceError(value: string): string {
    const normalized = String(value ?? '').trim().replace(',', '.');
    if (!normalized) return 'Informe a performance para atingir essa classificação.';
    if (!/^\d{1,2}(\.\d{1,2})?$|^100(\.0{1,2})?$/.test(normalized)) return 'Informe corretamente a porcentagem no formato 99.99.';
    return '';
  }
}
