import { Component, computed, input, output } from '@angular/core';
import { CrudRow } from '@shared/crud/models/crud.models';
import { groupClassesConfig } from '../../configs/class-groups.configs';
import { CrudTableComponent } from '@shared/crud/components/crud-table/crud-table.component';

@Component({
  selector: 'app-class-group-classes',
  standalone: true,
  imports: [CrudTableComponent],
  templateUrl: './class-group-classes.component.html',
})
export class ClassGroupClassesComponent {
  readonly row = input.required<CrudRow>();
  readonly changed = output<void>();
  readonly config = computed(() => groupClassesConfig(String(this.row()['id'])));
}
