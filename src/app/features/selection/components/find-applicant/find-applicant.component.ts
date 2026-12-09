import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { shortDate } from '../../../../core/format';
import { AuthStore } from '../../../auth/states/auth.store';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';

interface Enrollment { number: string; status: string | null; approved_at: string | null; process_id: number; process_name: string; started_at: string | null; ended_at: string | null; step_name: string | null }
interface Found { id: number; name: string; social_name: string | null; cpf: string | null; email: string | null; activated: boolean; enrollments?: Enrollment[] }

const STATUS: Record<string, { label: string; tone: string }> = {
  approved: { label: 'Selecionado', tone: 'g' }, inProgress: { label: 'Em andamento', tone: 'b' }, disapproved: { label: 'Reprovado', tone: 'r' },
};

const cpfMask = (value: string): string => value.replace(/\D/g, '').slice(0, 11).replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');

/**
 * "Encontrar cadastro" da lista de triagens (admin antigo): acha o candidato pelo e-mail ou CPF, mostra os processos
 * seletivos em que se inscreveu (etapa e situação) e permite corrigir o e-mail ou trocar a senha de acesso ao site.
 */
@Component({
  selector: 'app-find-applicant',
  standalone: true,
  imports: [FormsModule, InputComponent],
  template: `
    <div [class]="ui.aside" data-testid="find-applicant">
      <div [class]="ui.asideBody">
        <form class="grid gap-3" (ngSubmit)="search()">
          <p class="m-0 text-[12px] text-ink-2">Informe o e-mail ou o CPF usado na inscrição.</p>
          <alg-input mode="floating-label" label="E-mail" type="email" name="email" autocomplete="off" [(ngModel)]="email" data-testid="search-email" />
          <alg-input mode="floating-label" label="CPF" name="cpf" autocomplete="off" [ngModel]="cpf" (ngModelChange)="cpf = mask($event)" data-testid="search-cpf" />
          <div class="flex justify-end"><button type="submit" [class]="ui.btnPrimary" [disabled]="searching() || (!email.trim() && digits(cpf) < 11)" data-testid="search">{{ searching() ? 'Pesquisando…' : 'Pesquisar candidato' }}</button></div>
        </form>
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (notice()) {<div [class]="ui.notice + ' mb-0'" role="status">{{ notice() }}</div>}
        @if (searched() && !results().length && !error()) {<div [class]="ui.empty" data-testid="not-found">Nenhum candidato com esse e-mail ou CPF.</div>}
        @for (person of results(); track person.id) {
          <section class="grid gap-3 rounded-lg border border-line p-3.5" [attr.data-testid]="'applicant-' + person.id">
            <div class="flex items-center gap-2.5">
              <span [class]="ui.cellAvatar">{{ initials(person) }}</span>
              <div class="flex min-w-0 flex-col leading-tight">
                <strong class="truncate text-[13px] text-ink">{{ person.social_name || person.name }}</strong>
                <small class="text-[11px] text-ink-3">{{ person.cpf || 'sem CPF' }} · {{ person.email || 'sem e-mail' }}</small>
              </div>
              @if (!person.activated) {<span [class]="tag('n') + ' ml-auto'">Inativo</span>}
            </div>

            @if (canEdit()) {
              <form class="grid gap-2.5 rounded-md border border-line bg-soft p-3" (ngSubmit)="update(person)" [attr.data-testid]="'edit-' + person.id">
                <div class="text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">Dados de acesso ao site</div>
                <alg-input mode="floating-label" label="E-mail" type="email" [name]="'email-' + person.id" [ngModel]="edits()[person.id]?.email ?? person.email" (ngModelChange)="edit(person.id, 'email', $event)" data-testid="edit-email" />
                <alg-input mode="floating-label" label="Nova senha (vazio = não muda)" type="password" [name]="'password-' + person.id" autocomplete="new-password" [ngModel]="edits()[person.id]?.password ?? ''" (ngModelChange)="edit(person.id, 'password', $event)" data-testid="edit-password" />
                @if (errors()['email']) {<div [class]="ui.fieldError">{{ errors()['email'] }}</div>}
                @if (errors()['password']) {<div [class]="ui.fieldError">{{ errors()['password'] }}</div>}
                <div class="flex justify-end"><button type="submit" [class]="ui.btnOutline" [disabled]="saving() === person.id || !changed(person)" data-testid="edit-save">{{ saving() === person.id ? 'Salvando…' : 'Salvar acesso' }}</button></div>
              </form>
            }

            <div>
              <div class="mb-1.5 text-[11px] font-semibold uppercase tracking-[.045em] text-ink-3">Processos seletivos</div>
              <ul class="m-0 grid list-none gap-2 p-0">
                @for (item of person.enrollments ?? []; track item.number) {
                  <li class="rounded-md border border-line px-3 py-2 text-[12px]" [attr.data-testid]="'enrollment-' + item.number">
                    <div class="flex items-start justify-between gap-2">
                      <a class="font-semibold text-unip hover:underline" [href]="'/processos-seletivos/' + item.process_id">{{ item.process_name }}</a>
                      <span [class]="tag(status(item).tone)">{{ status(item).label }}</span>
                    </div>
                    <div class="mt-0.5 text-ink-2">Etapa: {{ item.step_name || '—' }} · Inscrição {{ item.number }}</div>
                    <div class="text-ink-3">Período: {{ date(item.started_at) }} a {{ date(item.ended_at) }}@if (item.approved_at) { · Selecionado em {{ date(item.approved_at, true) }}}</div>
                  </li>
                } @empty {<li class="text-[12px] text-ink-3">Nenhuma inscrição.</li>}
              </ul>
            </div>
          </section>
        }
      </div>
      <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="close()">Fechar</button></div>
    </div>
  `,
})
export class FindApplicantComponent {
  readonly ui = ui;
  readonly tag = tag;
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);

  email = '';
  cpf = '';
  readonly searching = signal(false);
  readonly searched = signal(false);
  readonly results = signal<Found[]>([]);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});
  readonly saving = signal<number | null>(null);
  readonly edits = signal<Record<number, { email?: string; password?: string }>>({});

  readonly canEdit = () => this.auth.can()('apprentices', 'update');
  readonly mask = cpfMask;
  readonly digits = (value: string) => value.replace(/\D/g, '').length;
  readonly date = (value: string | null, time = false) => shortDate(value, time);

  status(item: Enrollment): { label: string; tone: string } { return STATUS[item.status ?? ''] ?? { label: item.status ?? '—', tone: 'n' }; }
  initials(person: Found): string { return (person.social_name || person.name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }

  async search(): Promise<void> {
    this.searching.set(true);
    this.error.set(null);
    this.notice.set(null);
    try {
      const params: Record<string, string> = {};
      if (this.email.trim()) params['email'] = this.email.trim();
      if (this.cpf.replace(/\D/g, '').length === 11) params['cpf'] = this.cpf.replace(/\D/g, '');
      this.results.set(await this.api.get<Found[]>('applicants/search', params));
      this.edits.set({});
      this.searched.set(true);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.searching.set(false);
    }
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
    this.saving.set(person.id);
    this.errors.set({});
    this.error.set(null);
    try {
      const updated = await this.api.update<Found>('applicants', person.id, body);
      this.results.update(rows => rows.map(row => (row.id === person.id ? { ...row, email: updated.email } : row)));
      this.edits.update(current => { const next = { ...current }; delete next[person.id]; return next; });
      this.notice.set(body['password'] ? 'Acesso atualizado: informe a nova senha ao candidato.' : 'E-mail atualizado.');
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(null);
    }
  }

  close(): void { this.aside.close('custom'); }
}
