import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudRow } from '../../../crud/crud.models';

interface Activity { subject_id: number; name: string; max_grade: number }
interface Item { subject_id: number; name: string; grade: number | null }
interface Person { apprentice_id: number; name: string; ra: string | null; activities: Item[]; psychosocial_observation: string | null; average: number; average_percent: number | null }

const FIELD = 'h-8 w-20 rounded-md border border-line bg-surface px-2 text-center text-[12.5px] text-ink outline-none focus:border-unip';

/** Ficha da Iniciação: nota de cada atividade por aprendiz da turma, com a observação psicossocial. */
@Component({
  selector: 'app-initiation-panel',
  standalone: true,
  imports: [FormsModule],
  template: `
    @if (notice()) {<div [class]="ui.notice" role="status">{{ notice() }}</div>}
    @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
    <div class="overflow-x-auto p-3.5" data-testid="initiation-panel">
      <table class="w-full border-collapse text-[12.5px]">
        <thead>
          <tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3">
            <th class="px-2 py-2">Aprendiz</th>
            @for (activity of activities(); track activity.subject_id) {<th class="px-2 py-2 text-center">{{ activity.name }} <span class="normal-case">(até {{ activity.max_grade }})</span></th>}
            <th class="px-2 py-2 text-center">Total (de {{ maxTotal() }})</th>
            <th class="px-2 py-2">Observação psicossocial</th>
            <th class="w-24 px-2 py-2"></th>
          </tr>
        </thead>
        <tbody>
          @for (person of people(); track person.apprentice_id) {
            <tr class="border-t border-line">
              <td class="px-2 py-2 font-medium text-ink">{{ person.name }}</td>
              @for (item of person.activities; track item.subject_id) {
                <td class="px-2 py-2 text-center"><input type="number" min="0" step="0.5" [class]="field" [disabled]="!canEdit()" [ngModel]="item.grade" (ngModelChange)="item.grade = $event === '' ? null : $event" [attr.data-testid]="'grade-' + person.apprentice_id + '-' + item.subject_id" /></td>
              }
              <td class="px-2 py-2 text-center font-semibold">{{ person.average }}</td>
              <td class="px-2 py-2"><input type="text" class="h-8 w-full min-w-48 rounded-md border border-line bg-surface px-2 text-[12.5px] text-ink outline-none focus:border-unip" [disabled]="!canEdit()" [ngModel]="person.psychosocial_observation" (ngModelChange)="person.psychosocial_observation = $event" /></td>
              <td class="px-2 py-2 text-right">@if (canEdit()) {<button type="button" [class]="ui.btnOutline" (click)="save(person)" [attr.data-testid]="'save-' + person.apprentice_id">Salvar</button>}</td>
            </tr>
          } @empty {<tr><td [attr.colspan]="activities().length + 4" class="px-2 py-6 text-center text-ink-3">Nenhum aprendiz nesta turma.</td></tr>}
        </tbody>
      </table>
    </div>
  `,
})
export class InitiationPanelComponent {
  readonly ui = ui;
  readonly field = FIELD;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);

  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);

  readonly activities = signal<Activity[]>([]);
  readonly people = signal<Person[]>([]);
  readonly maxTotal = signal(0);
  readonly notice = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly canEdit = computed(() => this.auth.can()('classes', 'update'));

  constructor() {
    effect(() => {
      this.id();
      untracked(() => void this.load());
    });
  }

  async save(person: Person): Promise<void> {
    this.error.set(null);
    this.notice.set(null);
    try {
      await this.api.update(`classes/${this.id()}/initiation`, person.apprentice_id, {
        activities: person.activities.map(item => ({ subject_id: item.subject_id, grade: item.grade === null || (item.grade as unknown) === '' ? null : Number(item.grade) })),
        psychosocial_observation: person.psychosocial_observation || null,
      });
      this.notice.set(`Notas de ${person.name} salvas.`);
      await this.load();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }

  private async load(): Promise<void> {
    try {
      const panel = await this.api.get<{ activities: Activity[]; max_total: number; apprentices: Person[] }>(`classes/${this.id()}/initiation`);
      this.activities.set(panel.activities);
      this.maxTotal.set(panel.max_total);
      this.people.set(panel.apprentices);
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
  }
}
