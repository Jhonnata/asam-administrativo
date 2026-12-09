import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { LookupConfig, LookupRecord } from '../../lookup.models';

/** Formulário de um cadastro auxiliar, aberto no painel lateral. */
@Component({
  selector: 'app-lookup-form',
  standalone: true,
  imports: [FormsModule, InputComponent, ToggleSwitchComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="lookup-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input label="Nome" mode="floating-label" name="name" [(ngModel)]="name" maxlength="50" required data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        @if (config().profile) {
          <div>
            <alg-input label="Código (ex.: COO)" mode="floating-label" name="uuid" [(ngModel)]="uuid" maxlength="10" [disabled]="!!record()" [required]="!record()" data-testid="field-uuid" />
            <div [class]="ui.fieldHint">{{ record() ? 'O código não muda: o sistema antigo e os acessos leem por ele.' : 'Letras e números, gravado em maiúsculas. Não pode ser trocado depois.' }}</div>
            @if (errors()['uuid']) {<div [class]="ui.fieldError">{{ errors()['uuid'] }}</div>}
          </div>
          <div>
            <alg-input label="Descrição" mode="floating-label" name="description" [(ngModel)]="description" maxlength="100" data-testid="field-description" />
            @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
          </div>
        }
        @if (config().modality) {
          <div>
            <alg-input label="Código (P, H, EAD)" mode="floating-label" name="uuid" [(ngModel)]="uuid" maxlength="10" data-testid="field-uuid" />
            @if (errors()['uuid']) {<div [class]="ui.fieldError">{{ errors()['uuid'] }}</div>}
          </div>
          <div>
            <alg-input label="Descrição" mode="floating-label" name="description" [(ngModel)]="description" maxlength="255" data-testid="field-description" />
            @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
          </div>
        }
        <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" />
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !name.trim() || (!!config().profile && !record() && !uuid.trim())" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class LookupFormComponent implements OnInit {
  readonly ui = ui;
  readonly config = input.required<LookupConfig>();
  readonly record = input<LookupRecord | null>(null);
  readonly saved = output<LookupRecord>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  name = '';
  uuid = '';
  description = '';
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.name = record.name;
    this.uuid = record.uuid ?? '';
    this.description = record.description ?? '';
    this.activated = record.activated;
  }

  async save(): Promise<void> {
    const config = this.config();
    const body: Record<string, unknown> = { name: this.name.trim(), activated: this.activated };
    if (config.profile) {
      if (!this.record()) body['uuid'] = this.uuid.trim().toUpperCase();
      body['description'] = this.description.trim() || null;
    }
    if (config.modality) {
      body['uuid'] = this.uuid.trim() || null;
      body['description'] = this.description.trim() || null;
    }
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const record = this.record();
      const result = record
        ? await this.api.update<LookupRecord>(config.resource, record.id, body)
        : await this.api.create<LookupRecord>(config.resource, body);
      this.saved.emit(result);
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
