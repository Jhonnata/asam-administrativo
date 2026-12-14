import { Component, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { AbsenceRow } from '../../models/absences.models';

/** Observação da falta (no legado, editada num balão sobre a célula; aqui no painel lateral). */
@Component({
  selector: 'app-note-form',
  standalone: true,
  imports: [FormsModule, FloatingTextareaComponent],
  templateUrl: './note-form.component.html',
})
export class NoteFormComponent implements OnInit {
  readonly row = input.required<AbsenceRow>();
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<string>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  note = '';

  ngOnInit(): void {
    this.note = this.row().note ?? '';
  }
}
