import { Component, inject, input, output, signal } from '@angular/core';
import { AsideService } from '@algures/components';
import { apiErrorMessage } from '@core/models/api-error';
import { ApiResource } from '@shared/services/api-resource';
import { ui } from '@shared/ui/tw';

const ACCEPTED = /\.(pdf|jpe?g|png|webp|docx?|xlsx?)$/i;
const LIMIT = 20 * 1024 * 1024;

/** Envia arquivos para os documentos do registro aberto (`resource` = `partners/{id}/documents`). */
@Component({
  selector: 'app-document-upload',
  standalone: true,
  templateUrl: './document-upload.component.html',
})
export class DocumentUploadComponent {
  readonly resource = input.required<string>();
  readonly changed = output<void>();
  readonly ui = ui;
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  async send(event: Event): Promise<void> {
    const field = event.target as HTMLInputElement;
    const files = [...(field.files ?? [])];
    field.value = '';
    if (!files.length || this.busy()) return;
    if (files.some(file => file.size > LIMIT || !ACCEPTED.test(file.name))) {
      this.error.set('Selecione PDF, imagem, Word ou Excel com até 20 MB.');
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    try {
      for (const file of files) await this.api.upload(this.resource(), 'file', file);
      this.changed.emit();
      this.aside.close('custom');
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
