import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, RichTextComponent } from '@algures/components';
import { ui } from '@shared/ui/tw';

/** Observação que acompanha o retorno negativo dado pelo menu do cartão. Quem grava é a tela. */
@Component({
  selector: 'app-interview-return',
  standalone: true,
  imports: [FormsModule, RichTextComponent],
  templateUrl: './interview-return.component.html',
})
export class InterviewReturnComponent implements OnInit {
  readonly person = input('');
  /** A observação que a entrevista já tem, para completar em vez de apagar. */
  readonly current = input('');
  readonly confirmed = output<string>();

  readonly ui = ui;
  readonly note = signal('');
  private readonly aside = inject(AsideService);

  ngOnInit(): void {
    this.note.set(this.current());
  }

  save(): void {
    this.confirmed.emit(this.note().trim());
    this.close();
  }

  close(): void {
    this.aside.close('custom');
  }
}
