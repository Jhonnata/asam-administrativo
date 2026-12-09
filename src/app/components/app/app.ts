import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '../../shared/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.html',
  host: { class: 'block min-h-screen' },
})
export class App {
  /** Aplica o tema salvo já na abertura, antes de qualquer tela. */
  protected readonly theme = inject(ThemeService);
}
