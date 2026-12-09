import { inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';
import { ApiResource } from './api-resource';

/** Um status de um catálogo da API (`grid/catalogs/{key}`): valor gravado, texto e cor. */
export interface StatusOption { value: string; text: string; color: string | null }

interface CatalogResponse { id: string; name: string; status: { guid: string; text: string; value: string | null; class: string | null }[] }

/**
 * Status guardados na API (`grid_catalogs`), em vez de fixos no código: cada catálogo é buscado uma vez e
 * compartilhado pelas telas. Enquanto carrega (ou sem permissão) a lista fica vazia e o valor cru aparece.
 */
@Injectable({ providedIn: 'root' })
export class StatusCatalogs {
  private readonly api = inject(ApiResource);
  private readonly cache = new Map<string, WritableSignal<StatusOption[]>>();
  private readonly pending = new Map<string, Promise<StatusOption[]>>();

  /** Os status do catálogo (busca uma vez). */
  load(key: string): Promise<StatusOption[]> {
    let request = this.pending.get(key);
    if (!request) {
      request = this.api.get<CatalogResponse>(`grid/catalogs/${key}`)
        .then(catalog => (catalog.status ?? []).map(item => ({ value: String(item.value ?? item.guid), text: item.text, color: item.class })))
        .catch(() => { this.pending.delete(key); return [] as StatusOption[]; });
      this.pending.set(key, request);
      void request.then(options => this.signalOf(key).set(options));
    }
    return request;
  }

  /** Os status como signal, para templates e `computed`. */
  options(key: string): Signal<StatusOption[]> {
    void this.load(key);
    return this.signalOf(key).asReadonly();
  }

  /** O status de um valor, ou o próprio valor quando o catálogo não o tem. */
  find(key: string, value: unknown): StatusOption {
    const raw = value === null || value === undefined ? '' : String(value);
    return this.options(key)().find(option => option.value === raw) ?? { value: raw, text: raw || '—', color: null };
  }

  private signalOf(key: string): WritableSignal<StatusOption[]> {
    let options = this.cache.get(key);
    if (!options) { options = signal<StatusOption[]>([]); this.cache.set(key, options); }
    return options;
  }
}
