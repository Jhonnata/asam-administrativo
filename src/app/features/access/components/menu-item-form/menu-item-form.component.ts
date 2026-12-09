import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AsideService, InputComponent, SelectBox, ToggleSwitchComponent } from '@algures/components';
import { apiErrorMessage, fieldErrors } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { AccessModule, NavigationItem } from '../../access.models';

/** Opção de grupo: o caminho inteiro (Administrador › Configurações) para não confundir nomes repetidos. */
export interface GroupOption { id: number; label: string }

/** Raiz do menu no seletor de grupo; a API recebe null. */
const ROOT = 0;

/**
 * Cria ou altera um item do menu (tabela `nav`). Sem link é um grupo; com link, o módulo
 * escolhido decide quem vê o item (quem tem "ver" nele).
 */
@Component({
  selector: 'app-menu-item-form',
  standalone: true,
  imports: [FormsModule, InputComponent, SelectBox, ToggleSwitchComponent],
  template: `
    <form [class]="ui.aside" (ngSubmit)="save()" data-testid="menu-item-form">
      <div [class]="ui.asideBody">
        @if (error()) {<div [class]="ui.formError" role="alert">{{ error() }}</div>}
        <div>
          <alg-input label="Título" mode="floating-label" name="title" [(ngModel)]="title" maxlength="50" required data-testid="field-title" />
          @if (errors()['title']) {<div [class]="ui.fieldError">{{ errors()['title'] }}</div>}
        </div>
        <div>
          <alg-select-box label="Dentro de" mode="floating-label" name="parent" [data]="parents()" field-value="id" field-text="label" [(ngModel)]="parentId" [filter]="true" dropdown-parent="body" data-testid="field-parent" />
          @if (errors()['parent_id']) {<div [class]="ui.fieldError">{{ errors()['parent_id'] }}</div>}
        </div>
        <div>
          <alg-input label="Link (rota do sistema antigo)" mode="floating-label" name="link" [(ngModel)]="link" maxlength="100" data-testid="field-link" />
          <div [class]="ui.fieldHint">Vazio = grupo. O link liga o item à tela nova (ex.: users, config/department).</div>
          @if (errors()['link']) {<div [class]="ui.fieldError">{{ errors()['link'] }}</div>}
        </div>
        @if (link.trim()) {
          <div>
            <alg-select-box label="Módulo que libera o item" mode="floating-label" name="module" [data]="moduleOptions()" field-value="key" field-text="label" [(ngModel)]="module" [filter]="true" dropdown-parent="body" data-testid="field-module" />
            <div [class]="ui.fieldHint">Quem tem "ver" neste módulo vê o item. Sem módulo, o link não aparece para ninguém.</div>
            @if (errors()['module']) {<div [class]="ui.fieldError">{{ errors()['module'] }}</div>}
          </div>
        }
        <div class="grid grid-cols-2 gap-3">
          <div>
            <alg-input label="Ícone (ex.: pli-gear)" mode="floating-label" name="icon" [(ngModel)]="icon" maxlength="50" data-testid="field-icon" />
            @if (errors()['icon']) {<div [class]="ui.fieldError">{{ errors()['icon'] }}</div>}
            @if (icon.trim()) {<div class="mt-1.5 flex items-center gap-2 text-[11.5px] text-ink-3">Prévia: <i [class]="icon.trim() + ' text-[18px] text-ink'" aria-hidden="true" data-testid="icon-preview"></i></div>}
          </div>
          <div>
            <alg-input label="Ordem" mode="floating-label" type="number" name="order" [(ngModel)]="order" data-testid="field-order" />
            @if (errors()['order']) {<div [class]="ui.fieldError">{{ errors()['order'] }}</div>}
          </div>
        </div>
        <div>
          <alg-input label="Tag" mode="floating-label" name="tags" [(ngModel)]="tags" maxlength="20" />
          @if (errors()['tags']) {<div [class]="ui.fieldError">{{ errors()['tags'] }}</div>}
        </div>
        <alg-toggle-switch label="Ativo" name="activated" [(ngModel)]="activated" />
      </div>
      <div [class]="ui.asideFooter">
        <button type="button" [class]="ui.btnOutline" (click)="close()">Cancelar</button>
        <button type="submit" [class]="ui.btnPrimary" [disabled]="saving() || !title.trim()" data-testid="save">{{ saving() ? 'Salvando…' : 'Salvar' }}</button>
      </div>
    </form>
  `,
})
export class MenuItemFormComponent implements OnInit {
  readonly ui = ui;
  readonly record = input<NavigationItem | null>(null);
  /** Grupo já escolhido ao criar pelo botão "+" de um grupo. */
  readonly parent = input<number | null>(null);
  /** Grupos onde o item pode ficar (sem ele mesmo e sem os que estão dentro dele). */
  readonly groups = input<GroupOption[]>([]);
  readonly modules = input<AccessModule[]>([]);
  readonly saved = output<NavigationItem>();

  private readonly api = inject(ApiResource);
  private readonly aside = inject(AsideService);

  readonly parents = computed<GroupOption[]>(() => [{ id: ROOT, label: 'Raiz (categoria do menu)' }, ...this.groups()]);
  readonly moduleOptions = computed(() => this.modules().map(module => ({ key: module.key, label: `${module.name} (${module.key})${module.is_active ? '' : ' · inativo'}` })));

  title = '';
  parentId: number = ROOT;
  link = '';
  module: string | null = null;
  icon = '';
  tags = '';
  order: number | null = null;
  activated = true;
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly errors = signal<Record<string, string>>({});

  ngOnInit(): void {
    const record = this.record();
    this.parentId = this.parent() ?? ROOT;
    if (!record) return;
    this.title = record.title;
    this.parentId = record.parent_id ?? ROOT;
    this.link = record.link ?? '';
    this.module = record.module_key;
    this.icon = record.icon ?? '';
    this.tags = record.tags ?? '';
    this.order = record.order;
    this.activated = record.activated;
  }

  async save(): Promise<void> {
    const link = this.link.trim();
    const order = this.order === null || `${this.order}` === '' ? null : Number(this.order);
    const body = {
      title: this.title.trim(),
      parent_id: this.parentId && this.parentId !== ROOT ? this.parentId : null,
      link: link || null,
      module: link ? this.module || null : null,
      icon: this.icon.trim() || null,
      tags: this.tags.trim() || null,
      order,
      activated: this.activated,
    };
    this.saving.set(true);
    this.error.set(null);
    this.errors.set({});
    try {
      const record = this.record();
      const result = record
        ? await this.api.update<NavigationItem>('navigation-items', record.id, body)
        : await this.api.create<NavigationItem>('navigation-items', body);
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
