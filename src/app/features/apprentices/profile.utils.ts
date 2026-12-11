import { IGridRow } from '../../shared/components/grid-table';
import { PROFILE_GENDERS } from './configs/profile.configs';
import { formatDate } from './models/apprentice.models';
import { InfoItem, Person } from './models/apprentice-profile.models';

export const text = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (value === true || value === 1 || value === '1') return 'Sim';
  if (value === false || value === 0 || value === '0') return 'Não';
  if (Array.isArray(value)) return value.length ? value.map(item => typeof item === 'object' && item ? (item as { name?: string }).name ?? '' : String(item)).filter(Boolean).join(', ') : '—';
  if (typeof value === 'object') return (value as { name?: string }).name ?? '—';
  return String(value);
};
export const date = (value: unknown) => formatDate(typeof value === 'string' ? value : null);
export const pick = (row: IGridRow, ...keys: string[]) => { for (const key of keys) { const value = row[key]; if (value !== null && value !== undefined && value !== '') return text(value); } return '—'; };
export const isOn = (value: unknown) => value === true || value === 1 || value === '1' || String(value).toLowerCase() === 'true';

/** Os blocos da aba "Sobre". */
export function aboutSections(p: Person): { title: string; items: InfoItem[] }[] {
  const g = (items: [string, unknown][]): InfoItem[] => items.map(([label, value]) => ({ label, value: text(value) }));
  const address = [p['address'] && `${p['address']}${p['addressNumber'] ? ', ' + p['addressNumber'] : ''}`, p['addressComplement'], p['addressDistrict']].filter(Boolean).join(' · ');
  const city = [p['addressCity'], p['addressState']].filter(value => value && typeof value !== 'object').join(' / ');
  return [
    { title: 'Dados Pessoais', items: g([
      ['Data de nascimento', date(p.birthdate)], ['Sexo', PROFILE_GENDERS[String(p.gender)] ?? p.gender], ['LGBT+', p['lgbt']], ['Naturalidade', p.birthPlace],
      ['Estado civil', p['maritalStatus']], ['Escolaridade', p['educationName'] ?? p['education']], ['Telefone', p.phone], ['Doenças limitadoras', p['healthProblems'] ?? 'Não possui'],
    ]) },
    { title: 'Perfil Socioeconômico', items: g([
      ['Chefe de família', p['headFamily']], ['Escolaridade do chefe', p['educationHeadFamily']], ['Pessoas na casa', p['numberOfPeople']], ['Renda familiar', p['familyIncome']],
      ['Moradia', p['typeHousing']], ['Zona', p['zona']], ['Convênio médico', p['medicalInsurance']], ['Benefício', p['benefit']],
      ['NIS', p['nis']], ['CRAS', p['cras']], ['Encaminhamento', p['forwardingType']], ['Coleta de lixo', p['garbageCollection']],
    ]) },
    { title: 'Áreas de Interesse e Estudo', items: g([['Área de interesse', p['interestArea']], ['Área de estudo', p['studyArea']], ['Disponível aos fins de semana', p['weekendAvailability']]]) },
    { title: 'Documentação', items: g([
      ['RG', p['rg']], ['Órgão emissor', [p['rgIssuer'], p['rgState']].filter(Boolean).join(' / ')], ['Emissão do RG', date(p['rgIssueDate'])], ['CTPS', p['ctps']],
      ['Título de eleitor', p['voterTitle']], ['Reservista', p['reservist']],
    ]) },
    { title: 'Endereço Residencial', items: g([['CEP', p['zip']], ['Logradouro', address], ['Cidade / UF', city]]) },
    { title: 'Filiação', items: g([
      ['Pai', p['fatherName']], ['Profissão do pai', p['fatherWork']], ['Telefone do pai', p['fatherPhone']], ['Estado civil do pai', p['fatherMaritalStatus']],
      ['Mãe', p['motherName']], ['Profissão da mãe', p['motherWork']], ['Telefone da mãe', p['motherPhone']], ['Estado civil da mãe', p['motherMaritalStatus']],
    ]) },
    { title: 'Informações do Sistema', items: g([['Cadastrado em', date(p['createdAt'])], ['Atualizado em', date(p['updatedAt'])]]) },
  ];
}

export const classNames = (value: unknown): string => Array.isArray(value) ? value.map(item => (item as { name?: string }).name).filter(Boolean).join(', ') : '';
