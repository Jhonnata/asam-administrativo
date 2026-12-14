import { Component, input, OnInit, output, Signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputComponent } from '@algures/components';
import { FloatingTextareaComponent } from '@shared/components/floating-textarea/floating-textarea.component';
import { ui } from '@shared/ui/tw';
import { RouteValue } from '../../models/games.models';

@Component({
  selector: 'app-route-form',
  standalone: true,
  imports: [FormsModule, InputComponent, FloatingTextareaComponent],
  templateUrl: './route-form.component.html',
})
export class RouteFormComponent implements OnInit {
  readonly initial = input<RouteValue | null>(null);
  readonly saving = input.required<Signal<boolean>>();
  readonly error = input.required<Signal<string | null>>();
  readonly submitted = output<RouteValue>();
  readonly cancelled = output<void>();

  readonly ui = ui;
  value: RouteValue = { name: '', description: '', timeout: '', published: false, activated: true };

  ngOnInit(): void {
    const initial = this.initial();
    if (initial) this.value = { ...initial };
  }
}
