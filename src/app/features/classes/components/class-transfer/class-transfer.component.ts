import { ChangeDetectorRef, Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudOption } from '../../../crud/crud.models';
import { classOptionText } from '../class-clone/class-clone.component';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;

const STATUS: CrudOption[] = [{ id: 'inProgress', text: 'Em Andamento' }, { id: 'concluded', text: 'Concluído' }, { id: 'incomplete', text: 'Incompleto' }];

/**
 * "Transferir Aprendiz(es)" do overview (`overview.transferApprentices`): escolhe aprendizes em andamento desta turma,
 * a turma de destino e o status, e os matricula lá.
 */
@Component({
  selector: 'app-class-transfer',
  standalone: true,
  imports: [FormsModule, SelectBox],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" novalidate data-testid="class-transfer">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-select-box mode="floating-label" label="Selecionar Aprendiz(es) *" placeholder="Selecione..." dropdown-parent="body" [multiple]="true" [filter]="true"
                          [data]="apprentices()" field-value="id" field-text="text" name="apprentices" [(ngModel)]="apprenticeIds" data-testid="class-transfer-apprentices" />
        </div>
        <div>
          <alg-select-box mode="floating-label" label="Turma *" placeholder="Procurar na base de dados" dropdown-parent="body" [filter]="true"
                          [data]="classes()" field-value="id" field-text="text" name="class" [(ngModel)]="target" (searchTermChange)="search($event)" data-testid="class-transfer-class" />
        </div>
        <div>
          <alg-select-box mode="floating-label" label="Status *" placeholder="Selecione..." dropdown-parent="body" [data]="status" field-value="id" field-text="text"
                          name="status" [(ngModel)]="state" data-testid="class-transfer-status" />
        </div>
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="class-transfer-save">{{ saving() ? 'Transferindo…' : 'Continuar' }}</button>
      </div>
    </form>
  `,
})
export class ClassTransferComponent implements OnInit {
  readonly ui = ui;
  readonly status = STATUS;
  readonly classId = input.required<PublicId>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);

  apprenticeIds: number[] = [];
  target: number | null = null;
  state = 'inProgress';
  readonly apprentices = signal<CrudOption[]>([]);
  readonly classes = signal<CrudOption[]>([]);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  async ngOnInit(): Promise<void> {
    try {
      const rows = await this.api.get<Row[]>(`classes/${this.classId()}/subscribers`, { all: 1, status: 'inProgress' });
      this.apprentices.set(rows.map(row => ({ id: row['apprentice']['id'], text: `${row['apprentice']['name']}${row['apprentice']['cpf'] ? ' · ' + row['apprentice']['cpf'] : ''}` })));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    }
    this.changes.markForCheck();
  }

  search(term: string): void {
    clearTimeout(this.timer);
    if (term.trim().length < 3) return;
    this.timer = setTimeout(async () => {
      try {
        const rows = await this.api.get<Row[]>('classes', { q: term.trim(), per_page: 30 });
        const chosen = this.classes().filter(option => option.id === this.target);
        this.classes.set([...chosen, ...rows.filter(row => row['id'] !== this.target && row['id'] !== this.classId()).map(row => ({ id: row['id'], text: classOptionText(row) }))]);
        this.changes.markForCheck();
      } catch (error: unknown) {
        this.error.set(apiErrorMessage(error));
      }
    }, 300);
  }

  async save(): Promise<void> {
    if (!this.apprenticeIds.length || !this.target) {
      this.error.set('Informe os aprendizes e a turma de destino.');
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    try {
      await this.api.create(`classes/${this.target}/subscribers`, { apprentice_ids: this.apprenticeIds, status: this.state });
      this.changed.emit();
      this.aside.close('custom');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
      this.changes.markForCheck();
    }
  }
}
