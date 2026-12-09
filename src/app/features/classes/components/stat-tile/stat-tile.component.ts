import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Ícone do indicador: um desenho simples, na cor da marca (`tone`). */
export type TileIcon = 'people' | 'list' | 'check' | 'book' | 'chart' | 'clock' | 'alert';
export type TileTone = 'b' | 'g' | 'a' | 'r' | 'n';

const PATHS: Record<TileIcon, string> = {
  people: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  check: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM20 17v4H6.5',
  chart: 'M18 20V10M12 20V4M6 20v-6',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
  alert: 'M12 9v4M12 17h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
};

/**
 * Indicador compacto: ícone, rótulo e linha de apoio à esquerda e o número à direita, na mesma linha (sem área vazia).
 * O conteúdo projetado aparece embaixo (ex.: a divisão por gênero).
 */
@Component({
  selector: 'app-stat-tile',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './stat-tile.component.html',
  styleUrl: './stat-tile.component.css',
  host: { '[attr.data-tone]': 'tone()' },
})
export class StatTileComponent {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly hint = input('');
  readonly icon = input<TileIcon | null>(null);
  /** Cor do ícone e do número: azul (marca), verde, âmbar, vermelho ou neutro. */
  readonly tone = input<TileTone>('b');
  readonly paths = PATHS;
}
