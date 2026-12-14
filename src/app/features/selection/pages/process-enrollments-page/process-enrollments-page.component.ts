import { Component, computed, DestroyRef, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { LayoutStore } from '@layout/states/layout.store';
import { ui } from '@shared/ui/tw';
import { ProcessSubscribersComponent } from '../../components/process-subscribers/process-subscribers.component';
import { ProcessPageStore } from '../../states/process-page.store';

/** Gerenciar candidatos de um processo seletivo: por gênero e, em cada etapa, aguardando e selecionados. O menu fica recolhido enquanto a tela está aberta. */
@Component({
  selector: 'app-process-enrollments-page',
  standalone: true,
  imports: [ProcessSubscribersComponent],
  providers: [ProcessPageStore],
  templateUrl: './process-enrollments-page.component.html',
})
export class ProcessEnrollmentsPageComponent {
  readonly ui = ui;
  private readonly store = inject(ProcessPageStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });

  readonly id = computed(() => this.params().get('id') ?? '');
  readonly record = this.store.record;
  readonly error = this.store.error;

  constructor() {
    inject(DestroyRef).onDestroy(inject(LayoutStore).holdMini());
    effect(() => {
      const id = this.id();
      untracked(() => { this.store.clear(); void this.store.load(id); });
    });
  }
}
