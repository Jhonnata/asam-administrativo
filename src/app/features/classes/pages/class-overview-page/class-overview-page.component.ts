import { Component, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CLASSES } from '../../../crud/classes.configs';
import { CrudRow } from '../../../crud/crud.models';
import { ClassAssessmentsTabComponent } from '../../components/class-assessments-tab/class-assessments-tab.component';
import { ClassCarometroTabComponent } from '../../components/class-carometro-tab/class-carometro-tab.component';
import { ClassFormComponent } from '../../components/class-form/class-form.component';
import { ClassOverviewPanelComponent } from '../../components/class-overview-panel/class-overview-panel.component';
import { ClassPersonalityTabComponent } from '../../components/class-personality-tab/class-personality-tab.component';
import { ClassSheetsTabComponent } from '../../components/class-sheets-tab/class-sheets-tab.component';
import { ClassSubscribersTabComponent } from '../../components/class-subscribers-tab/class-subscribers-tab.component';
import { InitiationPanelComponent } from '../../components/initiation-panel/initiation-panel.component';
import { CLASS_OVERVIEW_TABS, ClassOverviewTabKey } from '../../models/class-overview.models';
import { ClassOverviewStore } from '../../states/class-overview.store';

/**
 * Overview da turma (`/turmas/:id`, `Classes/Views/overview.php` do legado): o cabeçalho com indicadores e ações
 * (`class-overview-panel`), o botão Editar (só com permissão de editar turmas) e as abas Matriculados, Listas de
 * Presença, Avaliações, Interesses, Carômetro e Iniciação. `?aba=<chave>` abre uma aba direto.
 */
@Component({
  selector: 'app-class-overview-page',
  standalone: true,
  imports: [
    RouterLink, ClassOverviewPanelComponent, ClassSubscribersTabComponent, ClassSheetsTabComponent, ClassAssessmentsTabComponent,
    ClassPersonalityTabComponent, ClassCarometroTabComponent, InitiationPanelComponent,
  ],
  providers: [ClassOverviewStore],
  templateUrl: './class-overview-page.component.html',
  styleUrl: './class-overview-page.component.css',
})
export class ClassOverviewPageComponent {
  readonly ui = ui;
  readonly store = inject(ClassOverviewStore);
  private readonly auth = inject(AuthStore);
  private readonly aside = inject(AsideService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly id = computed(() => this.params().get('id') ?? '');
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));
  readonly tabs = computed(() => CLASS_OVERVIEW_TABS.filter(tab => this.auth.can()(tab.module ?? 'classes', 'view')));
  /** Aba aberta: a da URL (`?aba=`) quando existe e é permitida; senão a primeira. */
  readonly active = computed<ClassOverviewTabKey | null>(() => {
    const wanted = this.query().get('aba');
    return this.tabs().find(tab => tab.key === wanted)?.key ?? this.tabs()[0]?.key ?? null;
  });
  /** Repassa a recarga ao painel do cabeçalho (ex.: depois de transferir aprendizes). */
  readonly reload = () => this.store.reload(this.id());

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.store.load(id));
    });
    effect(() => {
      if (this.query().get('aba') && this.store.record()) {
        untracked(() => requestAnimationFrame(() => document.getElementById('class-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
      }
    });
  }

  select(key: ClassOverviewTabKey): void {
    void this.router.navigate([], { queryParams: { aba: key }, queryParamsHandling: 'merge', replaceUrl: true });
  }

  edit(record: CrudRow): void {
    this.aside.open(ClassFormComponent, {
      inputs: { config: CLASSES, record, resource: 'classes' },
      outputs: { saved: () => void this.store.reload(this.id()) },
      title: 'Editar turma', target: 'custom', size: EAsideCustomSize.w50, id: `classes-${this.id()}`,
    });
  }
}
