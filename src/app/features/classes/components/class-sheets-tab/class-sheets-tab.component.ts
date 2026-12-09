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
      <label class="inline-flex items-center gap-2 text-[12.5px] text-ink">
        <input type="checkbox" class="size-4 accent-unip" [checked]="showAll()" (change)="showAll.set($any($event.target).checked)" data-testid="sheets-all" /> Mostrar Todas
      </label>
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
      { label: 'Presença', icon: 'eye', run: row => this.attendance(row) },
      { label: 'Editar', icon: 'edit', action: 'update', run: row => this.form(row) },
    ],
  };

  attendance(row: CrudRow): false {
    this.aside.open(SheetAttendanceComponent, {
      inputs: { sheetId: Number(row['id']), classId: Number(this.id()) },
      outputs: { changed: () => this.table()?.reload() },
      title: `Presença · ${sheetName(row)}`, target: 'custom', size: EAsideCustomSize.w60, id: `sheet-${row['id']}`,
    });
    return false;
  }

  form(row: CrudRow | null): false {
    this.aside.open(AttendanceSheetFormComponent, {
      inputs: { classId: Number(this.id()), record: row },
      outputs: { changed: () => this.table()?.reload() },
      title: row ? 'Editar lista de presença' : 'Gerar lista de presença', target: 'custom', size: EAsideCustomSize.w40, id: `sheet-form-${row?.['id'] ?? 'new'}`,
    });
    return false;
  }
}
