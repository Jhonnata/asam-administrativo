import { ChangeDetectorRef, Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/crud.models';

type Row = Record<string, any>;

/** Texto da turma nas buscas do legado: "nome - (dia)" e o curso embaixo. */
export const classOptionText = (row: Row) => `${row['name']}${row['day_of_week'] ? ` - (${row['day_of_week']})` : ''}${row['course_name'] ? ` · ${row['course_name']}` : ''}`;

/**
 * "Duplicar Turma(s)" do legado: escolhe uma ou mais turmas (busca a partir de 3 letras) e cria cópias com as
 * mesmas atividades socioeducativas e temas.
 */
@Component({
  selector: 'app-class-clone',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" novalidate data-testid="class-clone">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="class-clone-error">{{ error() }}</div>}
        <div>
          <alg-select-box mode="floating-label" label="Selecionar Turmas *" placeholder="Procurar na base de dados" dropdown-parent="body" [multiple]="true" [filter]="true"
                          [data]="options()" field-value="id" field-text="text" name="classes" [(ngModel)]="classIds" (ngModelChange)="problem.set(null)"
                          (searchTermChange)="search($event)" data-testid="class-clone-classes" />
          @if (problem()) {<div [class]="ui.fieldError">{{ problem() }}</div>}
          <p class="mt-2 text-[11px] text-ink-3">Obs.: Esta opção duplica a(s) turma(s), com as mesmas "Atividade Socioeducativa", "Temas"...</p>
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="class-clone-save">{{ saving() ? 'Duplicando…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class ClassCloneComponent {
  readonly ui = ui;
  readonly changed = output<void>();
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly changes = inject(ChangeDetectorRef);

  classIds: number[] = [];
  readonly options = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly problem = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  search(term: string): void {
    clearTimeout(this.timer);
    if (term.trim().length < 3) return;
    this.timer = setTimeout(async () => {
      try {
        const rows = await this.api.get<Row[]>('classes', { q: term.trim(), per_page: 30 });
        const chosen = this.options().filter(option => this.classIds.includes(option.id as number));
        const found = rows.filter(row => !this.classIds.includes(row['id'])).map(row => ({ id: row['id'], text: classOptionText(row) }));
        this.options.set([...chosen, ...found]);
        this.changes.markForCheck();
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      }
    }, 300);
  }

  async save(): Promise<void> {
    if (!this.classIds.length) {
      this.problem.set('Você deve informar ao menos uma turma.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create('classes/clone', { class_ids: this.classIds });
      this.changed.emit();
      this.close();
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
