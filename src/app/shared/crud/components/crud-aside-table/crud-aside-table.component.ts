import { Component, input } from '@angular/core';
import { QueryValue } from '@shared/grid/utils/v2-table';
import { CrudTableComponent } from '../crud-table/crud-table.component';
import { CrudConfig } from '../../models/crud.models';

/** Um cadastro inteiro dentro do painel lateral (ex.: as ocorrências ou as faltas de uma turma). */
@Component({
  selector: 'app-crud-aside-table',
  standalone: true,
  imports: [CrudTableComponent],
  templateUrl: './crud-aside-table.component.html',
})
export class CrudAsideTableComponent {
  readonly config = input.required<CrudConfig>();
  readonly pathParams = input<Record<string, string | number>>({});
  readonly extraParams = input<Record<string, QueryValue>>({});
}
