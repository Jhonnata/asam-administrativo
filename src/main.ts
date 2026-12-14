import { initFederation } from '@angular-architects/native-federation';
import { environment } from './environments/environment';

const federationSource = environment.federation.manifestUrl ?? environment.federation.remotes;

initFederation(federationSource)
  .catch((error: unknown) => {
    console.error('Não foi possível inicializar os módulos remotos; iniciando com o shell local.', error);
    return initFederation({});
  })
  .then(federation => import('./bootstrap').then(module => module.bootstrap(federation)))
  .catch((error: unknown) => console.error('Falha ao iniciar o aplicativo.', error));
