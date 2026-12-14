import { Component, input, output } from '@angular/core';
import { FormState } from '@shared/models/form-state.models';
import { ui } from '@shared/ui/tw';

/** Moldura de um formulário do painel lateral: erro, corpo em duas colunas e rodapé. Os campos vêm de quem usa. */
@Component({
  selector: 'app-aside-form',
  standalone: true,
  host: { class: 'contents' },
  templateUrl: './aside-form.component.html',
})
export class AsideFormComponent {
  readonly state = input.required<FormState>();
  readonly valid = input(true);
  readonly testid = input('crud-form');

  readonly submitted = output<void>();
  readonly cancelled = output<void>();

  readonly ui = ui;

  submit(event: Event): void {
    event.preventDefault();
    if (this.valid() && !this.state().saving) this.submitted.emit();
  }
}
