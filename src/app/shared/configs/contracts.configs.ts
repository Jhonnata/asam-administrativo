export const CONTRACT_STATUS: { id: string; text: string }[] = [
  { id: 'EA', text: 'Em Andamento' }, { id: 'A', text: 'Aguardando' }, { id: 'DI', text: 'Dispensa (Insatisfação)' }, { id: 'DC', text: 'Dispensa (Cadeira)' },
  { id: 'E', text: 'Efetivação' }, { id: 'PI', text: 'Pedido (Insatisfação)' }, { id: 'PIC', text: 'Pedido (Insatisfação - Cadeira)' }, { id: 'TC', text: 'Término de Contrato' },
];

export const DEPARTMENTS: { id: string; text: string }[] = ['Administrativo', 'Comercial', 'Hotelaria - Turismo e Hospitalidade', 'Operacional'].map(value => ({ id: value, text: value }));