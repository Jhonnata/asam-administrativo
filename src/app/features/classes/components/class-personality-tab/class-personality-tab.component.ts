import { ChangeDetectorRef, Component, computed, effect, inject, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { shortDate } from '../../../../core/format';
import { ConfirmService } from '../../../../shared/services/confirm.service';
import { tag, ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/models/crud.models';
import { ATTEMPT_STATUS } from '../../configs/personality-attempts.configs';
import { Row } from '../../models/class-personality-tab.models';
import { ClassPersonalityStore } from '../../states/class-personality.store';

/**
 * Aba "Interesses" do overview (`overview.personality`): aplicar um teste de personalidade a todos os aprendizes
 * ativos da turma, as aplicações (teste, data, respondidos) e, por aplicação, os aprendizes com o status, o
 * resultado, reaplicar e zerar.
 *
 * É uma aba montada pela tela da turma, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-personality-tab',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [ClassPersonalityStore],
  templateUrl: './class-personality-tab.component.html',
})
export class ClassPersonalityTabComponent {
  readonly ui = ui;
  readonly tag = tag;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly store = inject(ClassPersonalityStore);
  private readonly auth = inject(AuthStore);
  private readonly confirm = inject(ConfirmService);
  private readonly changes = inject(ChangeDetectorRef);

  testId: number | null = null;
  readonly tests = this.store.tests;
  readonly applications = this.store.applications;
  readonly selected = this.store.selected;
  readonly attempts = this.store.attempts;
  readonly results = this.store.results;
  readonly loading = this.store.loading;
  readonly busy = this.store.busy;
  readonly notice = this.store.notice;
  readonly error = this.store.error;
  readonly open = this.store.open;
  readonly close = this.store.close;
  readonly canApply = computed(() => this.auth.can()('personality-tests', 'create'));
  readonly canReset = computed(() => this.auth.can()('personality-tests', 'update'));

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.init(id, this.canApply()));
    });
  }

  date(value: unknown): string { return shortDate(value); }
  status(attempt: Row): { label: string; tone: string } { return ATTEMPT_STATUS[attempt['status']] ?? { label: attempt['status'] ?? '—', tone: 'n' }; }

  async apply(): Promise<void> {
    if (!await this.confirm.ask({ title: 'Aplicar teste', message: 'Aplicar este teste de personalidade a todos os aprendizes ativos da turma?', confirmLabel: 'Aplicar' })) return;
    if (await this.store.apply(this.testId)) this.testId = null;
    this.changes.markForCheck();
  }

  result(attempt: Row): void { void this.store.loadResult(attempt['id']); }

  async action(attempt: Row, kind: 'reapply' | 'reset'): Promise<void> {
    const label = kind === 'reapply' ? 'Reaplicar' : 'Zerar';
    if (!await this.confirm.ask({ title: `${label} teste`, message: `${label} o teste de ${attempt['apprentice']?.name}?`, confirmLabel: label, danger: kind === 'reset' })) return;
    await this.store.act(attempt['id'], kind);
  }
}
