import { Component, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent, SelectBox } from '@algures/components';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { Option, StageValue } from '../../models/games.models';

@Component({
  selector: 'app-stage-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, FloatingTextareaComponent],
  templateUrl: './stage-form.component.html',
})
export class StageFormComponent implements OnInit {
  readonly initial = input<StageValue | null>(null);
  readonly quizzes = input.required<Signal<Option[]>>();
  readonly canvases = input.required<Signal<Option[]>>();
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<StageValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  readonly styles = [{ id: 'quiz', text: 'Quiz' }, { id: 'canvas', text: 'Canvas' }, { id: 'game', text: 'Jogo' }];
  value: StageValue = { name: '', order: null, style: 'quiz', quizId: null, canvasId: null, description: '', history: '', help: '', published: false, activated: true };

  ngOnInit(): void {
    const initial = this.initial();
    if (initial) this.value = { ...initial };
  }
}
