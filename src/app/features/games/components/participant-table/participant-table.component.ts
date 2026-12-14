import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { tag, ui } from '@shared/ui/tw';
import { Participant } from '../../models/games.models';

/** Quem fez o quiz, com os pontos e o que falta corrigir. */
@Component({ selector: 'app-participant-table', standalone: true, imports: [DatePipe], templateUrl: './participant-table.component.html' })
export class ParticipantTableComponent {
  readonly participants = input.required<Participant[]>();
  readonly review = output<Participant>();
  readonly ui = ui;
  readonly tag = tag;
}
