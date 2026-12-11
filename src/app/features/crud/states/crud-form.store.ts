import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiErrorMessage } from '../../../core/api-error';
import { apiUrl } from '../../../core/api-url';
import { ApiResource, Params } from '../../../shared/services/api-resource';
import { StatusCatalogs } from '../../../shared/services/status-catalogs';
import { withForm } from '../../../shared/states/with-form';
import { mask, toApi, toForm, toOption, withValue } from '../crud-form.utils';
import { CrudFormValues, HistoryEntry } from '../models/crud-form.models';
import { CrudConfig, CrudField, CrudOption, CrudRow, rowId } from '../models/crud.models';

/**
 * Formulário de um cadastro: valores, listas dos campos, consultas (CEP, CNPJ, parecidos), histórico e gravação.
 * Uma instância por painel aberto.
 */
export const CrudFormStore = signalStore(
  withState<CrudFormValues>({ values: {}, choices: {}, suggestions: {}, lookupState: {}, history: [] }),
  withForm(),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient), catalogs = inject(StatusCatalogs)) => {
    let config: CrudConfig;
    let record: CrudRow | null = null;
    let lastCep = '';
    const lastFill: Record<string, string> = {};
    const timers: Record<string, ReturnType<typeof setTimeout>> = {};

    const visible = () => config.fields.filter(field => record ? !field.onlyCreate : !field.onlyEdit);
    const setChoices = (key: string, options: CrudOption[]) => patchState(store, state => ({ choices: { ...state.choices, [key]: options } }));
    const setSuggestions = (key: string, list: CrudFormValues['suggestions'][string]) => patchState(store, state => ({ suggestions: { ...state.suggestions, [key]: list } }));
    const setLookup = (key: string, message: string) => patchState(store, state => ({ lookupState: { ...state.lookupState, [key]: message } }));

    /** Lista que depende de outro campo (cidades da UF): sem o valor do outro campo fica vazia. */
    const loadDependent = async (field: CrudField): Promise<void> => {
      const parent = store.values()[field.dependsOn!];
      const current = store.values()[field.key];
      if (parent === null || parent === undefined || parent === '') return setChoices(field.key, []);
      const source = field.source!;
      try {
        const path = source.resource.replace(/:(\w+)/g, (_, key: string) => encodeURIComponent(String(store.values()[key] ?? '')));
        const rows = await api.get<Record<string, any>[]>(path, (source.params ?? {}) as Params);
        if (store.values()[field.dependsOn!] !== parent) return;
        const options = rows.map(row => toOption(field, row));
        const chosen = store.values()[field.key] ?? current;
        setChoices(field.key, chosen ? withValue(options, String(chosen)) : options);
      } catch {
        setChoices(field.key, current ? [{ id: String(current), text: String(current) }] : []);
      }
    };

    const remoteOptions = async (field: CrudField, params: Record<string, string | number>): Promise<void> => {
      const source = field.source!;
      try {
        const rows = await api.get<Record<string, any>[]>(source.resource, { ...(source.params ?? {}), ...params } as Params);
        setChoices(field.key, rows.map(row => toOption(field, row)));
      } catch {
        setChoices(field.key, []);
      }
    };

    /** Mostra o item já escolhido de uma lista de busca. */
    const seed = async (field: CrudField, id: unknown): Promise<void> => {
      try {
        setChoices(field.key, [toOption(field, await api.get<Record<string, any>>(`${field.source!.resource}/${id}`))]);
      } catch { /* o campo fica só com o número */ }
    };

    const loadChoices = (): void => {
      for (const field of config.fields) {
        if (field.catalog) void catalogs.load(field.catalog).then(options => setChoices(field.key, options.map(option => ({ id: option.value, text: option.text, color: option.color ?? undefined }))));
        else if (field.options) setChoices(field.key, field.options);
        if (!field.source) continue;
        if (field.dependsOn) { void loadDependent(field); continue; }
        if (field.lookup) {
          const current = store.values()[field.key];
          if (current !== null && current !== undefined && current !== '') void seed(field, current);
          continue;
        }
        void remoteOptions(field, { all: 1 });
      }
    };

    const loadHistory = async (): Promise<void> => {
      if (!config.history || !record) return;
      try {
        const params = { table_key: config.history, row_id: String(rowId(record, config.idKey)) };
        patchState(store, { history: await firstValueFrom(http.get<HistoryEntry[]>(apiUrl('grid/activities'), { params })) });
      } catch {
        patchState(store, { history: [] });
      }
    };

    const set = (key: string, value: unknown): void => {
      const before = store.values()[key];
      patchState(store, state => ({ values: { ...state.values, [key]: value } }));
      if (before === value) return;
      for (const field of config.fields.filter(item => item.dependsOn === key)) {
        patchState(store, state => ({ values: { ...state.values, [field.key]: null } }));
        void loadDependent(field);
      }
    };

    const setCity = (key: string, name: string): void => {
      const city = name.toUpperCase();
      setChoices(key, withValue(store.choices()[key] ?? [], city));
      set(key, city);
    };

    /** Preenche o formulário com o que a consulta devolveu (só chaves que existem nele e vieram com valor). */
    const fetchFill = async (field: CrudField, path: string): Promise<void> => {
      lastFill[field.key] = path;
      setLookup(field.key, `${field.fill!.label}…`);
      try {
        const data = await api.get<Record<string, unknown>>(path);
        const keys = new Set(visible().map(item => item.key));
        /* A UF vai primeiro: trocá-la limpa a cidade. */
        const ordered = Object.entries(data).sort(([a], [b]) => (a === 'address_state' ? -1 : b === 'address_state' ? 1 : 0));
        for (const [key, value] of ordered) {
          if (key === field.key || !keys.has(key) || value === null || value === undefined || value === '') continue;
          if (key === 'address_city') setCity(key, String(value)); else set(key, value);
        }
        const status = typeof data['status'] === 'string' && data['status'] ? ` Situação na Receita: ${data['status']}.` : '';
        setLookup(field.key, `Dados preenchidos pela consulta; revise antes de salvar.${status}`);
      } catch (error: unknown) {
        setLookup(field.key, apiErrorMessage(error));
      }
    };

    const lookupCep = async (field: CrudField, digits: string): Promise<void> => {
      lastCep = digits;
      const target = field.cep!;
      setLookup(field.key, 'Buscando endereço…');
      try {
        const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
        const data = await response.json() as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
        if (data.erro) return setLookup(field.key, 'CEP não encontrado: preencha o endereço.');
        if (target.state && data.uf) set(target.state, data.uf);
        if (target.city && data.localidade) setCity(target.city, data.localidade);
        if (target.address) set(target.address, data.logradouro ?? '');
        if (target.district) set(target.district, data.bairro ?? '');
        if (target.complement) set(target.complement, '');
        setLookup(field.key, '');
        if (target.focus) setTimeout(() => (document.querySelector(`[data-testid="field-${target.focus}"] input`) as HTMLInputElement | null)?.focus());
      } catch {
        setLookup(field.key, 'Não foi possível consultar o CEP: preencha o endereço.');
      }
    };

    const suggest = (field: CrudField, value: string): void => {
      clearTimeout(timers['suggest-' + field.key]);
      const source = field.suggest!;
      const term = (source.term ? source.term(value) : value).trim();
      if (term.length < 3) return setSuggestions(field.key, []);
      timers['suggest-' + field.key] = setTimeout(async () => {
        const own = record ? String(rowId(record, config.idKey)) : null;
        const rows = await api.get<Record<string, any>[]>(source.resource, { q: term, per_page: source.unique ? 100 : 8 }).catch(() => []);
        const found = rows.filter(row => source.unique || String(row['id']) !== own).map(row => ({ text: source.textOf(row), sub: source.subOf?.(row) || undefined }));
        setSuggestions(field.key, source.unique ? [...new Map(found.filter(item => item.text).map(item => [item.text, item])).values()].slice(0, 8) : found);
      }, 350);
    };

    return {
      set,

      start(crud: CrudConfig, row: CrudRow | null): void {
        config = crud;
        record = row;
        const values: Record<string, unknown> = {};
        for (const field of config.fields) {
          const raw = record ? (field.read ? field.read(record) : record[field.key]) : field.default;
          values[field.key] = toForm(field, raw);
        }
        patchState(store, { values });
        loadChoices();
        void loadHistory();
      },

      /** Digitação nos campos de texto: máscara, CEP e sugestões de registros parecidos. */
      type(field: CrudField, raw: unknown): void {
        const masked = field.mask && typeof raw === 'string' ? mask(field.mask, raw) : raw;
        const value = field.uppercase && typeof masked === 'string' ? masked.toLocaleUpperCase('pt-BR') : masked;
        set(field.key, value);
        if (field.cep && typeof value === 'string') {
          const digits = value.replace(/\D/g, '');
          if (digits.length === 8 && digits !== lastCep) void lookupCep(field, digits);
          if (digits.length < 8) lastCep = '';
        }
        if (field.suggest) suggest(field, String(value ?? ''));
        if (field.fill && typeof value === 'string') {
          const path = field.fill.path(value);
          if (path && path !== lastFill[field.key]) void fetchFill(field, path);
          if (!path) lastFill[field.key] = '';
        }
      },

      pickSuggestion(field: CrudField, text: string): void {
        set(field.key, text);
        setSuggestions(field.key, []);
      },

      /** Busca de listas grandes: espera o usuário parar de digitar. */
      search(field: CrudField, term: string): void {
        clearTimeout(timers[field.key]);
        if (term.trim().length < 2) return;
        timers[field.key] = setTimeout(() => void remoteOptions(field, { q: term.trim(), per_page: 20 }), 300);
      },

      clearTimers(): void { Object.values(timers).forEach(clearTimeout); },

      body: (): Record<string, unknown> => Object.fromEntries(visible().map(field => [field.key, toApi(field, store.values()[field.key])])),
    };
  }),
  withMethods((store, api = inject(ApiResource)) => ({
    /** Cria ou atualiza; devolve `null` quando a API recusa (os erros ficam em `form`). */
    async save(resource: string, id: string | number | null): Promise<CrudRow | null> {
      const body = store.body();
      let saved: CrudRow | null = null;
      await store.submit(async () => {
        const answer = id === null ? await api.create<CrudRow>(resource, body) : await api.update<CrudRow>(resource, id, body);
        // 201/204 sem corpo (ex.: matrícula) também é sucesso: o painel fecha e a lista recarrega
        saved = answer ?? ({} as CrudRow);
      });
      return saved;
    },
  })),
  withHooks({ onDestroy: store => store.clearTimers() }),
);
