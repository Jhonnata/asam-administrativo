import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AccessAction, AccessModule } from '../../access.models';

/** Cria ou altera um módulo. A chave não muda depois de criada; "view" é obrigatória. */
@Component({
  selector: 'app-module-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="module-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input label="Chave (ex.: frota, contratos-pj)" mode="floating-label" name="key" [(ngModel)]="key" [disabled]="!!record()" maxlength="64" data-testid="field-key" />
          <div class="mt-1 text-[11px] text-ink-3">Minúsculas, números e hífen; começa com letra. Não muda depois.</div>
          @if (errors()['key']) {<div [class]="ui.fieldError">{{ errors()['key'] }}</div>}
        </div>
        <div>
          <alg-input label="Nome" mode="floating-label" name="name" [(ngModel)]="name" maxlength="100" data-testid="field-name" />
          @if (errors()['name']) {<div [class]="ui.fieldError">{{ errors()['name'] }}</div>}
        </div>
        <div>
          <alg-input label="Descrição" mode="floating-label" name="description" [(ngModel)]="description" maxlength="255" />
          @if (errors()['description']) {<div [class]="ui.fieldError">{{ errors()['description'] }}</div>}
        </div>
        <div>
          <alg-input label="Ordem" mode="floating-label" type="number" name="sort" [(ngModel)]="sortOrder" />
          @if (errors()['sort_order']) {<div [class]="ui.fieldError">{{ errors()['sort_order'] }}</div>}
        </div>
        <div>
          <alg-select-box label="Ações do módulo" mode="floating-label" name="actions" [data]="actions()" field-value="key" field-text="name" [(ngModel)]="selectedActions" multiple dropdown-parent="body" data-testid="field-actions" />
          <div class="mt-1 text-[11px] text-ink-3">Remover uma ação que algum usuário ainda tem é recusado pela API.</div>
          @if (errors()['actions']) {<div [class]="ui.fieldError">{{ errors()['actions'] }}</div>}
        </div>
        @if (record()) {<alg-toggle-switch label="Ativo" name="active" [(ngModel)]="active" />}
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !name.trim() || !key.trim()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class ModuleFormComponent implements OnInit {
  readonly ui = ui;
  readonly record = input<AccessModule | null>(null);
  readonly actions = input.required<AccessAction[]>();
  readonly saved = output<AccessModule>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  key = '';
  name = '';
  description = '';
  sortOrder = 0;
  active = true;
  selectedActions: string[] = ['view'];
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    if (!record) return;
    this.key = record.key;
    this.name = record.name;
    this.description = record.description ?? '';
    this.sortOrder = record.sort_order;
    this.active = record.is_active;
    this.selectedActions = [...record.actions];
  }

  async save(): Promise<void> {
    const actions = Array.from(new Set(['view', ...this.selectedActions]));
    const body: Record<string, unknown> = { name: this.name.trim(), description: this.description.trim() || null, sort_order: Number(this.sortOrder) || 0, actions };
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const record = this.record();
      const result = record
        ? await this.api.update<AccessModule>('modules', record.key, { ...body, is_active: this.active })
        : await this.api.create<AccessModule>('modules', { ...body, key: this.key.trim() });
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
