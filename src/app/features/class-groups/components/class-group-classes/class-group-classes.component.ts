import { Component, computed, input, output } from '@angular/core';
import { CLASS_STATUS_TONES } from '../../../crud/crud.configs';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';

/** Turmas de um grupo ("Ver Turmas" do legado): cadastrar, editar, excluir, datas na célula e "Ver Turma". */
export function groupClassesConfig(groupId: number): CrudConfig {
  return {
    resource: 'classes', module: 'classes', tableKey: 'admin-group-classes-v1', singular: 'turma', plural: 'Turmas', feminine: true,
    params: { module_id: groupId },
    form: () => import('../group-class-form/group-class-form.component').then(m => m.GroupClassFormComponent),
    asideSize: 'w40',
    columns: [
      { key: 'name', label: 'Turma', minWidth: 240, sort: 'name', get: row => `${row['name']}${row['day_of_week'] ? ` (${row['day_of_week']})` : ''}` },
      { key: 'identifier', label: 'Identificador', width: '140px', align: 'center' },
      { key: 'course_name', label: 'Curso', minWidth: 220 },
      { key: 'started_at', label: 'Início', width: '130px', sort: 'started_at', inline: 'date' },
      { key: 'ended_at', label: 'Término', width: '130px', inline: 'date' },
      { key: 'status', label: 'Status', kind: 'tone', map: CLASS_STATUS_TONES, width: '120px', align: 'center' },
    ],
    fields: [
      { key: 'started_at', label: 'Início', type: 'date', required: true },
      { key: 'ended_at', label: 'Término', type: 'date', nullable: true },
    ],
    rowActions: [{ label: 'Ver Turma', icon: 'open', route: row => ['/turmas', row['id']] }],
  };
}

@Component({
  selector: 'app-class-group-classes',
  standalone: true,
  imports: [CrudTableComponent],
  template: `
    <div class="p-4" data-testid="group-classes">
      <app-crud-table [config]="config()" />
    </div>
  `,
})
export class ClassGroupClassesComponent {
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly config = computed(() => groupClassesConfig(Number(this.row()['id'])));
}
