import { Component, input } from '@angular/core';
import { tag } from '../../../../shared/ui/tw';

interface ApprenticeClassItem {
  id?: number | string;
  name?: string;
  period?: string;
  shift?: string;
  startDate?: string;
  startedAt?: string;
  status?: string;
  statusName?: string;
  activated?: number | string | boolean | null;
}

@Component({
  selector: 'app-apprentice-classes-aside',
  standalone: true,
  templateUrl: './apprentice-classes-aside.component.html',
  styleUrl: './apprentice-classes-aside.component.css',
})
export class ApprenticeClassesAsideComponent {
  readonly apprenticeName = input('');
  readonly classes = input<ApprenticeClassItem[]>([]);
  readonly tag = tag;

  classStatus(item: ApprenticeClassItem): string {
    return item.statusName || item.status || (item.activated === 0 || item.activated === '0' || item.activated === false ? 'Inativa' : 'Ativa');
  }

  classIsActive(item: ApprenticeClassItem): boolean {
    return item.activated !== 0 && item.activated !== '0' && item.activated !== false;
  }
}
