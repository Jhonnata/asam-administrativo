import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { CrudTableComponent } from '../../components/crud-table/crud-table.component';
import { CrudConfig } from '../../crud.models';

/** Tela de cadastro de uma rota: lê o `CrudConfig` do `data` e mostra a tabela. */
@Component({
  selector: 'app-crud-page',
  standalone: true,
  imports: [CrudTableComponent],
  template: `<app-crud-table [config]="config()" [pathParams]="params()" />`,
})
export class CrudPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly data = toSignal(this.route.data, { requireSync: true });
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });

  readonly config = computed(() => this.data()['crud'] as CrudConfig);
  readonly params = computed(() => Object.fromEntries(this.paramMap().keys.map(key => [key, this.paramMap().get(key) ?? ''])));
}
