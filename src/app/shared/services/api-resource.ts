import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';
import { apiUrl } from '@core/services/api-url';

export type Params = Record<string, string | number | boolean>;

/** CRUD de um recurso da v2 (`/{recurso}`, `/{recurso}/{id}`, `/{recurso}/{id}/restore`). */
@Injectable({ providedIn: 'root' })
export class ApiResource {
  private readonly http = inject(HttpClient);

  get<T>(path: string, params: Params = {}): Promise<T> {
    return firstValueFrom(this.http.get<{ data: T }>(apiUrl(path), { params }).pipe(map(body => body?.data as T)));
  }

  /** Lista completa (`all=1`), para selects. */
  all<T>(resource: string, params: Params = {}): Promise<T[]> {
    return this.get<T[]>(resource, { all: 1, ...params });
  }

  create<T>(resource: string, body: object): Promise<T> {
    return firstValueFrom(this.http.post<{ data: T }>(apiUrl(resource), body).pipe(map(response => response?.data as T)));
  }

  update<T>(resource: string, id: number | string, body: object): Promise<T> {
    return firstValueFrom(this.http.patch<{ data: T }>(apiUrl(`${resource}/${id}`), body).pipe(map(response => response?.data as T)));
  }

  /** PATCH num endereço sem id (ex.: marcar vários de uma vez). */
  patch<T>(path: string, body: object): Promise<T> {
    return firstValueFrom(this.http.patch<{ data: T }>(apiUrl(path), body).pipe(map(response => response?.data as T)));
  }

  put<T>(path: string, body: object): Promise<T> {
    return firstValueFrom(this.http.put<{ data: T }>(apiUrl(path), body).pipe(map(response => response?.data as T)));
  }

  remove(resource: string, id: number | string): Promise<unknown> {
    return firstValueFrom(this.http.delete(apiUrl(`${resource}/${id}`)));
  }

  restore<T>(resource: string, id: number | string): Promise<T> {
    return firstValueFrom(this.http.post<{ data: T }>(apiUrl(`${resource}/${id}/restore`), {}).pipe(map(response => response?.data as T)));
  }

  upload<T>(path: string, field: string, file: File): Promise<T> {
    const body = new FormData();
    body.append(field, file);
    return firstValueFrom(this.http.post<{ data: T }>(apiUrl(path), body).pipe(map(response => response?.data as T)));
  }
}
