import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AccessAction } from '../../access.models';

/** Cria uma ação nova (ex.: imprimir), que depois pode ser ligada aos módulos. */
@Component({
  selector: 'app-action-form',
  standalone: true,
  imports: [FormsModule, InputComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="action-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input label="Chave (ex.: print)" mode="floating-label" name="key" [(ngModel)]="key" maxlength="32" />
          <div class="mt-1 text-[11px] text-ink-3">Minúsculas, números e sublinhado; começa com letra.</div>
          @if (errors()['key']) {<div [class]="ui.fieldError">{{ errors()['key'] }}</div>}
        </div>
        <div>
          <alg-input label="Nome" mode="floating-label" name="name" [(ngModel)]="name" maxlength="100" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <alg-input label="Descrição" mode="floating-label" name="description" [(ngModel)]="description" maxlength="255" />
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !key.trim() || !name.trim()">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class ActionFormComponent {
  readonly ui = ui;
  readonly saved = output<AccessAction>();
  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  key = '';
  name = '';
  description = '';
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  async save(): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      this.saved.emit(await this.api.create<AccessAction>('actions', { key: this.key.trim(), name: this.name.trim(), description: this.description.trim() || null }));
      this.close();
    } catch (error: unknown) {
      this.errors.set(fieldErrors(error));
      this.error.set(apiErrorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }

  close(): void { this.aside.close('custom'); }
}
