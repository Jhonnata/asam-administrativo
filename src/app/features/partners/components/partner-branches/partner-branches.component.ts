import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { tag, ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';

interface Member { id: number; name: string; corporate_name: string | null; cnpj: string | null; branch_type: string | null; address_city: string | null; address_state: string | null; activated: boolean; notes_count?: number }
interface Family { base_cnpj: string | null; corporate_name: string | null; matrix: Member | null; branches: Member[] }

/**
 * Matriz e filiais da empresa, como o "detalhe de filiais" do legado. Lê `partners/cnpj/{raiz}/branches`: a API acha a empresa
 * pela raiz do CNPJ e devolve a família pelo nome fantasia (mesma regra da lista agrupada do legado). Cada linha abre a empresa.
 */
@Component({
  selector: 'app-partner-branches',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <div class="p-3.5" data-testid="partner-branches">
      @if (!root()) {
        <p class="py-6 text-center text-ink-3">Empresa sem CNPJ: não há como localizar matriz e filiais.</p>
      } @else if (loading()) {
        <div class="flex justify-center py-8"><span [class]="ui.spinner"></span></div>
      } @else {
        <p class="mb-3 text-[12px] text-ink-3">Grupo @if (family()?.corporate_name) {<strong class="text-ink">{{ family()!.corporate_name }}</strong> (mesmo nome fantasia, como o agrupamento do legado)} @else {pela raiz do CNPJ <strong class="text-ink">{{ root() }}</strong>} · {{ members().length }} unidade(s)</p>
        <table class="w-full border-collapse text-[12.5px]">
          <thead><tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3"><th class="px-2 py-2">Unidade</th><th class="px-2 py-2">Empresa</th><th class="px-2 py-2">CNPJ</th><th class="px-2 py-2">Cidade</th><th class="px-2 py-2 text-center">Situação</th></tr></thead>
          <tbody>
            @for (member of members(); track member.id) {
              <tr class="border-t border-line" [class.bg-soft]="member.id === current()">
                <td class="px-2 py-2"><span [class]="tag(member.branch_type === 'Matriz' ? 'b' : 'n')">{{ member.branch_type || 'Indefinido' }}</span></td>
                <td class="px-2 py-2">
                  @if (member.id === current()) {<strong class="text-ink">{{ member.name }}</strong> <span class="text-[11px] text-ink-3">(esta)</span>}
                  @else {<a class="font-medium text-unip hover:underline" [routerLink]="['/empresas', member.id]" [attr.data-testid]="'branch-' + member.id">{{ member.name }}</a>}
                  @if (member.corporate_name) {<div class="text-[11px] text-ink-3">{{ member.corporate_name }}</div>}
                </td>
                <td class="px-2 py-2 tabular-nums">{{ member.cnpj || '—' }}</td>
                <td class="px-2 py-2">{{ member.address_city ? member.address_city + (member.address_state ? ' / ' + member.address_state : '') : '—' }}</td>
                <td class="px-2 py-2 text-center"><span [class]="tag(member.activated ? 'g' : 'n')">{{ member.activated ? 'Ativa' : 'Inativa' }}</span></td>
              </tr>
            } @empty {<tr><td colspan="5" class="px-2 py-6 text-center text-ink-3">Nenhuma outra unidade com esta raiz de CNPJ.</td></tr>}
          </tbody>
        </table>
      }
    </div>
  `,
})
export class PartnerBranchesComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly id = input<string | number>();
  readonly record = input<CrudRow | null>(null);
  private readonly api = inject(ApiResource);
  readonly family = signal<Family | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly current = computed(() => Number(this.id() ?? this.record()?.['id']));
  readonly root = computed(() => {
    const digits = String(this.record()?.['cnpj'] ?? '').replace(/\D/g, '');
    return digits.length >= 8 ? digits.slice(0, 8) : null;
  });
  readonly members = computed(() => {
    const family = this.family();
    return family ? [...(family.matrix ? [family.matrix] : []), ...family.branches] : [];
  });

  constructor() {
    effect(() => {
      const root = this.root();
      untracked(() => void this.load(root));
    });
  }

  private async load(root: string | null): Promise<void> {
    if (!root) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      this.family.set(await this.api.get<Family>(`partners/cnpj/${root}/branches`));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
