import { Component, inject, input, model, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SelectBox } from '@algures/components';
import { ApiResource, Params } from '@shared/services/api-resource';

export interface SelectOption { id: string | number; text: string }

/**
 * Select com as opções vindas da API: carrega tudo (`all=1`) ou, com `lookup`, busca enquanto a pessoa digita
 * (listas grandes: aprendizes, turmas, questões).
 */
@Component({
  selector: 'app-api-select',
  standalone: true,
  imports: [FormsModule, SelectBox],
  templateUrl: './api-select.component.html',
})
export class ApiSelectComponent implements OnInit, OnDestroy {
  readonly label = input.required<string>();
  readonly name = input.required<string>();
  readonly resource = input.required<string>();
  readonly params = input<Params>({});
  readonly textOf = input<(row: Record<string, unknown>) => string>(row => String(row['name'] ?? ''));
  readonly lookup = input(false);
  readonly required = input(false);
  readonly value = model<string | number | null>(null);

  readonly options = signal<SelectOption[]>([]);
  private readonly api = inject(ApiResource);
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    if (!this.lookup()) void this.load({ all: 1 });
    else if (this.value() !== null && this.value() !== '') void this.seed();
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  search(term: string): void {
    if (!this.lookup() || term.trim().length < 2) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load({ q: term.trim(), per_page: 20 }), 300);
  }

  private option(row: Record<string, unknown>): SelectOption {
    return { id: row['id'] as string | number, text: this.textOf()(row) };
  }

  private async load(extra: Params): Promise<void> {
    try {
      const rows = await this.api.get<Record<string, unknown>[]>(this.resource(), { ...this.params(), ...extra });
      this.options.set(rows.map(row => this.option(row)));
    } catch {
      this.options.set([]);
    }
  }

  /** Mostra o item já escolhido de uma lista de busca. */
  private async seed(): Promise<void> {
    try {
      this.options.set([this.option(await this.api.get<Record<string, unknown>>(`${this.resource()}/${this.value()}`))]);
    } catch { /* o campo fica sem o nome */ }
  }
}
