import { Component, computed, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { PublicId } from '../../../../core/public-id';
import { ui } from '../../../../shared/ui/tw';
import { ApiUser } from '../../../auth/models/auth.models';
import { LEGACY_FLAGS } from '../../configs/users.configs';
import { UserFormState, UserFormValue } from '../../models/users.models';

/**
 * Cadastro e edição de usuário. Só preenche e devolve os campos; quem grava é a página.
 * Na própria conta a API não deixa mudar senha, situação, vínculo nem perfil, então esses campos somem.
 */
@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  templateUrl: './user-form.component.html',
})
export class UserFormComponent implements OnInit {
  readonly record = input<ApiUser | null>(null);
  /** A pessoa está editando a própria conta. */
  readonly self = input(false);
  /** Opções e andamento; vem como signal porque o painel lateral não atualiza as entradas depois de aberto. */
  readonly state = input.required<Signal<UserFormState>>();

  readonly submitted = output<UserFormValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly flagOptions = LEGACY_FLAGS;
  readonly view = computed(() => this.state()());

  name = '';
  email = '';
  password = '';
  confirm = '';
  partnerId: PublicId | null = null;
  profile: string | null = null;
  flags: string[] = ['read'];
  employeeId: PublicId | null = null;
  activated = true;

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = record.name ?? '';
    this.email = record.email;
    this.profile = record.legacy_profiles?.[0]?.key ?? null;
    this.employeeId = record.employee_id;
    this.partnerId = record.partner_id ?? null;
    this.activated = record.activated;
  }

  valid(): boolean {
    if (!this.name.trim() || !this.email.trim()) return false;
    if (this.password && this.password !== this.confirm) return false;
    return this.record() ? true : Boolean(this.password && this.profile);
  }

  save(): void {
    const { name, email, password, partnerId, profile, flags, employeeId, activated } = this;
    this.submitted.emit({ name, email, password, partnerId, profile, flags, employeeId, activated });
  }
}
