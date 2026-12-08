import { HttpClient } from '@angular/common/http';
import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../../core/api-url';
import { apiErrorMessage } from '../../../../core/api-error';
import { ui } from '../../../../shared/ui/tw';

@Component({
  selector: 'app-apprentice-import',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './apprentice-import.component.html',
  styleUrl: './apprentice-import.component.css',
})
export class ApprenticeImportComponent {
  readonly closed = output<void>();
  readonly imported = output<void>();
  readonly ui = ui;
  private readonly http = inject(HttpClient);
  readonly file = signal<File | null>(null);
  readonly importing = signal(false);
  readonly message = signal('');

  selectFile(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
    this.message.set('');
  }

  async upload(): Promise<void> {
    const file = this.file();
    if (!file || this.importing()) return;
    this.importing.set(true);
    this.message.set('');
    const body = new FormData();
    body.append('file', file);
    
    try {
      const result = (await firstValueFrom(this.http.post<{ data: { inserted: number; updated: number; unchanged: number; rejected: unknown[] } }>(apiUrl('apprentices/import'), body))).data;
      this.message.set(`Importação concluída. Inseridos: ${result.inserted} · Atualizados: ${result.updated} · Sem mudança: ${result.unchanged} · Rejeitados: ${result.rejected.length}.`);
      this.file.set(null);
      this.imported.emit();
    } catch (error) {
      this.message.set(apiErrorMessage(error, 'Não foi possível importar a planilha. Verifique o formato e tente novamente.'));
    } finally {
      this.importing.set(false);
    }
  }
}
