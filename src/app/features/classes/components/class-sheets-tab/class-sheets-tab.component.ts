import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { AsideService, EAsideCustomSize } from '@algures/components';
import { ui } from '../../../../shared/ui/tw';
import { AuthStore } from '../../../auth/states/auth.store';
import { CrudTableComponent } from '../../../crud/components/crud-table/crud-table.component';
import { CrudConfig, CrudRow } from '../../../crud/crud.models';
import { OVERVIEW_SHEETS, sheetName } from '../../overview/class-overview.configs';
import { AttendanceSheetFormComponent } from '../attendance-sheet-form/attendance-sheet-form.component';
import { SheetAttendanceComponent } from '../sheet-attendance/sheet-attendance.component';
import { ClassCarometroTabComponent } from '../class-carometro-tab/class-carometro-tab.component';

const today = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; };

/**
 * Aba "Listas de Presença" do overview (`tb-attendance`): por padrão só as de hoje em diante ("Mostrar Todas" traz
 * as passadas), com a data editável na linha, a presença no painel lateral, editar e remover.
 */
@Component({
  selector: 'app-class-sheets-tab',
  standalone: true,
  imports: [CrudTableComponent],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
      <div [class]="ui.segTabs" role="group" aria-label="Filtro">
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="!showAll()" (click)="showAll.set(false)">A partir de hoje</button>
        <button type="button" [class]="ui.segTab" [attr.aria-pressed]="showAll()" (click)="showAll.set(true)" data-testid="sheets-all">Mostrar Todas</button>
      </div>
      @if (canUpdate()) {<button type="button" [class]="ui.btnOutline" (click)="form(null)" data-testid="sheets-new">Gerar Lista de Presença</button>}
    </div>
    <app-crud-table [config]="config" [pathParams]="{ id: id() }" [extraParams]="params()" />
  `,
})
export class ClassSheetsTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly table = viewChild(CrudTableComponent);
  private readonly aside = inject(AsideService);
  private readonly auth = inject(AuthStore);

  readonly showAll = signal(false);
  readonly params = computed<Record<string, QueryValue>>(() => (this.showAll() ? {} as Record<string, QueryValue> : { from: today() }));
  readonly canUpdate = computed(() => this.auth.can()('classes', 'update'));

  readonly config: CrudConfig = {
    ...OVERVIEW_SHEETS,
    rowActions: [
      { label: 'Ver Lista', icon: 'eye', run: row => this.attendance(row) },
      { label: 'Carômetro', icon: 'badge', run: row => this.carometro(row) },
      { label: 'Editar', icon: 'edit', action: 'update', run: row => this.form(row) },
    ],
  };

  attendance(row: CrudRow): false {
    this.aside.open(SheetAttendanceComponent, {
      inputs: {
        sheetId: String(row['id']), classId: this.id(), name: sheetName(row), day: row['date'] ?? null, className: String(this.record()?.['name'] ?? ''),
        ambiance: !!this.record()?.['ambiance'], onlyWithContract: !!this.record()?.['only_with_contract'],
      },
      outputs: { changed: () => this.table()?.reload() },
      title: `Lista de Presença`, target: 'custom', size: EAsideCustomSize.w80, id: `sheet-${row['id']}`,
    });
    return false;
  }

  /** Carômetro dos aprendizes desta lista (`overview.asideCarometro`). */
  carometro(row: CrudRow): false {
    this.aside.open(ClassCarometroTabComponent, {
      inputs: { id: this.id(), record: this.record(), sheetId: String(row['id']), sheetName: sheetName(row) },
      title: `Carômetro · ${sheetName(row)}`, target: 'custom', size: EAsideCustomSize.w60, id: `sheet-carometro-${row['id']}`,
    });
    return false;
  }

  form(row: CrudRow | null): false {
    this.aside.open(AttendanceSheetFormComponent, {
      inputs: { classId: this.id(), record: row },
      outputs: { changed: () => this.table()?.reload() },
      title: row ? 'Editar lista de presença' : 'Gerar lista de presença', target: 'custom', size: EAsideCustomSize.w40, id: `sheet-form-${row?.['id'] ?? 'new'}`,
    });
    return false;
  }
}
