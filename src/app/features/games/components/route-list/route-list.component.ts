import { Component, input, output } from '@angular/core';
import { tag, ui } from '@shared/ui/tw';
import { GameRoute, Stage } from '../../models/games.models';

/** As trilhas do jogo, cada uma com os seus portos na ordem. */
@Component({ selector: 'app-route-list', standalone: true, templateUrl: './route-list.component.html' })
export class RouteListComponent {
  readonly routes = input.required<GameRoute[]>();
  readonly canEdit = input(false);

  readonly editRoute = output<GameRoute>();
  readonly removeRoute = output<GameRoute>();
  readonly addStage = output<GameRoute>();
  readonly editStage = output<{ route: GameRoute; stage: Stage }>();
  readonly removeStage = output<Stage>();

  readonly ui = ui;
  readonly tag = tag;
}
