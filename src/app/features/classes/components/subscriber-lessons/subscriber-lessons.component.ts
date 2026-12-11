import { Component, computed, inject, input, output } from '@angular/core';
import { AsideService } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { PublicId } from '../../../../core/public-id';
import { SubscriberLesson } from '../../models/subscriber-lessons.models';
import { SubscriberLessonsStore } from '../../states/subscriber-lessons.store';

/**
 * "Temas" do aprendiz na turma (`overview.showLessons`): cada tema com a chave que o liga ou desliga para ele
 * (os desligados não contam na frequência) e se todas as listas dele já foram marcadas.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-subscriber-lessons',
  standalone: true,
  providers: [SubscriberLessonsStore],
  templateUrl: './subscriber-lessons.component.html',
})
export class SubscriberLessonsComponent {
  readonly ui = ui;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<PublicId>();
  readonly lessons = input<SubscriberLesson[]>([]);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(SubscriberLessonsStore);
  private readonly auth = inject(AuthStore);

  readonly items = computed(() => this.lessons().map(lesson => ({ ...lesson, activated: this.store.overrides()[lesson.id] ?? lesson.activated })));
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly canEdit = computed(() => this.auth.can()('classes', 'update'));

  async toggle(lesson: SubscriberLesson, activated: boolean): Promise<void> {
    if (await this.store.toggle(this.classId(), this.apprenticeId(), lesson.id, activated)) this.changed.emit();
  }
}
