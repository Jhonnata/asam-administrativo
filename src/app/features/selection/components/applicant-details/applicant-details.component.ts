import { Component, computed, input } from '@angular/core';
import { shortDate } from '../../../../core/format';
import { GENDER_LABEL } from '../../configs/subscribers.configs';
import { ApplicantDetails } from '../../models/subscriber-profile.models';

/** "Perfil do jovem": dados pessoais, endereço e informações do sistema do candidato. */
@Component({
  selector: 'app-applicant-details',
  standalone: true,
  templateUrl: './applicant-details.component.html',
})
export class ApplicantDetailsComponent {
  readonly person = input.required<ApplicantDetails>();

  readonly groups = computed(() => {
    const p = this.person();
    const date = (value: string | null, time = false) => value ? shortDate(value, time) : null;
    const rows = (items: [string, string | null | undefined][]) => items.map(([label, value]) => ({ label, value: value || '—' }));
    return [
      { title: 'Dados pessoais', rows: rows([['Nome', p.name], ['Nome social', p.social_name], ['CPF', p.cpf], ['E-mail', p.email], ['Sexo', p.gender ? GENDER_LABEL[p.gender] ?? p.gender : null], ['Raça/cor', p.race], ['Nascimento', date(p.birthdate)], ['Celular', p.cell_phone], ['Telefone', p.phone]]) },
      { title: 'Endereço', rows: rows([['CEP', p.zip], ['Endereço', p.address], ['Número', p.address_number], ['Complemento', p.address_complement], ['Bairro', p.address_district], ['Cidade', p.city], ['UF', p.state]]) },
      { title: 'Informações do sistema', rows: rows([['Cadastrado em', date(p.created_at, true)], ['Acesso ao site', p.activated ? 'Ativo' : 'Inativo']]) },
    ];
  });
}
