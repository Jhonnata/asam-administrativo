import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { signalStore, withMethods } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../../../core/api-url';
import { PublicId } from '../../../core/public-id';
import { ApiResource } from '../../../shared/services/api-resource';
import { withForm } from '../../../shared/states/with-form';

/** Gravação do modelo de certificado e da imagem de fundo. */
export const CertificateFormStore = signalStore(
  withForm(),
  withMethods((store, api = inject(ApiResource), http = inject(HttpClient)) => ({
    removeImage: (id: PublicId): Promise<boolean> => store.submit(() => firstValueFrom(http.delete(apiUrl(`certificates/${id}/image`)))),

    /** Grava e, se houver arquivo, envia a imagem; devolve o modelo salvo ou `null`. */
    async save(id: PublicId | null, body: Record<string, unknown>, file: File | null): Promise<Record<string, any> | null> {
      let result: Record<string, any> | null = null;
      const ok = await store.submit(async () => {
        result = id
          ? await api.update<Record<string, any>>('certificates', id, body)
          : await api.create<Record<string, any>>('certificates', body);
        if (file) await api.upload(`certificates/${result['id']}/image`, 'image', file);
      });
      return ok ? result : null;
    },
  })),
);
