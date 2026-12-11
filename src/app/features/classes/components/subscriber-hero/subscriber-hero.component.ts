import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SelectBox } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { initials } from '../../../../core/format';
import { tag } from '../../../../shared/ui/tw';
import { CardKind, ClassCard } from '../../models/class-card.models';
import { PublicId } from '../../../../core/public-id';
import { Neighbour } from '../../models/subscriber-hero.models';

const ENROLLMENT: Record<string, { label: string; tone: string }> = {
  concluded: { label: 'Concluído', tone: 'g' }, inProgress: { label: 'Em andamento', tone: 'b' }, incomplete: { label: 'Incompleto', tone: 'r' },
};

/**
 * Cabeçalho das páginas de boletim e de desempenho: voltar à turma, quem é o aprendiz, a situação dele na turma,
 * a troca para outro aprendiz da turma (anterior, próximo ou lista) e, projetadas, as ações da página.
 */
@Component({
  selector: 'app-subscriber-hero',
  standalone: true,
  imports: [FormsModule, RouterLink, SelectBox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subscriber-hero.component.html',
  styleUrl: './subscriber-hero.component.css',
})
export class SubscriberHeroComponent {
  readonly card = input.required<ClassCard>();
  readonly kind = input.required<CardKind>();
  readonly subscribers = input<Neighbour[]>([]);
  readonly previous = input<Neighbour | null>(null);
  readonly next = input<Neighbour | null>(null);
  readonly pick = output<PublicId>();

  readonly tag = tag;
  readonly initials = initials;
  readonly date = (value: string | null) => shortDate(value);
  readonly title = computed(() => (this.kind() === 'boletim' ? 'Boletim' : 'Desempenho'));
  readonly enrollment = computed(() => ENROLLMENT[this.card().enrollment.status ?? ''] ?? null);
  readonly options = computed(() => this.subscribers().map(item => ({ id: item.id, text: item.name })));
}
