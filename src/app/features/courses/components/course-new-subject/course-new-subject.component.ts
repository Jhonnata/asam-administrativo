import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, RichTextComponent } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { DraftClassification } from '../../models/course-new-subject.models';
import { NewSubjectStore } from '../../states/new-subject.store';

const FIELD = 'w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip';
const blank = (): DraftClassification => ({ name: '', abbreviation: '', performance: '', description: '' });

/**
 * "Cadastrar Atividade Socioeducativa" do legado: cria a atividade já ligada ao curso, com as
 * classificações (nome, código, performance mínima e descrição) que ela terá nele.
 *
 * É aberto pelo motor de cadastros (crud), por isso tem a própria store.
 */
@Component({
  selector: 'app-course-new-subject',
  standalone: true,
  imports: [FormsModule, InputComponent, RichTextComponent],
  providers: [NewSubjectStore],
  templateUrl: './course-new-subject.component.html',
})
export class CourseNewSubjectComponent {
  readonly ui = ui;
  readonly FIELD = FIELD;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly store = inject(NewSubjectStore);

  name = '';
  description = '';
  readonly classifications = signal<DraftClassification[]>([]);
  /** Aviso da validação da tela; a recusa da API vem da store. */
  private readonly problemText = signal('');
  readonly saving = computed(() => this.store.form().saving);
  readonly error = computed(() => this.problemText() || this.store.form().error || '');

  upper(value: string): string { return String(value ?? '').toLocaleUpperCase('pt-BR'); }
  add(): void { this.classifications.update(list => [...list, blank()]); }
  remove(index: number): void { this.classifications.update(list => list.filter((_, position) => position !== index)); }

  private problem(): string {
    if (!this.name.trim()) return 'Você deve informar o nome da Atividade Socioeducativa.';
    if (!new DOMParser().parseFromString(this.description, 'text/html').body.textContent?.trim()) return 'Você deve informar a descrição.';
    for (const item of this.classifications()) {
      if (!item.name.trim()) return 'Informe o nome de todas as classificações.';
      if (!item.abbreviation.trim()) return 'Informe o código de todas as classificações.';
      const performance = String(item.performance ?? '').trim().replace(',', '.');
      if (!/^\d{1,2}(\.\d{1,2})?$|^100(\.0{1,2})?$/.test(performance)) return 'Informe corretamente a porcentagem no formato 99.99.';
      if (!item.description.trim()) return 'Informe a descrição de todas as classificações.';
    }
    return '';
  }

  async save(): Promise<void> {
    const problem = this.problem();
    this.problemText.set(problem);
    if (problem) return;
    const ok = await this.store.create({
      name: this.name.trim(), description: this.description, course_id: String(this.row()['id']),
      classifications: this.classifications().map(item => ({
        name: item.name.trim(), abbreviation: item.abbreviation.trim(), description: item.description.trim(),
        performance: Number(String(item.performance).replace(',', '.')),
      })),
    });
    if (!ok) return;
    this.changed.emit();
    this.aside.close('custom');
  }
}
