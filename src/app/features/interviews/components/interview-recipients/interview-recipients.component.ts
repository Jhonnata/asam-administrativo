import { Component, computed, input, model, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, PillSelectComponent } from '@algures/components';
import { AutocompleteComponent, AutocompleteOption } from '../../../../shared/components/autocomplete/autocomplete.component';
import { ui } from '../../../../shared/ui/tw';
import { RECIPIENT_MODES } from '../../configs/interview.configs';
import { InterviewRecipients, invalidEmails, MAX_COPIES, splitEmails } from '../../models/interview.recipients';

/** Destinatários do novo agendamento: vários candidatos ou vários aprendizes, ou e-mails avulsos, e quem vai em cópia. */
@Component({
  selector: 'app-interview-recipients',
  standalone: true,
  imports: [FormsModule, InputComponent, PillSelectComponent, AutocompleteComponent],
  templateUrl: './interview-recipients.component.html',
  styleUrl: './interview-recipients.component.css',
})
export class InterviewRecipientsComponent {
  readonly value = model.required<InterviewRecipients>();
  readonly search = input.required<(term: string) => Promise<AutocompleteOption[]>>();

  readonly ui = ui;
  readonly modes = RECIPIENT_MODES;
  private readonly picker = viewChild(AutocompleteComponent);

  /** Depois do primeiro escolhido, só aparecem os do mesmo tipo, e quem já está na lista some. */
  readonly filtered = computed(() => {
    const search = this.search();
    return async (term: string) => {
      const chosen = this.value().people;
      const found = await search(term);
      return chosen.length ? found.filter(option => option.kind === chosen[0].kind && !chosen.some(item => item.id === option.id)) : found;
    };
  });

  readonly emailProblem = computed(() => {
    const wrong = invalidEmails(this.value().emails);
    return wrong.length ? `E-mail inválido: ${wrong.join(', ')}` : '';
  });

  readonly copyProblem = computed(() => {
    const wrong = invalidEmails(this.value().cc);
    if (wrong.length) return `E-mail inválido: ${wrong.join(', ')}`;
    return splitEmails(this.value().cc).length > MAX_COPIES ? `No máximo ${MAX_COPIES} cópias.` : '';
  });

  set<K extends keyof InterviewRecipients>(key: K, value: InterviewRecipients[K]): void {
    this.value.update(current => ({ ...current, [key]: value }));
  }

  add(option: AutocompleteOption | null): void {
    if (!option) return;
    this.set('people', [...this.value().people, option]);
    this.picker()?.reset();
  }

  remove(option: AutocompleteOption): void {
    this.set('people', this.value().people.filter(item => item.id !== option.id));
  }
}
