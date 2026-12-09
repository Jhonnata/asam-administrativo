import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ui } from '../../../../shared/ui/tw';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig } from '../../../crud/crud.models';
import { PERSONALITY_QUESTIONS, PERSONALITY_TESTS, PERSONALITY_TRAITS } from '../../../crud/evaluations.configs';

interface PersonalityTab { key: string; label: string; config: CrudConfig }

/** "Teste de Personalidade" do legado: uma tela com as abas Testes, Questões e Mensagens (a aba fica no endereço: `?aba=`). */
@Component({
  selector: 'app-personality-page',
  standalone: true,
  imports: [CrudTableComponent],
  template: `
    <section [class]="ui.card">
      <div [class]="ui.tabs" role="tablist">
        @for (tab of tabs; track tab.key) {
          <button type="button" role="tab" [class]="ui.tab" [attr.aria-pressed]="active().key === tab.key" [attr.data-testid]="'tab-' + tab.key" (click)="select(tab)">{{ tab.label }}</button>
        }
      </div>
      <div class="p-1">
        @for (tab of [active()]; track tab.key) {<app-crud-table [config]="tab.config" />}
      </div>
    </section>
  `,
})
export class PersonalityPageComponent {
  readonly ui = ui;
  readonly tabs: PersonalityTab[] = [
    { key: 'testes', label: 'Testes', config: PERSONALITY_TESTS },
    { key: 'questoes', label: 'Questões', config: PERSONALITY_QUESTIONS },
    { key: 'mensagens', label: 'Mensagens', config: PERSONALITY_TRAITS },
  ];

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly key = signal(this.route.snapshot.queryParamMap.get('aba') ?? 'testes');
  readonly active = computed(() => this.tabs.find(tab => tab.key === this.key()) ?? this.tabs[0]);

  select(tab: PersonalityTab): void {
    this.key.set(tab.key);
    void this.router.navigate([], { relativeTo: this.route, queryParams: { aba: tab.key === 'testes' ? null : tab.key }, replaceUrl: true });
  }
}
