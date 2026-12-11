import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ui } from '../../../../shared/ui/tw';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { PERSONALITY_TABS } from '../../configs/personality-page.configs';
import { PersonalityTab } from '../../models/personality-page.models';

/** "Teste de Personalidade" do legado: uma tela com as abas Testes, Questões e Mensagens (a aba fica no endereço: `?aba=`). */
@Component({
  selector: 'app-personality-page',
  standalone: true,
  imports: [CrudTableComponent],
  templateUrl: './personality-page.component.html',
})
export class PersonalityPageComponent {
  readonly ui = ui;
  readonly tabs = PERSONALITY_TABS;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly key = signal(this.route.snapshot.queryParamMap.get('aba') ?? 'testes');
  readonly active = computed(() => this.tabs.find(tab => tab.key === this.key()) ?? this.tabs[0]);

  select(tab: PersonalityTab): void {
    this.key.set(tab.key);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { aba: tab.key === 'testes' ? null : tab.key }, replaceUrl: true });
  }
}
