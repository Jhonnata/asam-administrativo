import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { INTERVIEW_TAGS } from '../../configs/interview.configs';

/**
 * Cores das etiquetas, usadas no formulário (escolhe uma, com o nome ao lado) e nos filtros da agenda (marca várias).
 * Quem usa decide o que fazer com o clique (`pick`).
 */
@Component({
  selector: 'app-interview-tags',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './interview-tags.component.html',
  styleUrl: './interview-tags.component.css',
})
export class InterviewTagsComponent {
  /** A etiqueta escolhida ou, com `multiple`, a lista das marcadas. */
  readonly selected = input<string | readonly string[] | null>(null);
  readonly multiple = input(false);
  readonly pick = output<string>();

  readonly tags = INTERVIEW_TAGS;
  readonly title = computed(() => this.multiple() ? 'Etiquetas' : 'Etiqueta');
  private readonly chosen = computed(() => ([] as string[]).concat(this.selected() ?? []));
  readonly name = computed(() => this.tags.find(tag => tag.id === this.selected())?.text ?? '');

  isSelected(id: string): boolean {
    return this.chosen().includes(id);
  }
}
