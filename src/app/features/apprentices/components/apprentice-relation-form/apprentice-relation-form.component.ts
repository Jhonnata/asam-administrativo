import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { AlguresDatepickerComponent, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { dateOf, dayOf } from '../../../../shared/utils/datepicker-dates';
import { CONTRACT_STATUS, DEPARTMENTS } from '../../../contracts/configs/contracts.configs';
import { ACTIVITY_CATEGORIES } from '../../configs/profile.configs';
import { RelationKind, Row } from '../../models/apprentice-relation-form.models';
import { RelationFormStore } from '../../states/relation-form.store';

const TITLES: Record<RelationKind, string> = { contracts: 'Contrato', schools: 'Escola', contacts: 'Contato', activities: 'Atividade complementar', occurrences: 'Ocorrência' };
const str = (value: unknown) => (value === null || value === undefined ? '' : String(value));
const day = (value: unknown) => str(value).slice(0, 10);

/**
 * Cadastro e edição dos vínculos do aprendiz, com os campos dos diálogos do legado:
 * contrato (empresa, período, status, departamento, folha ASAM, turmas, observações), escola
 * (escola, escolaridade de referência, período, turma, série, ano, observações), contato,
 * atividade complementar (nome, emitido por, categoria, período, duração, observações) e
 * ocorrência (pendências, lista de presença ou turma/atividade socioeducativa, observações).
 *
 * É aberto num painel lateral pelo perfil, por isso tem a própria store.
 */
@Component({
  selector: 'app-apprentice-relation-form',
  standalone: true,
  imports: [AlguresDatepickerComponent, NgTemplateOutlet, FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  providers: [RelationFormStore],
  templateUrl: './apprentice-relation-form.component.html',
})
export class ApprenticeRelationFormComponent implements OnInit {
  readonly dateOf = dateOf;
  readonly dayOf = dayOf;
  readonly ui = ui;
  readonly kind = input.required<RelationKind>();
  readonly apprenticeId = input.required<string>();
  /** Registro da aba (snake_case) quando é edição. */
  readonly record = input<Row | null>(null);
  readonly saved = output<void>();
  private readonly store = inject(RelationFormStore);
  readonly contractStatus = CONTRACT_STATUS;
  readonly departments = DEPARTMENTS;
  readonly categories = ACTIVITY_CATEGORIES;
  readonly editing = computed(() => Boolean(this.record()));
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly partners = this.store.partners;
  readonly classes = this.store.classes;
  readonly schools = this.store.schools;
  readonly educations = this.store.educations;
  readonly sheets = this.store.sheets;
  readonly classrooms = this.store.classrooms;
  readonly pendencyOptions = this.store.pendencyOptions;
  readonly origin = signal<'sheet' | 'other'>('sheet');
  pendencyDraft = '';
  /** Valores do formulário, já com os nomes da v2. */
  v: Record<string, unknown> = {};

  static title(kind: RelationKind, editing: boolean): string { return `${editing ? 'Editar' : 'Adicionar'} ${TITLES[kind].toLocaleLowerCase('pt-BR')}`; }

  ngOnInit(): void {
    const r = this.record() ?? {};
    const kind = this.kind();
    if (kind === 'contracts') {
      this.v = { partner_id: r['partner_id'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), status: r['status'] ?? 'EA', department: r['department'] ?? null, payroll: Boolean(r['payroll']), classes: ((r['classes'] as Row[] | undefined) ?? []).map(item => item['identifier']).filter(Boolean), note: str(r['note']) };
      void this.store.loadPartners();
      void this.store.loadClasses();
    } else if (kind === 'schools') {
      this.v = { school_id: r['school_id'] ?? null, education_id: r['education_id'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), class: str(r['class']), grade: str(r['grade']), year: r['year'] ?? '', note: str(r['note']) };
      void this.store.loadSchools();
      void this.store.loadEducations();
    } else if (kind === 'contacts') {
      this.v = { name: str(r['name']), kinship: str(r['kinship']), email: str(r['email']), phone: str(r['phone']), cell_phone: str(r['cell_phone']) };
    } else if (kind === 'activities') {
      this.v = { name: str(r['name']), issuer: str(r['issuer']), category: r['category'] ?? null, started_at: day(r['started_at']), ended_at: day(r['ended_at']), duration: str(r['duration']), description: str(r['description']) };
    } else {
      const pendencies = ((r['pendencies'] as string[] | undefined) ?? []).map(String);
      this.store.setPendencies(pendencies);
      this.v = { pendencies, note: str(r['note']), sheet_id: null, class_id: null, classroom_id: null };
      if (!this.editing()) { void this.store.loadSheets(this.apprenticeId()); void this.store.loadClasses(); }
    }
  }

  classChanged(classId: PublicId | null): void {
    this.v['class_id'] = classId;
    this.v['classroom_id'] = null;
    void this.store.loadClassrooms(classId);
  }

  /** Pendência digitada (tags do select2 do legado). */
  addPendency(event?: Event): void {
    event?.preventDefault();
    const value = this.pendencyDraft.trim().replace(/;/g, ',');
    if (!value) return;
    this.store.addPendency(value);
    const current = (this.v['pendencies'] as string[] | null) ?? [];
    if (!current.includes(value)) this.v = { ...this.v, pendencies: [...current, value] };
    this.pendencyDraft = '';
  }

  private validate(): string {
    const v = this.v;
    switch (this.kind()) {
      case 'contracts': return !v['partner_id'] ? 'Selecione a empresa.' : !v['started_at'] ? 'Informe a data de início.' : '';
      case 'schools': return !v['school_id'] ? 'Selecione a escola.' : !v['education_id'] ? 'Selecione a escolaridade de referência.' : '';
      case 'contacts': return str(v['name']).trim() ? '' : 'Informe o nome do contato.';
      case 'activities': return !str(v['name']).trim() ? 'Informe o nome da atividade.' : !str(v['issuer']).trim() ? 'Informe onde a atividade foi realizada.' : !str(v['duration']).trim() ? 'Informe a duração.' : '';
      default: return ((v['pendencies'] as unknown[] | null) ?? []).length ? '' : 'Você deve informar ao menos uma pendência.';
    }
  }

  /** Corpo para a v2: tira vazios (na criação), converte números e datas. */
  private body(): Row {
    const body: Row = {};
    for (const [key, value] of Object.entries(this.v)) {
      if (value === '' || value === undefined) { if (this.editing()) body[key] = null; continue; }
      body[key] = key === 'year' && value !== null ? Number(value) : value;
    }
    if (this.kind() === 'occurrences') {
      if (this.editing() || this.origin() === 'sheet') { delete body['class_id']; delete body['classroom_id']; } else delete body['sheet_id'];
      if (this.editing()) delete body['sheet_id'];
    }
    return body;
  }

  async save(): Promise<void> {
    const problem = this.validate();
    this.store.setError(problem);
    if (problem) return;
    if (await this.store.save(this.kind(), this.apprenticeId(), this.record(), this.body())) this.saved.emit();
  }
}
