/** Linha da listagem `GET apprentices` (mesmos campos que o admin antigo usa). */
export interface ApprenticeRow {
  id: number | string;
  ra?: string | null;
  name: string;
  socialName?: string | null;
  cpf?: string | null;
  email?: string | null;
  cellPhone?: string | null;
  birthdate?: string | null;
  activated?: string | number | boolean | null;
  photo?: string | null;
  photoUrl?: string | null;
  photoThumbUrl?: string | null;
  classes?: { id?: number | string; name?: string }[];
  contracts?: { id?: number | string; status?: string; activated?: string | number | null; partner?: string | { name?: string } | null; partnerName?: string | null; endedAt?: string | null }[];
}

/** Perfil completo (`GET apprentices/:id`): só os campos exibidos no aside. */
export interface ApprenticeProfile extends ApprenticeRow {
  rg?: string | null;
  rgIssuer?: string | null;
  gender?: string | null;
  race?: string | null;
  nationality?: string | null;
  birthPlace?: string | null;
  education?: string | null;
  phone?: string | null;
  zip?: string | null;
  address?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  motherName?: string | null;
  motherPhone?: string | null;
  fatherName?: string | null;
  fatherPhone?: string | null;
  familyIncome?: string | number | null;
  numberOfPeople?: string | number | null;
  ctps?: string | null;
  nis?: string | null;
  voterTitle?: string | null;
  reservist?: string | null;
}

export type Tone = 'g' | 'a' | 'r' | 'b' | 'n';

const CONTRACT_STATUS: Record<string, { label: string; tone: Tone }> = {
  EA: { label: 'Em andamento', tone: 'g' },
  A: { label: 'Aguardando', tone: 'a' },
  E: { label: 'Efetivação', tone: 'b' },
  DI: { label: 'Dispensa (insatisfação)', tone: 'r' },
  DC: { label: 'Dispensa (cadeira)', tone: 'r' },
  PI: { label: 'Pedido (insatisfação)', tone: 'r' },
  PIC: { label: 'Pedido (insatisfação – cadeira)', tone: 'r' },
  TC: { label: 'Término de contrato', tone: 'n' },
};

const isOn = (value: unknown) => value === true || value === 1 || value === '1';

export function contractStatus(code: string | null | undefined): { label: string; tone: Tone } {
  return CONTRACT_STATUS[code ?? ''] ?? { label: code || '—', tone: 'n' };
}

/** Contrato ativo (ou o último) com o rótulo e a cor da situação. */
export function contractInfo(row: ApprenticeRow): { label: string; tone: Tone; partner: string } | null {
  const contracts = row.contracts ?? [];
  if (!contracts.length) return null;
  const contract = contracts.find(item => isOn(item.activated) || item.status === 'EA') ?? contracts.find(item => !item.endedAt) ?? contracts[0];
  const status = CONTRACT_STATUS[contract.status ?? ''] ?? { label: contract.status || 'Com contrato', tone: 'n' as Tone };
  return { ...status, partner: (typeof contract.partner === 'string' ? contract.partner : contract.partner?.name) ?? contract.partnerName ?? '' };
}

export const isActive = (row: ApprenticeRow) => isOn(row.activated);

export function initials(name: string | null | undefined): string {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
}

export function formatCpf(value: string | null | undefined): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits.length === 11 ? digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : (value || '—');
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : value;
}
