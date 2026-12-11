import { Component, inject, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ui } from '../../../../shared/ui/tw';
import { ApprenticeImportStore } from '../../states/apprentice-import.store';

/** Painel de importação da planilha de aprendizes; tem a própria store porque é independente da lista. */
@Component({
  selector: 'app-apprentice-import',
  standalone: true,
  imports: [FormsModule],
  providers: [ApprenticeImportStore],
  templateUrl: './apprentice-import.component.html',
  styleUrl: './apprentice-import.component.css',
})
export class ApprenticeImportComponent {
  readonly closed = output<void>();
  readonly imported = output<void>();
  readonly ui = ui;
  private readonly store = inject(ApprenticeImportStore);
  readonly file = this.store.file;
  readonly importing = this.store.importing;
  readonly message = this.store.message;

  selectFile(event: Event): void {
    this.store.select((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  async upload(): Promise<void> {
    if (await this.store.upload()) this.imported.emit();
  }
}
