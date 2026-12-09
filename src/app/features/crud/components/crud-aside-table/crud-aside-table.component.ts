import { Component, input } from '@angular/core';
import { QueryValue } from '../../../../core/v2-table';
import { CrudTableComponent } from '../crud-table/crud-table.component';
import { CrudConfig } from '../../crud.models';

/** Um cadastro inteiro dentro do painel lateral (ex.: as ocorrências ou as faltas de uma turma). */
@Component({
  selector: 'app-crud-aside-table',
  standalone: true,
  imports: [CrudTableComponent],
  template: `<div class="p-2"><app-crud-table [config]="config()" [pathParams]="pathParams()" [extraParams]="extraParams()" /></div>`,
})
export class CrudAsideTableComponent {
  readonly config = input.required<CrudConfig>();
  readonly pathParams = input<Record<string, string | number>>({});
  readonly extraParams = input<Record<string, QueryValue>>({});
}
