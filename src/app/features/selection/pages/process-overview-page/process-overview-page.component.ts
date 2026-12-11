import { Component, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { ui } from '../../../../shared/ui/tw';
import { ProcessOverviewComponent } from '../../components/process-overview/process-overview.component';
import { ProcessPageStore } from '../../states/process-page.store';

/** Visão geral de um processo seletivo. Só acompanha e conduz as etapas: os inscritos têm página própria. */
@Component({
  selector: 'app-process-overview-page',
  standalone: true,
  imports: [ProcessOverviewComponent],
  providers: [ProcessPageStore],
  templateUrl: './process-overview-page.component.html',
})
export class ProcessOverviewPageComponent {
  readonly ui = ui;
  private readonly store = inject(ProcessPageStore);
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });

  readonly id = computed(() => this.params().get('id') ?? '');
  readonly record = this.store.record;
  readonly error = this.store.error;
  readonly reload = (): Promise<void> => this.store.load(this.id());

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => { this.store.clear(); void this.store.load(id); });
    });
  }
}
