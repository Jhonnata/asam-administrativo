import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/models/crud.models';
import { Person } from '../../models/initiation-panel.models';
import { InitiationStore } from '../../states/initiation.store';

const FIELD = 'h-8 w-20 rounded-md border border-line bg-surface px-2 text-center text-[12.5px] text-ink outline-none focus:border-unip';

/**
 * Ficha da Iniciação: nota de cada atividade por aprendiz da turma, com a observação psicossocial.
 *
 * É uma aba montada pela tela da turma, por isso tem a própria store.
 */
@Component({
  selector: 'app-initiation-panel',
  standalone: true,
  imports: [FormsModule],
  providers: [InitiationStore],
  templateUrl: './initiation-panel.component.html',
})
export class InitiationPanelComponent {
  readonly ui = ui;
  readonly field = FIELD;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);

  private readonly store = inject(InitiationStore);
  private readonly auth = inject(AuthStore);

  readonly activities = this.store.activities;
  readonly people = this.store.people;
  readonly maxTotal = this.store.maxTotal;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly canEdit = computed(() => this.auth.can()('classes', 'update'));

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.init(id));
    });
  }

  save(person: Person): void { void this.store.save(person); }
}
