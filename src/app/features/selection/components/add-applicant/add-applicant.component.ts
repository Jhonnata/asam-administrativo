import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AlguresDatepickerComponent, InputComponent, SelectBox } from '@algures/components';
import { formatDay } from '../../../../core/format';
import { ui } from '../../../../shared/ui/tw';
import { GENDERS } from '../../configs/subscribers.configs';
import { Found } from '../../models/find-applicant.models';
import { cpfMask } from '../../selection.utils';
import { AddApplicantStore } from '../../states/add-applicant.store';

/**
 * "Adicionar candidato" do admin antigo: procura por e-mail ou CPF; achou, inscreve; não achou, cadastra
 * (todos os campos obrigatórios) e inscreve.
 */
@Component({
  selector: 'app-add-applicant',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, AlguresDatepickerComponent],
  providers: [AddApplicantStore],
  templateUrl: './add-applicant.component.html',
})
export class AddApplicantComponent {
  readonly ui = ui;
  readonly genders = GENDERS;
  readonly mask = cpfMask;

  readonly processId = input.required<string>();
  readonly added = output<void>();
  readonly cancelled = output<void>();

  private readonly store = inject(AddApplicantStore);
  readonly busy = this.store.busy;
  readonly searched = this.store.searched;
  readonly results = this.store.results;
  readonly error = this.store.error;
  readonly canRegister = this.store.canRegister;

  readonly registering = signal(false);
  email = '';
  cpf = '';
  skipRules = false;
  person = { name: '', email: '', cpf: '', gender: '', birthdate: '' };
  birth: Date | null = null;

  canSearch(): boolean { return Boolean(this.email.trim()) || this.cpf.replace(/\D/g, '').length === 11; }
  complete(): boolean { return Object.values(this.person).every(value => value.trim()); }

  async search(): Promise<void> {
    if (!this.canSearch()) return;
    this.registering.set(false);
    const params: Record<string, string> = {};
    if (this.email.trim()) params['email'] = this.email.trim();
    if (this.cpf.replace(/\D/g, '').length === 11) params['cpf'] = this.cpf.replace(/\D/g, '');
    await this.store.search(params);
  }

  startRegister(): void {
    this.person = { name: '', email: this.email.trim(), cpf: this.cpf, gender: '', birthdate: '' };
    this.birth = null;
    this.registering.set(true);
  }

  setBirth(date: Date | null): void {
    this.birth = date;
    this.person.birthdate = date ? formatDay(date) : '';
  }

  async enroll(found: Found): Promise<void> {
    if (await this.store.enroll(this.processId(), found.id, this.skipRules)) this.finish();
  }

  async register(): Promise<void> {
    if (!this.complete()) return;
    /** Como no admin antigo, a senha inicial do candidato é o CPF sem pontuação. */
    const body = { ...this.person, name: this.person.name.trim(), email: this.person.email.trim(), password: this.person.cpf.replace(/D/g, '') };
    if (await this.store.register(this.processId(), body, this.skipRules)) this.finish();
    else if (this.results().length) this.registering.set(false);
  }

  private finish(): void {
    this.email = '';
    this.cpf = '';
    this.registering.set(false);
    this.store.reset();
    this.added.emit();
  }
}
