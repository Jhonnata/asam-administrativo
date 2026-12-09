import { Component } from '@angular/core';
import { GridTableComponent, IGridColumn, IGridRow, NGridColumn } from '../../../../shared/components/grid-table';
import { remoteTable } from '../../../../core/remote-table';
import { COMMENT_COLUMN, gridComments, gridPreferencesUrl } from '../../../../core/grid-comments';
import { formatDate } from '../../../apprentices/models/apprentice.models';
import { tag, ui } from '../../../../shared/ui/tw';

/** Processos de triagem no padrão de tabela do dashprocess: nome com o público embaixo e período/situação em tags. */
@Component({
  selector: 'app-selection-processes-page',
  standalone: true,
  imports: [GridTableComponent, NGridColumn],
  template: `
    <section [class]="ui.card">
      <div [class]="ui.cardHead">
        <div>
          <div [class]="ui.cardTitle">Processos de triagem em andamento</div>
          <div [class]="ui.cardSub">Processos disponíveis para acompanhamento</div>
        </div>
      </div>
      <div [class]="ui.cardBodyGrid + ' ' + ui.gridMedia">
        <grid-table
          table-key="admin-selection-processes-v1"
          [preferences-endpoint]="gridPreferencesUrl('admin-selection-processes-v1')"
          #coursesGrid
          data-demo="pricing"
          theme="brand"
          header-style="default"
          [row-accent]="true"
          density="compact"
          comments-append-to="body"
          [row-details]="comments"
          [remote]="remote"
          [columns]="columns"
          [per-page]="15"
          [show-per-page]="true"
          [per-page-options]="[15, 30, 60]"

          copyright="Copyright © 2026 ASAM"
          [emit-row-clicked]="false"
          no-data-text="Nenhum processo de triagem encontrado.">
          <nifty-grid-column column="process">
            <ng-template let-row>
              <div [class]="ui.cellStack + ' px-2'">
                <strong [title]="row.name">{{ row.name }}</strong>
                <small>@if (row.birthYear) {
                  Nascidos em {{ row.birthYear }}
                } @else {
                  Sem restrição de ano de nascimento
                }</small>
              </div>
            </ng-template>
          </nifty-grid-column>
          <nifty-grid-column column="period">
            <ng-template let-row>
              <div [class]="ui.cellStack + ' px-2'"><span>{{ formatDate(row.startedAt) }}
                – {{ formatDate(row.endedAt) }}</span><small>{{ remaining(row) }}</small></div>
            </ng-template>
          </nifty-grid-column>
          <nifty-grid-column column="situation">
            <ng-template let-row>
              @let s = situation(row);
              <span [class]="ui.cellPad"><span [class]="tag(s.tone)">{{ s.label }}</span></span>
            </ng-template>
          </nifty-grid-column>
        </grid-table>
      </div>
    </section>
  `,
})
export class SelectionProcessesPageComponent {
  readonly gridPreferencesUrl = gridPreferencesUrl;
  readonly ui = ui;
  readonly tag = tag;
  readonly remote = remoteTable('selection-processes', { status: 'inProgress' }, { name: 'name', startedAt: 'started_at' });
  readonly comments = gridComments('admin-selection-processes');
  readonly columns: IGridColumn[] = [
    COMMENT_COLUMN,
    { columnDef: 'process', field: 'name', text: 'Processo de triagem', type: 'text', sort: true, sticky: true, minWidth: 320 },
    { columnDef: 'period', field: 'startedAt', text: 'Período', type: 'text', sort: true, width: '210px', maxWidth: 240 },
    { columnDef: 'situation', field: 'endedAt', text: 'Situação', type: 'text', width: '140px', maxWidth: 160, align: 'center' },
  ];
  readonly formatDate = formatDate;

  private days(row: IGridRow): { start: number; end: number } {
    const day = (value: unknown) => value ? Math.floor((new Date(String(value).slice(0, 10) + 'T00:00:00').getTime() - new Date().setHours(0, 0, 0, 0)) / 86_400_000) : NaN;
    return { start: day(row['startedAt']), end: day(row['endedAt']) };
  }

  situation(row: IGridRow): { label: string; tone: string } {
    const { start, end } = this.days(row);
    if (start > 0) return { label: 'Agendado', tone: 'b' };
    if (end < 0) return { label: 'Encerrado', tone: 'n' };
    if (end <= 7) return { label: 'Encerrando', tone: 'a' };
    return { label: 'Em andamento', tone: 'g' };
  }

  remaining(row: IGridRow): string {
    const { start, end } = this.days(row);
    if (Number.isNaN(end)) return '';
    if (start > 0) return `começa em ${start} dia${start === 1 ? '' : 's'}`;
    if (end < 0) return 'encerrado';
    return end === 0 ? 'encerra hoje' : `${end} dia${end === 1 ? '' : 's'} restante${end === 1 ? '' : 's'}`;
  }
}
