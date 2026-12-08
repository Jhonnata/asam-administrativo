import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { loadAppConfig } from './app/core/api-url';

loadAppConfig()
  .then(() => bootstrapApplication(App, appConfig))
  .catch((err: unknown) => {
    console.error(err);
    document.body.innerHTML = '<p style="font:14px system-ui;padding:24px">Não foi possível iniciar: configuração da API ausente ou inválida.</p>';
  });
