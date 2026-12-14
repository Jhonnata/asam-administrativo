import { PublicId } from '@core/utils/public-id';
import { CrudConfig } from '@shared/crud/models/crud.models';

/** Letras oferecidas às turmas com término. */
export const CLASS_LETTERS = Array.from({ length: 26 }, (_, index) => String.fromCharCode(65 + index)).map(letter => ({ id: letter, text: `TURMA ${letter}` }));

/** Turmas de um grupo ("Ver Turmas" do legado): cadastrar, editar, excluir, datas na célula e "Ver Turma". */
export function groupClassesConfig(groupId: PublicId): CrudConfig {
  return {
    resource: 'classes', module: 'classes', tableKey: 'admin-group-classes-v1', singular: 'turma', plural: 'Turmas', feminine: true,
    params: { module_id: groupId },
    form: () => import('../components/group-class-form/group-class-form.component').then(m => m.GroupClassFormComponent),
    asideSize: 'w40',
    columns: [
      { key: 'name', label: 'Turma', minWidth: 240, sort: 'name', get: row => `${row['name']}${row['day_of_week'] ? ` (${row['day_of_week']})` : ''}` },
      { key: 'identifier', label: 'Identificador', width: '140px', align: 'center' },
      { key: 'course_name', label: 'Curso', minWidth: 220 },
      { key: 'started_at', label: 'Início', width: '130px', sort: 'started_at', inline: 'date' },
      { key: 'ended_at', label: 'Término', width: '130px', inline: 'date' },
      { key: 'status', label: 'Status', catalog: 'class-status', width: '120px', align: 'center' },
    ],
    fields: [
      { key: 'started_at', label: 'Início', type: 'date', required: true },
      { key: 'ended_at', label: 'Término', type: 'date', nullable: true },
    ],
    rowActions: [{ label: 'Ver Turma', icon: 'open', route: row => ['/turmas', row['id']] }],
  };
}
