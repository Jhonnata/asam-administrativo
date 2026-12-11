import { Component, computed, inject, input, signal, viewChildren } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/models/crud.models';
import { OVERVIEW_EXAMS, OVERVIEW_KNOWLEDGE } from '../../configs/class-overview.configs';
import { AssessmentFormComponent } from '../assessment-form/assessment-form.component';
import { AssessmentSubscribersComponent } from '../assessment-subscribers/assessment-subscribers.component';

const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };

/**
 * Aba "Avaliações" do overview (`tb-exams`): os testes de conhecimento aplicados na turma (por padrão de hoje em
 * diante; "Mostrar Todas" traz os passados), com a data editável, os aprendizes e remover; e as listas de avaliação
 * avulsas, com as notas. "Adicionar Avaliação" e "Criar Lista Avaliação (Avulso)" na barra.
 */
@Component({
  selector: 'app-class-assessments-tab',
  standalone: true,
  imports: [CrudTableComponent],
  templateUrl: './class-assessments-tab.component.html',
})
export class ClassAssessmentsTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly tables = viewChildren(CrudTableComponent);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);

  readonly showAll = signal(false);
  readonly params = computed<Record<string, QueryValue>>(() => (this.showAll() ? {} as Record<string, QueryValue> : { from: today() }));
  readonly canUpdate = this.auth.canManageClasses;
  readonly canLaunch = this.auth.canLaunchClasses;

  readonly knowledge = computed<CrudConfig>(() => ({
    ...OVERVIEW_KNOWLEDGE,
    allow: this.auth.isTeacher() ? { update: false, delete: false } : undefined,
    rowActions: [{ label: 'Aprendizes', icon: 'eye', run: row => this.subscribers('knowledge', row) }],
  }));
  readonly exams = computed<CrudConfig>(() => ({
    ...OVERVIEW_EXAMS,
    allow: { update: this.canLaunch() },
    rowActions: [{ label: 'Notas', icon: 'eye', run: row => this.subscribers('exam', row) }],
  }));

  private reload(): void { for (const table of this.tables()) table.reload(); }

  subscribers(kind: 'knowledge' | 'exam', row: CrudRow): false {
    this.aside.open(AssessmentSubscribersComponent, {
      inputs: { kind, assessmentId: String(kind === 'knowledge' ? row['uuid'] : row['id']), classId: this.id(), maxGrade: row['grade'] ?? null },
      outputs: { changed: () => this.reload() },
      title: `${kind === 'knowledge' ? 'Aprendizes' : 'Notas'} · ${row['test_name'] ?? row['name']}`, target: 'custom', size: EAsideCustomSize.w50, id: `assessment-${kind}-${row['uuid'] ?? row['id']}`,
    });
    return false;
  }

  form(kind: 'knowledge' | 'exam'): void {
    this.aside.open(AssessmentFormComponent, {
      inputs: { kind, classId: this.id() },
      outputs: { changed: () => this.reload() },
      title: kind === 'knowledge' ? 'Adicionar avaliação' : 'Criar lista de avaliação (avulso)', target: 'custom', size: EAsideCustomSize.w40, id: `assessment-form-${kind}`,
    });
  }
}
