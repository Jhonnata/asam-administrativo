import { Component, effect, inject, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ui } from '../../../../shared/ui/tw';
import { CrudRow } from '../../../crud/models/crud.models';
import { PublicId } from '../../../../core/public-id';
import { escapeHtml, shortName } from '../../class.utils';
import { CAROMETRO_SIZES } from '../../configs/carometro.configs';
import { CarometroStore } from '../../states/carometro.store';

/**
 * Carômetro (`carometroFormatter` do legado): um cartão por aprendiz com a foto, o primeiro e o último nome, o CPF e o
 * email, com busca e paginação (12, 20, 50 ou todos) e "download" (página pronta para imprimir ou salvar em PDF). Na aba
 * da turma traz os matriculados ativos; com `sheetId` (ação "Carômetro" de uma lista de presença) os aprendizes da lista.
 *
 * É aba da turma e também abre num painel lateral, por isso tem a própria store.
 */
@Component({
  selector: 'app-class-carometro-tab',
  standalone: true,
  imports: [FormsModule],
  providers: [CarometroStore],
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
  readonly sizes = CAROMETRO_SIZES;
  private readonly store = inject(CarometroStore);
  readonly term = this.store.term;
  readonly size = this.store.size;
  readonly page = this.store.page;
  readonly filtered = this.store.filtered;
  readonly pages = this.store.pages;
  readonly visible = this.store.visible;
  readonly people = this.store.people;
  readonly loading = this.store.loading;
  readonly error = this.store.error;
  readonly search = this.store.search;
  readonly goTo = this.store.goTo;

  constructor() {
    effect(() => {
      const id = this.id();
      const sheet = this.sheetId();
      untracked(() => void this.store.load(id, sheet));
    });
  }

  short(name: unknown): string { return shortName(name); }
  initials(name: unknown): string { return shortName(name).split(' ').map(part => part[0] ?? '').join('').toUpperCase(); }

  heading(): string { return [this.record()?.['name'], this.sheetName()].filter(Boolean).join(' · '); }

  print(): void {
    const cards = this.people().map(person => {
      const apprentice = person['apprentice'];
      const photo = apprentice['photo_url'] ? `<img src="${escapeHtml(apprentice['photo_url'])}" alt="">` : `<div class="ph">${escapeHtml(this.initials(apprentice['name']))}</div>`;
      return `<div class="card">${photo}<strong>${escapeHtml(shortName(apprentice['name']))}</strong><span>${escapeHtml(apprentice['cpf'] ?? '***.***.***-**')}</span><span>${escapeHtml(apprentice['email'] ?? '')}</span></div>`;
    }).join('');
    const page = window.open('', '_blank');
    if (!page) return;
    page.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Carômetro · ${escapeHtml(this.heading())}</title><style>
      body{font-family:Arial,sans-serif;margin:24px;color:#333}h1{font-size:18px;margin:0 0 16px}
      .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.card{border:1px solid #ddd;border-radius:8px;padding:10px;text-align:center;display:flex;flex-direction:column;gap:4px;break-inside:avoid}
      img,.ph{width:110px;height:110px;border-radius:6px;object-fit:cover;margin:0 auto}.ph{background:#e8eef6;display:grid;place-items:center;font-size:26px;color:#25476a}
      strong{font-size:13px;text-transform:capitalize}span{font-size:11px;color:#666;overflow-wrap:anywhere}</style></head>
      <body><h1>Carômetro · ${escapeHtml(this.heading())}</h1><div class="grid">${cards}</div><script>window.onload=()=>window.print()</script></body></html>`);
    page.document.close();
  }

  resize(value: number): void { this.store.resize(Number(value)); }

  load(): void { void this.store.load(this.id(), this.sheetId()); }
}
