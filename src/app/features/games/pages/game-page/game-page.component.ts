import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ConfirmService } from '@shared/services/confirm.service';
import { ui } from '@shared/ui/tw';
import { RankingTableComponent } from '../../components/ranking-table/ranking-table.component';
import { RouteFormComponent } from '../../components/route-form/route-form.component';
import { RouteListComponent } from '../../components/route-list/route-list.component';
import { StageFormComponent } from '../../components/stage-form/stage-form.component';
import { GameRoute, RouteValue, Stage, StageValue } from '../../models/games.models';
import { GameStore } from '../../states/game.store';

/** Um jogo por dentro: trilhas, portos e ranking. */
@Component({
  selector: 'app-game-page',
  standalone: true,
  imports: [RouterLink, RouteListComponent, RankingTableComponent],
  providers: [GameStore],
  templateUrl: './game-page.component.html',
})
export class GamePageComponent {
  readonly ui = ui;
  readonly store = inject(GameStore);
  private readonly aside = inject(AsideService);
  private readonly confirm = inject(ConfirmService);
  readonly tab = signal<'routes' | 'ranking'>('routes');

  constructor() {
    void this.store.load(inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '');
  }

  openRoute(route: GameRoute | null): void {
    this.store.clearFormError();
    this.aside.open(RouteFormComponent, {
      inputs: {
        initial: route ? { name: route.name, description: route.description ?? '', timeout: route.timeout ?? '', published: route.published, activated: route.activated } satisfies RouteValue : null,
        saving: this.store.saving, error: this.store.formError,
      },
      outputs: {
        submitted: async (value: RouteValue) => { if (await this.store.saveRoute(route?.id ?? null, value)) this.aside.close('custom'); },
        cancelled: () => this.aside.close('custom'),
      },
      title: route ? `Editar Trilha · ${route.name}` : 'Cadastrar Trilha', target: 'custom', size: EAsideCustomSize.w40, id: `route-${route?.id ?? 'new'}`,
    });
  }

  openStage(route: GameRoute, stage: Stage | null): void {
    void this.store.loadContents();
    this.aside.open(StageFormComponent, {
      inputs: {
        initial: stage ? {
          name: stage.name, order: stage.order, style: stage.style ?? '', quizId: stage.quiz?.id ?? null, canvasId: stage.canvas?.id ?? null,
          description: stage.description ?? '', history: stage.history ?? '', help: stage.help ?? '', published: stage.published, activated: stage.activated,
        } satisfies StageValue : null,
        quizzes: this.store.quizzes, canvases: this.store.canvases, saving: this.store.saving, error: this.store.formError,
      },
      outputs: {
        submitted: async (value: StageValue) => { if (await this.store.saveStage(route.id, stage?.id ?? null, value)) this.aside.close('custom'); },
        cancelled: () => this.aside.close('custom'),
      },
      title: stage ? `Editar Porto · ${stage.name}` : `Cadastrar Porto · ${route.name}`, target: 'custom', size: EAsideCustomSize.w40, id: `stage-${stage?.id ?? 'new'}`,
    });
  }

  async removeRoute(route: GameRoute): Promise<void> {
    if (await this.confirm.ask({ title: `Deletar Trilha | ${route.name}`, message: 'Realmente deseja deletar esta trilha?', confirmLabel: 'Deletar', danger: true })) await this.store.removeRoute(route.id);
  }

  async removeStage(stage: Stage): Promise<void> {
    if (await this.confirm.ask({ title: `Deletar Porto | ${stage.name}`, message: 'Realmente deseja deletar este porto?', confirmLabel: 'Deletar', danger: true })) await this.store.removeStage(stage.id);
  }
}
