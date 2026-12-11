import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { tag, ui } from '../../../../shared/ui/tw';
import { APPLICANT_STATUS } from '../../configs/subscribers.configs';
import { Enrollment, Found } from '../../models/find-applicant.models';
import { cpfMask } from '../../selection.utils';
import { FindApplicantStore } from '../../states/find-applicant.store';


/**
 * "Encontrar cadastro" da lista de triagens (admin antigo): acha o candidato pelo e-mail ou CPF, mostra os processos
 * seletivos em que se inscreveu (etapa e situação) e permite corrigir o e-mail ou trocar a senha de acesso ao site.
 *
 * É aberto num painel pela lista do motor de cadastros, por isso tem a própria store.
 */
@Component({
  selector: 'app-find-applicant',
  standalone: true,
  imports: [FormsModule, InputComponent],
  providers: [FindApplicantStore],
  templateUrl: './find-applicant.component.html',
})
export class FindApplicantComponent {
  readonly ui = ui;
  readonly tag = tag;
  private readonly store = inject(FindApplicantStore);
  private readonly aside = inject(AsideService);

  readonly searching = this.store.searching;
  readonly searched = this.store.searched;
  readonly results = this.store.results;
  readonly error = this.store.error;
  readonly notice = this.store.notice;
  readonly errors = this.store.errors;
  readonly saving = this.store.saving;
  readonly canEdit = this.store.canEdit;

  email = '';
  cpf = '';
  /** Alterações ainda não gravadas, por candidato. */
  readonly edits = signal<Record<number, { email?: string; password?: string }>>({});

  readonly mask = cpfMask;
  readonly digits = (value: string) => value.replace(/\D/g, '').length;
  readonly date = (value: string | null, time = false) => shortDate(value, time);

  status(item: Enrollment): { label: string; tone: string } { return APPLICANT_STATUS[item.status ?? ''] ?? { label: item.status ?? '—', tone: 'n' }; }
  initials(person: Found): string { return (person.social_name || person.name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }

  async search(): Promise<void> {
    if (await this.store.search(this.email, this.cpf)) this.edits.set({});
  }

  edit(id: number, key: 'email' | 'password', value: string): void {
    this.edits.update(current => ({ ...current, [id]: { ...current[id], [key]: value } }));
  }

  changed(person: Found): boolean {
    const edit = this.edits()[person.id];
    return Boolean(edit && ((edit.email !== undefined && edit.email.trim() !== (person.email ?? '')) || edit.password));
  }

  async update(person: Found): Promise<void> {
    const edit = this.edits()[person.id] ?? {};
    const body: Record<string, string> = {};
    if (edit.email !== undefined && edit.email.trim() !== (person.email ?? '')) body['email'] = edit.email.trim();
    if (edit.password) body['password'] = edit.password;
    if (!(await this.store.update(person.id, body))) return;
    this.edits.update(current => { const next = { ...current }; delete next[person.id]; return next; });
  }

  close(): void { this.aside.close('custom'); }
}
