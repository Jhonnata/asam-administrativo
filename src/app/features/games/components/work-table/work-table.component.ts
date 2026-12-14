import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { tag, ui } from '@shared/ui/tw';
import { Work } from '../../models/games.models';

@Component({ selector: 'app-work-table', standalone: true, imports: [DatePipe], templateUrl: './work-table.component.html' })
export class WorkTableComponent {
  readonly works = input.required<Work[]>();
  readonly canGrade = input(false);
  readonly grade = output<Work>();
  readonly ui = ui;
  readonly tag = tag;
}
