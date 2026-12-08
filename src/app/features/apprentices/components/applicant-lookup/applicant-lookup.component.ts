import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { ui } from '../../../../shared/ui/tw';
import { formatCpf } from '../../models/apprentice.models';

interface Found { id: number; name: string; cpf: string; email: string }

const FIELD = 'h-10 w-full rounded-[7px] border border-line bg-card px-3 text-[12px] outline-none focus:border-unip';
const LABEL = 'mb-1.5 block text-[9.5px] font-semibold uppercase tracking-[.05em] text-ink-3';

/**
 * "Pesquisar Dados" da lista de aprendizes (findApprentice do legado): acha o cadastro de candidato pelo e-mail
 * ou CPF e deixa trocar o e-mail e a senha de acesso.
 */
@Component({
  selector: 'app-applicant-lookup',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="flex flex-col gap-4 p-5 text-[12px]" data-testid="applicant-lookup">
      <form class="flex flex-col gap-3" (ngSubmit)="search()">
        <label><span [class]="label">E-mail</span><input [class]="field" type="email" name="email" placeholder="Email" [(ngModel)]="email" data-testid="lookup-email"></label>
        <label><span [class]="label">CPF</span><input [class]="field" type="text" name="cpf" placeholder="ex.: 012.345.678-90" maxlength="14" [ngModel]="cpf" (ngModelChange)="cpf = maskCpf($event)" data-testid="lookup-cpf"></label>
        <div class="flex justify-end"><button type="submit" [class]="ui.btnPrimary" [disabled]="searching()" data-testid="lookup-search">{{ searching() ? 'Pesquisando…' : 'Pesquisar' }}</button></div>
      </form>
      @if (message()) { <p class="m-0 rounded-lg bg-bad-bg p-3 text-[11px] text-bad" role="alert" data-testid="lookup-message">{{ message() }}</p> }
      @if (found(); as person) {
        <section class="rounded-[10px] border border-line p-4" data-testid="lookup-result">
          <h3 class="m-0 text-[10px] font-bold uppercase tracking-[.08em] text-unip">Resultado Pesquisa</h3>
          <strong class="mt-2 block text-[13px]">{{ person.name }}</strong>
          <span class="block text-ink-3">CPF {{ formatCpf(person.cpf) }}</span>
          <span class="block text-ink-3">{{ person.email || '—' }}</span>
          <hr class="my-4 border-line">
          <h4 class="m-0 mb-3 text-[11px] font-semibold">Dados para edição:</h4>
          <form class="flex flex-col gap-3" (ngSubmit)="update(person)">
            <label><span [class]="label">E-mail</span><input [class]="field" type="email" name="newEmail" placeholder="Email" [(ngModel)]="newEmail" data-testid="lookup-new-email"></label>
            <label><span [class]="label">Senha</span><input [class]="field" type="password" name="password" autocomplete="new-password" [(ngModel)]="password" data-testid="lookup-password"><small class="mt-1 block text-ink-3">Deixe em branco para manter a senha atual. Mínimo de 8 caracteres.</small></label>
            @if (updateMessage()) { <p [class]="'m-0 rounded-lg p-3 text-[11px] ' + (updated() ? 'bg-ok-bg text-ok' : 'bg-bad-bg text-bad')" role="status" data-testid="lookup-update-message">{{ updateMessage() }}</p> }
            <div class="flex justify-end"><button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="lookup-update">{{ saving() ? 'Salvando…' : 'Alterar Candidato' }}</button></div>
          </form>
        </section>
      }
    </div>
  `,
})
export class ApplicantLookupComponent {
  readonly ui = ui;
  readonly field = FIELD;
  readonly label = LABEL;
  readonly formatCpf = formatCpf;
  private readonly http = inject(HttpClient);

  email = '';
  cpf = '';
  newEmail = '';
  password = '';
  readonly searching = signal(false);
  readonly saving = signal(false);
  readonly message = signal('');
  readonly updateMessage = signal('');
  readonly updated = signal(false);
  readonly found = signal<Found | null>(null);

  maskCpf(value: string): string {
    const digits = String(value ?? '').replace(/\D/g, '').slice(0, 11);
    return digits.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }

  async search(): Promise<void> {
    const email = this.email.trim();
    const cpf = this.cpf.replace(/\D/g, '');
    this.message.set('');
    this.found.set(null);
    if (!email && !cpf) { this.message.set('Informe o e-mail ou o CPF.'); return; }
    if (cpf && cpf.length !== 11) { this.message.set('Informe um CPF válido.'); return; }
    this.searching.set(true);
    try {
      const params: Record<string, string> = { ...(email ? { email } : {}), ...(cpf ? { cpf } : {}) };
      const body = await firstValueFrom(this.http.get<{ data: Found[] }>(apiUrl('applicants/search'), { params }));
      const person = body.data?.[0];
      if (!person) { this.message.set('O CPF ou e-mail informado não está cadastrado!'); return; }
      this.found.set(person);
      this.newEmail = person.email ?? '';
      this.password = '';
      this.updateMessage.set('');
    } catch (error) {
      this.message.set(apiErrorMessage(error, 'Não foi possível pesquisar.'));
    } finally {
      this.searching.set(false);
    }
  }

  async update(person: Found): Promise<void> {
    const payload: Record<string, string> = {};
    const email = this.newEmail.trim();
    if (email && email !== person.email) payload['email'] = email;
    if (this.password) payload['password'] = this.password;
    this.updated.set(false);
    if (!Object.keys(payload).length) { this.updateMessage.set('Altere o e-mail ou informe uma nova senha.'); return; }
    if (payload['password'] && payload['password'].length < 8) { this.updateMessage.set('A senha deve ter ao menos 8 caracteres.'); return; }
    this.saving.set(true);
    try {
      await firstValueFrom(this.http.patch(apiUrl(`applicants/${person.id}`), payload));
      this.found.set({ ...person, email: payload['email'] ?? person.email });
      this.password = '';
      this.updated.set(true);
      this.updateMessage.set('Candidato alterado.');
    } catch (error) {
      this.updateMessage.set(apiErrorMessage(error, 'Não foi possível alterar o candidato.'));
    } finally {
      this.saving.set(false);
    }
  }
}
