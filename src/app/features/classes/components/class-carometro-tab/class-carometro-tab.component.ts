import { ChangeDetectorRef, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { apiErrorMessage } from '../../../../core/api-error';
import { ApiResource } from '../../../../shared/services/api-resource';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/crud.models';

type Row = Record<string, any>;

/** Primeiro e último nome, como o carômetro do legado. */
export function shortName(name: unknown): string {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]}` : parts[0] ?? '';
}

const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));

/**
 * Aba "Outros / Carômetro" do overview (`carometroFormatter`): um cartão por aprendiz ativo, com a foto, o primeiro e
 * o último nome, o CPF e o email. "Imprimir carômetro" abre a página pronta para imprimir ou salvar em PDF.
 */
@Component({
  selector: 'app-class-carometro-tab',
  standalone: true,
  template: `
    <div class="flex flex-col gap-3 p-3.5" data-testid="carometro-tab">
      @if (error()) {<div [class]="ui.warning" role="alert">{{ error() }}</div>}
      <div class="flex justify-end"><button type="button" [class]="ui.btnOutline" [disabled]="!people().length" (click)="print()" data-testid="carometro-print">Imprimir carômetro</button></div>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
        @for (person of people(); track person['apprentice']['id']) {
          <article class="flex flex-col items-center gap-1.5 rounded-[10px] border border-line bg-card p-3 text-center" data-testid="carometro-card">
            @if (person['apprentice']['photo_url']) {<img [src]="person['apprentice']['photo_url']" alt="" class="size-24 rounded-full object-cover" />}
            @else {<div class="grid size-24 place-items-center rounded-full bg-unip-light text-[26px] font-semibold text-unip">{{ initials(person['apprentice']['name']) }}</div>}
            <strong class="text-[13px] capitalize text-ink">{{ short(person['apprentice']['name']).toLowerCase() }}</strong>
            <span class="text-[11px] text-ink-3">{{ person['apprentice']['cpf'] ?? '***.***.***-**' }}</span>
            <span class="w-full truncate text-[11px] text-ink-3" [title]="person['apprentice']['email'] ?? ''">{{ person['apprentice']['email'] }}</span>
          </article>
        } @empty {<div class="col-span-full py-6 text-center text-[12px] text-ink-3">{{ loading() ? 'Carregando…' : 'Nenhum aprendiz ativo nesta turma.' }}</div>}
      </div>
    </div>
  `,
})
export class ClassCarometroTabComponent {
  readonly ui = ui;
  readonly id = input.required<string>();
  readonly record = input<CrudRow | null>(null);
  private readonly api = inject(ApiResource);
  private readonly changes = inject(ChangeDetectorRef);
  readonly people = signal<Row[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
  }

  short(name: unknown): string { return shortName(name); }
  initials(name: unknown): string { return shortName(name).split(' ').map(part => part[0] ?? '').join('').toUpperCase(); }

  print(): void {
    const cards = this.people().map(person => {
      const apprentice = person['apprentice'];
      const photo = apprentice['photo_url'] ? `<img src="${escape(apprentice['photo_url'])}" alt="">` : `<div class="ph">${escape(this.initials(apprentice['name']))}</div>`;
      return `<div class="card">${photo}<strong>${escape(shortName(apprentice['name']))}</strong><span>${escape(apprentice['cpf'] ?? '***.***.***-**')}</span><span>${escape(apprentice['email'] ?? '')}</span></div>`;
    }).join('');
    const page = window.open('', '_blank');
    if (!page) return;
    page.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Carômetro · ${escape(this.record()?.['name'] ?? '')}</title><style>
      body{font-family:Arial,sans-serif;margin:24px;color:#333}h1{font-size:18px;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:4px;break-inside:avoid}
      img,.ph{width:96px;height:96px;border-radius:50%;object-fit:cover;margin:0 auto}.ph{background:#e8eef6;display:grid;place-items:center;font-size:26px;color:#25476a}
      strong{font-size:13px;text-transform:capitalize}span{font-size:11px;color:#666;overflow-wrap:anywhere}</style></head>
      <body><h1>Carômetro · ${escape(this.record()?.['name'] ?? '')}</h1><div class="grid">${cards}</div><script>window.onload=()=>window.print()</script></body></html>`);
    page.document.close();
  }

  private async load(id: string): Promise<void> {
    this.loading.set(true);
    try {
      const rows = await this.api.get<Row[]>(`classes/${id}/subscribers`, { all: 1 });
      this.people.set(rows.filter(row => !row['concluded']));
    } catch (error: unknown) {
      this.error.set(apiErrorMessage(error));
    } finally {
      this.loading.set(false);
      this.changes.markForCheck();
    }
  }
}
