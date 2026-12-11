import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AsideService } from '@algures/components';
import { inject } from '@angular/core';
import { initials, titleCase } from '../../../../core/format';
import { ui } from '../../../../shared/ui/tw';
import { Row } from '../../models/class-classrooms-aside.models';

/** Atividades socioeducativas da turma com o educador de cada uma (a lista da lateral do overview do legado). */
@Component({
  selector: 'app-class-classrooms-aside',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './class-classrooms-aside.component.html',
  styleUrl: './class-classrooms-aside.component.css',
})
export class ClassClassroomsAsideComponent {
  readonly ui = ui;
  readonly initials = initials;
  readonly titleCase = titleCase;
  readonly rooms = input<Row[]>([]);
  readonly aside = inject(AsideService);
}
