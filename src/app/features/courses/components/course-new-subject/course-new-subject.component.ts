import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent } from '@algures/components';
import { apiErrorMessage } from '../../../../core/api-error';
import { RichTextComponent } from '../../../../shared/components/rich-text/rich-text.component';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';

interface DraftClassification { name: string; abbreviation: string; performance: string; description: string }

const FIELD = 'w-full rounded-[7px] border border-line bg-card px-3 py-2 text-[12px] outline-none focus:border-unip';
const blank = (): DraftClassification => ({ name: '', abbreviation: '', performance: '', description: '' });

/**
 * "Cadastrar Atividade Socioeducativa" do legado: cria a atividade já ligada ao curso, com as
 * classificações (nome, código, performance mínima e descrição) que ela terá nele.
 */
@Component({
  selector: 'app-course-new-subject',
  standalone: true,
  imports: [FormsModule, InputComponent, RichTextComponent],
  template: `
    <form class="flex min-h-full flex-col" (ngSubmit)="save()" novalidate data-testid="new-subject-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert" data-testid="new-subject-error">{{ error() }}</div>}
        <alg-input mode="floating-label" label="Nome *" name="name" maxlength="100" placeholder="Informe o nome da Atividade Socioeducativa" [(ngModel)]="name" data-testid="new-subject-name" />
        <span class="-mb-2 block text-[10px] font-semibold uppercase tracking-[.045em] text-ink-3">Descrição *</span>
        <app-rich-text label="Descrição" [value]="description" (valueChange)="description = $event" data-testid="new-subject-description" />
        <div class="flex items-center justify-between">
          <h3 class="m-0 text-[12.5px] font-bold">Classificações</h3>
          <button type="button" [class]="ui.btnOutline + ' min-h-8 px-3 text-[11px]'" (click)="add()" data-testid="new-subject-add-classification">Adicionar classificação</button>
        </div>
        @for (item of classifications(); track $index; let index = $index) {
          <fieldset class="grid gap-2 rounded-[10px] border border-line p-3" [attr.data-testid]="'new-classification-' + index">
            <alg-input mode="floating-label" label="Nome *" [name]="'cname' + index" maxlength="50" placeholder="Nome da Classificação" [ngModel]="item.name" (ngModelChange)="item.name = upper($event)" />
            <div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2">
              <alg-input mode="floating-label" label="Código *" [name]="'cabbr' + index" maxlength="10" placeholder="Ex.: PL" [ngModel]="item.abbreviation" (ngModelChange)="item.abbreviation = upper($event)" />
              <alg-input mode="floating-label" label="Performance (%) *" [name]="'cperf' + index" placeholder="Ex.: 80.5" [(ngModel)]="item.performance" />
              <button type="button" class="inline-grid size-9 place-items-center rounded-[7px] border border-line bg-card text-bad cursor-pointer hover:border-bad" title="Remover classificação" (click)="remove(index)"><svg class="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14"/></svg></button>
            </div>
            <textarea [class]="FIELD + ' h-16'" [name]="'cdesc' + index" placeholder="Informe uma breve descrição." [(ngModel)]="item.description"></textarea>
          </fieldset>
        }
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="aside.close('custom')">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving()" data-testid="new-subject-save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class CourseNewSubjectComponent {
  readonly ui = ui;
  readonly FIELD = FIELD;
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly aside = inject(AsideService);
  private readonly api = inject(ApiResource);

  name = '';
  description = '';
  readonly classifications = signal<DraftClassification[]>([]);
  readonly saving = signal(false);
  readonly error = signal('');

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
    this.error.set(problem);
    if (problem) return;
    this.saving.set(true);
    try {
      await this.api.create('subjects', {
        name: this.name.trim(), description: this.description, course_id: Number(this.row()['id']),
        classifications: this.classifications().map(item => ({
          name: item.name.trim(), abbreviation: item.abbreviation.trim(), description: item.description.trim(),
          performance: Number(String(item.performance).replace(',', '.')),
        })),
      });
      this.changed.emit();
      this.aside.close('custom');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'Não foi possível cadastrar a atividade.'));
    } finally {
      this.saving.set(false);
    }
  }
}
