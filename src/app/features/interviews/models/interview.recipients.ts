import { AutocompleteOption } from '../../../shared/components/autocomplete/autocomplete.component';

/** Para quem é o novo agendamento: pessoas cadastradas (várias, todas do mesmo tipo) ou e-mails avulsos. */
export interface InterviewRecipients {
  mode: 'people' | 'email';
  people: AutocompleteOption[];
  emails: string;
  /** Quem recebe cópia do aviso. */
  cc: string;
}

export const EMPTY_RECIPIENTS: InterviewRecipients = { mode: 'people', people: [], emails: '', cc: '' };

export const MAX_COPIES = 5;

/** "a@x.com; b@x.com" → ["a@x.com", "b@x.com"], sem repetidos. */
export const splitEmails = (text: string): string[] => [...new Set(text.split(/[;,\s]+/).filter(Boolean))];

export const invalidEmails = (text: string): string[] => splitEmails(text).filter(email => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));

export function recipientsReady(value: InterviewRecipients): boolean {
  if (invalidEmails(value.cc).length || splitEmails(value.cc).length > MAX_COPIES) return false;
  if (value.mode === 'people') return value.people.length > 0;
  return splitEmails(value.emails).length > 0 && !invalidEmails(value.emails).length;
}
