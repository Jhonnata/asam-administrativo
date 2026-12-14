import { Component, input } from '@angular/core';
import { ui } from '@shared/ui/tw';
import { RankingEntry } from '../../models/games.models';

@Component({ selector: 'app-ranking-table', standalone: true, templateUrl: './ranking-table.component.html' })
export class RankingTableComponent {
  readonly entries = input.required<RankingEntry[]>();
  readonly ui = ui;
}
