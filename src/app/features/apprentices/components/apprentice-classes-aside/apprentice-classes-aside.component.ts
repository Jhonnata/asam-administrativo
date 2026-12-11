import { Component, input } from '@angular/core';
import { tag } from '../../../../shared/ui/tw';
import { ApprenticeClassItem } from '../../models/apprentice-classes-aside.models';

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
