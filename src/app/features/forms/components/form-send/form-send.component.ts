import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, PillSelectComponent } from '@algures/components';
import { apiErrorMessage } from '@core/models/api-error';
import { AutocompleteComponent, AutocompleteOption } from '@shared/components/autocomplete/autocomplete.component';
import { ApiResource } from '@shared/services/api-resource';
import { ui } from '@shared/ui/tw';

type Mode = 'all' | 'class' | 'apprentices';

/** Envia o formulário publicado: a todos os aprendizes ativos, a uma turma ou a quem for escolhido. */
@Component({
  selector: 'app-form-send',
  standalone: true,
  imports: [FormsModule, PillSelectComponent, AutocompleteComponent],
  templateUrl: './form-send.component.html',
})
export class FormSendComponent {
  readonly row = input.required<{ id: string | number; name: string }>();
  readonly changed = output<void>();

  readonly ui = ui;
  readonly modes = [{ id: 'all', text: 'Todos' }, { id: 'class', text: 'Uma turma' }, { id: 'apprentices', text: 'Escolher' }];
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);
  private readonly picker = viewChild<AutocompleteComponent>('picker');

  readonly mode = signal<Mode>('class');
  readonly room = signal<AutocompleteOption | null>(null);
  readonly people = signal<AutocompleteOption[]>([]);
  readonly sending = signal(false);
  readonly error = signal('');
  readonly result = signal('');

  readonly valid = computed(() => this.mode() === 'all' || (this.mode() === 'class' ? this.room() !== null : this.people().length > 0));

  readonly searchClasses = (term: string) => this.search('classes', term, row => row['identifier']);
  readonly searchApprentices = (term: string) => this.search('apprentices', term, row => row['ra'] || row['cpf']);

  pick(option: AutocompleteOption | null): void {
    if (!option) return;
    this.people.update(list => list.some(item => item.id === option.id) ? list : [...list, option]);
    const picker = this.picker();
    picker?.typing('');
    picker?.open.set(false);
  }

  drop(id: string | number): void {
    this.people.update(list => list.filter(item => item.id !== id));
  }

  async send(): Promise<void> {
    if (!this.valid() || this.sending()) return;
    this.sending.set(true);
    this.error.set('');
    this.result.set('');
    try {
      const mode = this.mode();
      const done = await this.api.create<{ created: number; skipped: number }>(`forms/${this.row().id}/assignments`, {
        mode,
        ...(mode === 'class' ? { class_id: this.room()!.id } : {}),
        ...(mode === 'apprentices' ? { apprentices: this.people().map(person => person.id) } : {}),
      });
      this.result.set(`Enviado para ${done.created} aprendiz(es). ${done.skipped} já tinham este formulário.`);
      this.changed.emit();
    } catch (error) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.sending.set(false);
    }
  }

  close(): void {
    this.aside.close('custom');
  }

  private async search(resource: string, term: string, sub: (row: Record<string, any>) => string | undefined): Promise<AutocompleteOption[]> {
    const rows = await this.api.get<Record<string, any>[]>(resource, { q: term, per_page: 10 });
    return rows.map(row => ({ id: row['id'], text: row['name'], sub: sub(row) || undefined }));
  }
}
