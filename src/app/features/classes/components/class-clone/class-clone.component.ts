import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, SelectBox } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { PublicId } from '../../../../core/public-id';
import { ClassCloneStore } from '../../states/class-clone.store';

/**
 * "Duplicar Turma(s)" do legado: escolhe uma ou mais turmas (busca a partir de 3 letras) e cria cópias com as
 * mesmas atividades socioeducativas e temas.
 *
 * É aberto num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-clone',
  standalone: true,
  imports: [FormsModule, SelectBox],
  providers: [ClassCloneStore],
  templateUrl: './class-clone.component.html',
})
export class ClassCloneComponent {
  readonly ui = ui;
  readonly changed = output<void>();
  private readonly store = inject(ClassCloneStore);
  private readonly aside = inject(AsideService);

  classIds: PublicId[] = [];
  readonly options = this.store.options;
  readonly saving = this.store.saving;
  readonly error = this.store.error;
  readonly problem = signal<string | null>(null);

  search(term: string): void { this.store.search(term, this.classIds); }

  async save(): Promise<void> {
    if (!this.classIds.length) {
      this.problem.set('Você deve informar ao menos uma turma.');
      return;
    }
    if (!await this.store.clone(this.classIds)) return;
    this.changed.emit();
    this.close();
  }

  close(): void { this.aside.close('custom'); }
}
