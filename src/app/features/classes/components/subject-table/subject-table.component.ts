import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { shortDate } from '../../../../core/format';
import { tag } from '../../../../shared/ui/tw';
import { CardClassroom, examScore, percent, score, SHEET_LABEL, SheetStatus, situation } from '../../models/class-card.models';

/** Boletim em tabelas: resumo por atividade, todas as avaliações e todos os encontros (a ordem do boletim do legado). */
@Component({
  selector: 'app-subject-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './subject-table.component.html',
  styleUrl: './subject-table.component.css',
})
export class SubjectTableComponent {
  readonly rooms = input.required<CardClassroom[]>();
  readonly tag = tag;
  readonly percent = percent;
  readonly score = score;
  readonly examScore = examScore;
  readonly situation = situation;
  readonly date = (value: string | null) => shortDate(value);
  readonly sheetLabel = (status: SheetStatus) => SHEET_LABEL[status];
  readonly sheetTone = (status: SheetStatus) => (status === 'present' ? 'g' : status === 'absent' ? 'r' : 'n');
  readonly exams = computed(() => this.rooms().flatMap(room => room.exams.map(exam => ({ subject: room.subject_name, exam }))));
  readonly sheets = computed(() => this.rooms().flatMap(room => room.sheets.map(sheet => ({ subject: room.subject_name, sheet }))));
}
