import { ChangeDetectorRef, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';
import { PublicId } from '../../../../core/public-id';

type Row = Record<string, any>;

/** Primeiro e último nome, como o carômetro do legado. */
export function shortName(name: unknown): string {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : parts[0] ?? '';
}

const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/**
 * Carômetro (`carometroFormatter` do legado): um cartão por aprendiz com a foto, o primeiro e o último nome, o CPF e o
 * email, com busca e paginação (12, 20, 50 ou todos) e "download" (página pronta para imprimir ou salvar em PDF). Na aba
 * da turma traz os matriculados ativos; com `sheetId` (ação "Carômetro" de uma lista de presença) os aprendizes da lista.
 */
@Component({
  selector: 'app-class-carometro-tab',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './class-carometro-tab.component.html',
  styleUrl: './class-carometro-tab.component.css',
})
export class ClassCarometroTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  /** Carômetro de uma lista de presença em vez da turma. */
  readonly sheetId = input<PublicId | null>(null);
  readonly sheetName = input('');
  readonly sizes = [12, 20, 50, 0];
  readonly term = signal('');
  readonly size = signal(12);
  readonly page = signal(1);
  readonly filtered = computed(() => {
    const term = this.term().trim().toLowerCase();
    return term ? this.people().filter(person => `${person['apprentice']['name']} ${person['apprentice']['cpf'] ?? ''} ${person['apprentice']['email'] ?? ''}`.toLowerCase().includes(term)) : this.people();
  });
  readonly pages = computed(() => (this.size() ? Math.max(1, Math.ceil(this.filtered().length / this.size())) : 1));
  readonly visible = computed(() => (this.size() ? this.filtered().slice((Math.min(this.page(), this.pages()) - 1) * this.size(), Math.min(this.page(), this.pages()) * this.size()) : this.filtered()));
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);
  readonly people = signal<Row[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      const sheet = this.sheetId();
      untracked(() => void this.load(id, sheet));
    });
  }

  short(name: unknown): string { return shortName(name); }
  initials(name: unknown): string { return shortName(name).split(' ').map(part => part[0] ?? '').join('').toUpperCase(); }

  heading(): string { return [this.record()?.['name'], this.sheetName()].filter(Boolean).join(' · '); }

  print(): void {
    const cards = this.people().map(person => {
      const apprentice = person['apprentice'];
      const photo = apprentice['photo_url'] ? `<img src="${escape(apprentice['photo_url'])}" alt="">` : `<div class="ph">${escape(this.initials(apprentice['name']))}</div>`;
      return `<div class="card">${photo}<strong>${escape(shortName(apprentice['name']))}</strong><span>${escape(apprentice['cpf'] ?? '***.***.***-**')}</span><span>${escape(apprentice['email'] ?? '')}</span></div>`;
    }).join('');
    const page = window.open('', '_blank');
    if (!page) return;
    page.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Carômetro · ${escape(this.heading())}</title><style>
      body{font-family:Arial,sans-serif;margin:24px;color:#333}h1{font-size:18px;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:4px;break-inside:avoid}
      img,.ph{width:110px;height:110px;border-radius:6px;object-fit:cover;margin:0 auto}.ph{background:#e8eef6;display:grid;place-items:center;font-size:26px;color:#25476a}
      strong{font-size:13px;text-transform:capitalize}span{font-size:11px;color:#666;overflow-wrap:anywhere}</style></head>
      <body><h1>Carômetro · ${escape(this.heading())}</h1><div class="grid">${cards}</div><script>window.onload=()=>window.print()</script></body></html>`);
    page.document.close();
  }

  search(value: string): void { this.term.set(value); this.page.set(1); }
  resize(value: number): void { this.size.set(Number(value)); this.page.set(1); }

  async load(id = this.id(), sheet = this.sheetId()): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const rows = sheet ? await this.api.get<Row[]>(`attendance-sheets/${sheet}/subscribers`) : await this.api.get<Row[]>(`classes/${id}/subscribers`, { all: 1 });
      this.people.set(sheet ? rows : rows.filter(row => !row['concluded']));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }
}
