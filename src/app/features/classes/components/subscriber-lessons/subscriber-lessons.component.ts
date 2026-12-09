import { ChangeDetectorRef, Component, computed, inject, input, output, signal } from '@angular/core';
import { AsideService } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { PublicId } from '../../../../core/public-id';

export interface SubscriberLesson { id: number; name: string; activated: boolean; concluded: boolean }

/**
 * "Temas" do aprendiz na turma (`overview.showLessons`): cada tema com a chave que o liga ou desliga para ele
 * (os desligados não contam na frequência) e se todas as listas dele já foram marcadas.
 */
@Component({
  selector: 'app-subscriber-lessons',
  standalone: true,
  template: `
    <div [class]="ui.asideBody" data-testid="subscriber-lessons">
      @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
      <table class="w-full border-collapse text-[12.5px]">
        <thead><tr class="text-left text-[10.5px] uppercase tracking-[.04em] text-ink-3"><th class="py-2 pr-2">Tema</th><th class="w-28 py-2 text-center">Concluído</th><th class="w-24 py-2 text-center">Ativo</th></tr></thead>
        <tbody>
          @for (lesson of items(); track lesson.id) {
            <tr class="border-t border-line">
              <td class="py-2 pr-2 text-ink">{{ lesson.name }}</td>
              <td class="py-2 text-center">@if (lesson.concluded) {<span class="text-teal">Sim</span>} @else {<span class="text-ink-3">Não</span>}</td>
              <td class="py-2 text-center">
                <input type="checkbox" class="size-4 accent-unip" [checked]="lesson.activated" [disabled]="!canEdit() || saving() === lesson.id"
                       (change)="toggle(lesson, $any($event.target).checked)" [attr.data-testid]="'lesson-' + lesson.id" [attr.aria-label]="'Ativar ' + lesson.name" />
              </td>
            </tr>
          } @empty {<tr><td colspan="3" class="py-6 text-center text-ink-3">Nenhum tema vinculado a este aprendiz.</td></tr>}
        </tbody>
      </table>
    </div>
    <div [class]="ui.asideFooter"><button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Voltar</button></div>
  `,
})
export class SubscriberLessonsComponent {
  readonly ui = ui;
  readonly classId = input.required<PublicId>();
  readonly apprenticeId = input.required<number>();
  readonly lessons = input<SubscriberLesson[]>([]);
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly auth = inject(AuthStore);
  private readonly changes = inject(ChangeDetectorRef);

  readonly overrides = signal<Record<number, boolean>>({});
  readonly items = computed(() => this.lessons().map(lesson => ({ ...lesson, activated: this.overrides()[lesson.id] ?? lesson.activated })));
  readonly saving = signal<number | null>(null);
  readonly error = signal<string | null>(null);
  readonly canEdit = computed(() => this.auth.can()('classes', 'update'));

  async toggle(lesson: SubscriberLesson, activated: boolean): Promise<void> {
    this.saving.set(lesson.id);
    this.error.set(null);
    try {
      await this.api.put(`classes/${this.classId()}/subscribers/${this.apprenticeId()}/lessons/${lesson.id}`, { activated });
      this.overrides.update(current => ({ ...current, [lesson.id]: activated }));
      this.changed.emit();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(null);
      this.changes.markForCheck();
    }
  }
}
