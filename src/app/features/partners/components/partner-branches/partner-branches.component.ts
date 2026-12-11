import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { PartnerBranchesStore } from '../../states/partner-branches.store';

/**
 * Matriz e filiais da empresa, como o "detalhe de filiais" do legado. Lê `partners/cnpj/{raiz}/branches`: a API acha a empresa
 * pela raiz do CNPJ e devolve a família pelo nome fantasia (mesma regra da lista agrupada do legado). Cada linha abre a empresa.
 *
 * É uma aba do motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-partner-branches',
  standalone: true,
  imports: [RouterLink],
  providers: [PartnerBranchesStore],
  templateUrl: './partner-branches.component.html',
})
export class PartnerBranchesComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly id = input<string | number>();
  readonly record = input<CrudRow | null>(null);
  private readonly store = inject(PartnerBranchesStore);
  readonly family = this.store.family;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly members = this.store.members;

  readonly current = computed(() => String(this.id() ?? this.record()?.['id'] ?? ''));
  readonly root = computed(() => {
    const digits = String(this.record()?.['cnpj'] ?? '').replace(/\D/g, '');
    return digits.length >= 8 ? digits.slice(0, 8) : null;
  });
  constructor() {
    effect(() => {
      const root = this.root();
      if (root) untracked(() => void this.store.load(root));
    });
  }
}
