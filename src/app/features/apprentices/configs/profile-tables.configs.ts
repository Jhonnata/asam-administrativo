import { remoteTable } from '../../../core/remote-table';
import { GridRemoteConfig, IGridColumn, IGridRow } from '../../../shared/components/grid-table';
import { CONTRACT_STATUS, DEPARTMENTS } from '../../contracts/configs/contracts.configs';
import { ProfileTable, ProfileTables, RelationTab } from '../models/apprentice-profile.models';
import { classNames, date, pick } from '../profile.utils';
import { ACTIVITY_CATEGORIES } from './profile.configs';

/** Tabelas das abas de um aprendiz (cada uma consulta a API só quando a aba abre). */
export function profileTables(id: string): ProfileTables {
    const editableRemote = (endpoint: string, params: Record<string, number | string> = {}, idField = 'id'): GridRemoteConfig<IGridRow> => ({ ...remoteTable(endpoint, params, {}), idField });
    const dateColumn = (field: string, label: string): IGridColumn => ({ columnDef: field, field, text: label, type: 'date', editable: true, options: { storageFormat: 'YYYY-MM-DD', displayFormat: 'DD/MM/YYYY' }, width: '110px', align: 'center' });
    const actions: IGridColumn = { columnDef: 'actions', field: 'id', text: 'Ações', type: 'text', width: '96px', align: 'center' };
    const select = (field: string, label: string, list: { id: string; text: string }[], width: string): IGridColumn => ({ columnDef: field, field, text: label, type: 'select', editable: true, list, options: { valueField: 'id', labelField: 'text', inline: true }, width });
    const relations: Record<RelationTab, ProfileTable> = {
      contracts: {
        title: 'Gerenciar contratos', empty: 'Nenhum contrato registrado.', remote: editableRemote(`apprentices/${id}/contracts`),
        columns: [
          { columnDef: 'partner', field: 'partner', text: 'Empresa', type: 'text', minWidth: 240, valueGetter: row => [pick(row, 'partner'), row['partnerUuid'] ? `cód.: ${row['partnerUuid']}` : '', row['cnpj'] ? `CNPJ: ${row['cnpj']}` : ''].filter(Boolean).join(' · ') },
          select('department', 'Departamento', DEPARTMENTS, '190px'),
          { columnDef: 'classes', field: 'classes', text: 'Turma(s)', type: 'text', width: '170px', valueGetter: row => classNames(row['classes']) || '—' },
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          select('status', 'Status', CONTRACT_STATUS, '190px'),
          { columnDef: 'payroll', field: 'payroll', text: 'Folha?', type: 'switcher', editable: true, width: '80px', align: 'center' },
          actions,
        ],
      },
      schools: {
        title: 'Gerenciar escolas', empty: 'Nenhuma escola registrada.', remote: editableRemote(`apprentices/${id}/schools`, {}, 'schoolId'),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Escola', type: 'text', minWidth: 240 },
          { columnDef: 'class', field: 'class', text: 'Turma', type: 'text', editable: true, options: { inline: true }, width: '110px' },
          { columnDef: 'grade', field: 'grade', text: 'Série', type: 'text', editable: true, options: { inline: true }, width: '110px' },
          { columnDef: 'year', field: 'year', text: 'Ano', type: 'text', editable: true, options: { inline: true }, width: '80px', align: 'center' },
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          actions,
        ],
      },
      contacts: {
        title: 'Gerenciar contatos', empty: 'Nenhum contato registrado.', remote: editableRemote(`apprentices/${id}/contacts`),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Contato', type: 'text', editable: true, options: { inline: true }, minWidth: 200 },
          { columnDef: 'kinship', field: 'kinship', text: 'Parentesco', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          { columnDef: 'email', field: 'email', text: 'E-mail', type: 'text', editable: true, options: { inline: true }, width: '220px' },
          { columnDef: 'phone', field: 'phone', text: 'Telefone', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          { columnDef: 'cellPhone', field: 'cellPhone', text: 'Celular', type: 'text', editable: true, options: { inline: true }, width: '130px' },
          actions,
        ],
      },
      activities: {
        title: 'Lista de atividades complementares', empty: 'Nenhuma atividade complementar registrada.', remote: editableRemote('complementary-activities', { apprentice_id: id }),
        columns: [
          { columnDef: 'name', field: 'name', text: 'Atividade', type: 'text', editable: true, options: { inline: true }, minWidth: 220 },
          { columnDef: 'issuer', field: 'issuer', text: 'Realizado em', type: 'text', editable: true, options: { inline: true }, width: '200px' },
          select('category', 'Categoria', ACTIVITY_CATEGORIES, '190px'),
          dateColumn('startedAt', 'Início'),
          dateColumn('endedAt', 'Término'),
          actions,
        ],
      },
      occurrences: {
        title: 'Ocorrências', empty: 'Nenhuma ocorrência registrada.', remote: editableRemote('occurrences', { apprentice_id: id }),
        columns: [
          { columnDef: 'classroom', field: 'className', text: 'Turma | Disciplina', type: 'text', minWidth: 220, valueGetter: row => [[pick(row, 'className'), pick(row, 'subjectName')].filter(value => value !== '—').join(' | ') || '—', row['createdBy'] ? `Criado por: ${row['createdBy']}` : ''].filter(Boolean).join(' · ') },
          { columnDef: 'lesson', field: 'sheetName', text: 'Aula', type: 'text', width: '180px', valueGetter: row => pick(row, 'sheetName') },
          { columnDef: 'pendencies', field: 'pendencies', text: 'Pendência(s)', type: 'text', width: '180px', valueGetter: row => pick(row, 'pendencies') },
          { columnDef: 'note', field: 'note', text: 'Observações', type: 'textbox', editable: true, minWidth: 220 },
          { columnDef: 'createdAt', field: 'createdAt', text: 'Data', type: 'text', width: '100px', align: 'center', valueGetter: row => date(row['createdAt']) },
          actions,
        ],
      },
    };
    const contractNotes: ProfileTables['contractNotes'] = {
      remote: remoteTable(`apprentices/${id}/contract-notes`, {}, {}),
      columns: [
        { columnDef: 'partner', field: 'partner', text: 'Empresa', type: 'text', minWidth: 240, valueGetter: row => [pick(row, 'partner'), row['partnerUuid'] ? `cód.: ${row['partnerUuid']}` : '', row['cnpj'] ? `CNPJ: ${row['cnpj']}` : ''].filter(Boolean).join(' · ') },
        { columnDef: 'period', field: 'startedAt', text: 'Período', type: 'text', width: '190px', valueGetter: row => `${date(row['startedAt'])} até ${date(row['endedAt'])}` },
        { columnDef: 'note', field: 'note', text: 'Obs.', type: 'text', minWidth: 280 },
      ],
    };
    return { relations, contractNotes };
}
