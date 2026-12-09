import { Component, computed, inject, input, signal, viewChildren } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { OVERVIEW_EXAMS, OVERVIEW_KNOWLEDGE } from '../../overview/class-overview.configs';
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
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
      <div [class]="ui.segTabs" role="group" aria-label="Filtro">
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="!showAll()" (click)="showAll.set(false)">A partir de hoje</button>
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="showAll()" (click)="showAll.set(true)" data-testid="assessments-all">Mostrar Todas</button>
      </div>
      @if (canUpdate()) {
        <div class="flex flex-wrap gap-2">
          <button type="button" [class]="ui.btnOutline" (click)="form('knowledge')" data-testid="assessments-new">Adicionar Avaliação</button>
          <button type="button" [class]="ui.btnOutline" (click)="form('exam')" data-testid="assessments-exam">Criar Lista Avaliação (Avulso)</button>
        </div>
      }
    </div>
    <app-crud-table [config]="knowledge" [pathParams]="{ id: id() }" [extraParams]="params()" />
    <h3 class="mx-3 mt-4 text-[13px] font-bold text-ink">Listas de avaliação avulsas</h3>
    <app-crud-table [config]="exams" [pathParams]="{ id: id() }" />
  `,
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
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));

  readonly knowledge: CrudConfig = { ...OVERVIEW_KNOWLEDGE, rowActions: [{ label: 'Aprendizes', icon: 'eye', run: row => this.subscribers('knowledge', row) }] };
  readonly exams: CrudConfig = { ...OVERVIEW_EXAMS, rowActions: [{ label: 'Notas', icon: 'eye', run: row => this.subscribers('exam', row) }] };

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
