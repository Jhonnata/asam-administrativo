import { Component, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { ui } from '@shared/ui/tw';

/** Nota do trabalho e liberação para o aprendiz voltar a editar. */
@Component({ selector: 'app-work-grade', standalone: true, imports: [FormsModule, InputComponent], templateUrl: './work-grade.component.html' })
export class WorkGradeComponent implements OnInit {
  readonly score = input(0);
  readonly editable = input(false);
  readonly points = input(0);
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<{ score: number; editable: boolean }>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  value = { score: 0, editable: false };

  ngOnInit(): void {
    this.value = { score: this.score(), editable: this.editable() };
  }
}
