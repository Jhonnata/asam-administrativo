import { NativeFederationResult } from '@angular-architects/native-federation';
import { ApplicationRef } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRemoteModuleLoader } from '@core/services/module-registry.service';
import { App } from './app/app';
import { appConfig } from './app/app.config';

export function bootstrap(federation: NativeFederationResult): Promise<ApplicationRef> {
  return bootstrapApplication(App, {
    ...appConfig,
    providers: [...(appConfig.providers ?? []), provideRemoteModuleLoader(federation)],
  });
}