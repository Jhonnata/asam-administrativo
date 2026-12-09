import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiUser } from '../../../auth/models/auth.models';
import { AuthStore } from '../../../auth/states/auth.store';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';

interface Option { id: string | number; text: string }

export const LEGACY_FLAGS: Option[] = [
  { id: 'read', text: 'Ler' },
  { id: 'write', text: 'Cadastrar' },
  { id: 'update', text: 'Alterar' },
  { id: 'delete', text: 'Excluir' },
  { id: 'approve', text: 'Aprovar' },
];

/**
 * Cadastro e edição de usuário. A senha só vai quando preenchida; na própria conta a API não
 * deixa mudar senha, situação, vínculo nem perfil, então esses campos ficam travados.
 */
@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="user-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        @if (self()) {<div [class]="ui.warning">Na própria conta só mudam nome e e-mail. A senha se troca no seu perfil.</div>}
        <div>
          <alg-input label="Nome" mode="floating-label" name="name" [(ngModel)]="name" maxlength="100" required data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div>
          <alg-input label="E-mail" mode="floating-label" type="email" name="email" [(ngModel)]="email" maxlength="200" required autocomplete="off" data-testid="field-email" />
          @if (errors()['email']) {<div [class]="ui.fieldError">{{ errors()['email'] }}</div>}
        </div>
        @if (!self()) {
          <div>
            <alg-input [label]="record() ? 'Nova senha (deixe vazio para manter)' : 'Senha'" mode="floating-label" type="password" name="password" [(ngModel)]="password" autocomplete="new-password" data-testid="field-password" />
            <div class="mt-1 text-[11px] text-ink-3">Mínimo de 8 caracteres, com letra e número.</div>
            @if (errors()['password']) {<div [class]="ui.fieldError">{{ errors()['password'] }}</div>}
          </div>
          @if (password) {
            <div>
              <alg-input label="Confirme a senha" mode="floating-label" type="password" name="confirm" [(ngModel)]="confirm" autocomplete="new-password" data-testid="field-confirm" />
              @if (confirm && confirm !== password) {<div [class]="ui.fieldError">As senhas não conferem.</div>}
            </div>
          }
          <div>
            <alg-select-box label="Perfil" mode="floating-label" name="profile" [data]="profiles()" field-value="id" field-text="text" [(ngModel)]="profile" [allow-clear]="false" dropdown-parent="body" data-testid="field-profile" />
            @if (errors()['legacy_profile']) {<div [class]="ui.fieldError">{{ errors()['legacy_profile'] }}</div>}
          </div>
          <div>
            <alg-select-box label="Ações do perfil (telas antigas)" mode="floating-label" name="flags" [data]="flagOptions" field-value="id" field-text="text" [(ngModel)]="flags" multiple dropdown-parent="body" />
            @if (errors()['legacy_flags']) {<div [class]="ui.fieldError">{{ errors()['legacy_flags'] }}</div>}
          </div>
          <div>
            <alg-select-box label="Funcionário vinculado" mode="floating-label" name="employee" [data]="employees()" field-value="id" field-text="text" [(ngModel)]="employeeId" [filter]="true" dropdown-parent="body" />
            @if (errors()['employee_id']) {<div [class]="ui.fieldError">{{ errors()['employee_id'] }}</div>}
          </div>
          <div>
            <alg-select-box label="Empresa vinculada (usuário de empresa)" mode="floating-label" name="partner" [data]="partners()" field-value="id" field-text="text" [(ngModel)]="partnerId" [filter]="true" dropdown-parent="body" data-testid="field-partner" />
            <div class="mt-1 text-[11px] text-ink-3">Só matrizes, como no legado: o usuário vê a empresa e as filiais.</div>
            @if (errors()['partner_id']) {<div [class]="ui.fieldError">{{ errors()['partner_id'] }}</div>}
          </div>
          <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" />
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !valid()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class UserFormComponent implements OnInit {
  readonly ui = ui;
  readonly record = input<ApiUser | null>(null);
  readonly saved = output<ApiUser>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);

  readonly flagOptions = LEGACY_FLAGS;
  readonly profiles = signal<Option[]>([]);
  readonly employees = signal<Option[]>([]);
  readonly partners = signal<Option[]>([]);
  readonly self = computed(() => this.record()?.id === this.auth.user()?.id);

  name = '';
  email = '';
  password = '';
  confirm = '';
  partnerId: number | null = null;
  profile: string | null = null;
  flags: string[] = ['read'];
  employeeId: number | null = null;
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (record) {
      this.name = record.name ?? '';
      this.email = record.email;
      this.profile = record.legacy_profiles?.[0]?.key ?? null;
      this.employeeId = record.employee_id;
      this.partnerId = record.partner_id ?? null;
      this.activated = record.activated;
    }
    void this.loadOptions();
  }

  valid(): boolean {
    if (!this.name.trim() || !this.email.trim()) return false;
    if (this.password && this.password !== this.confirm) return false;
    return this.record() ? true : Boolean(this.password && this.profile);
  }

  private async loadOptions(): Promise<void> {
    try {
      const [profiles, employees, partners] = await Promise.all([
        this.api.get<{ key: string; name: string | null }[]>('profiles'),
        this.api.all<{ id: number; name: string }>('employees', { active: 1 }).catch(() => []),
        this.api.all<{ id: number; name: string; cnpj: string | null }>('partners', { branch_type: 'Matriz' }).catch(() => []),
      ]);
      this.partners.set(partners.map(partner => ({ id: partner.id, text: partner.cnpj ? `${partner.name} · ${partner.cnpj}` : partner.name })));
      this.profiles.set(profiles.map(profile => ({ id: profile.key, text: `${profile.name ?? profile.key} (${profile.key})` })));
      this.employees.set(employees.map(employee => ({ id: employee.id, text: employee.name })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error, 'Não foi possível carregar os perfis.'));
    }
  }

  async save(): Promise<void> {
    const record = this.record();
    const body: Record<string, unknown> = { name: this.name.trim(), email: this.email.trim() };
    if (!this.self()) {
      body['employee_id'] = this.employeeId || null;
      body['partner_id'] = this.partnerId || null;
      body['activated'] = this.activated;
      if (this.password) body['password'] = this.password;
      const profileChanged = !record || this.profile !== (record.legacy_profiles?.[0]?.key ?? null);
      if (this.profile && profileChanged) {
        body['legacy_profile'] = this.profile;
        body['legacy_flags'] = this.flags.length ? this.flags : ['read'];
      }
    }
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const result = record ? await this.api.update<ApiUser>('users', record.id, body) : await this.api.create<ApiUser>('users', body);
      this.saved.emit(result);
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
