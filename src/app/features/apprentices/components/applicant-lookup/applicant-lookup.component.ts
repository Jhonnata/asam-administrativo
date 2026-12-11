import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ui } from '../../../../shared/ui/tw';
import { Found } from '../../models/applicant-lookup.models';
import { formatCpf } from '../../models/apprentice.models';
import { ApplicantLookupStore } from '../../states/applicant-lookup.store';

const FIELD = 'h-10 w-full rounded-[7px] border border-line bg-card px-3 text-[12px] outline-none focus:border-unip';
const LABEL = 'mb-1.5 block text-[9.5px] font-semibold uppercase tracking-[.05em] text-ink-3';

/**
 * "Pesquisar Dados" da lista de aprendizes (findApprentice do legado): acha o cadastro de candidato pelo e-mail
 * ou CPF e deixa trocar o e-mail e a senha de acesso.
 *
 * É um painel independente, por isso tem a própria store.
 */
@Component({
  selector: 'app-applicant-lookup',
  standalone: true,
  imports: [FormsModule],
  providers: [ApplicantLookupStore],
  templateUrl: './applicant-lookup.component.html',
})
export class ApplicantLookupComponent {
  readonly ui = ui;
  readonly field = FIELD;
  readonly label = LABEL;
  readonly formatCpf = formatCpf;
  private readonly store = inject(ApplicantLookupStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly searching = this.store.searching;
  readonly saving = this.store.saving;
  readonly message = this.store.message;
  readonly updateMessage = this.store.updateMessage;
  readonly updated = this.store.updated;
  readonly found = this.store.found;

  email = '';
  cpf = '';
  newEmail = '';
  password = '';

  maskCpf(value: string): string {
    const digits = String(value ?? '').replace(/\D/g, '').slice(0, 11);
    return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }

  async search(): Promise<void> {
    const person = await this.store.search(this.email, this.cpf);
    if (!person) return;
    this.newEmail = person.email ?? '';
    this.password = '';
    this.changes.markForCheck();
  }

  async update(person: Found): Promise<void> {
    if (!(await this.store.update(person, this.newEmail, this.password))) return;
    this.password = '';
    this.changes.markForCheck();
  }
}
