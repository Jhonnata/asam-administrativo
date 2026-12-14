import { EnvironmentProviders, Injectable, InjectionToken, inject, makeEnvironmentProviders, provideEnvironmentInitializer, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { environment } from '@env/environment';
import { MODULE_REGISTRY, RegisteredModule, REMOTE_MODULE_LOADER, RemoteModuleLoader } from '@core/models/module-registry.models';

export const MODULE_ROUTE_TIMEOUT = new InjectionToken<number>('MODULE_ROUTE_TIMEOUT', { factory: () => environment.federation.timeoutMs });

@Injectable({ providedIn: 'root' })
export class ModuleRegistryService {
  private readonly modules = inject(MODULE_REGISTRY);
  private readonly remoteLoader = inject(REMOTE_MODULE_LOADER, { optional: true });
  private readonly timeoutMs = inject(MODULE_ROUTE_TIMEOUT);
  readonly activeModuleId = signal<string | null>(null);

  findByUrl(url: string): RegisteredModule | null {
    const segments = url.split(/[?#]/, 1)[0].split('/').filter(Boolean);
    const matches = this.modules.flatMap(module => module.paths.map(path => ({ module, pattern: path.split('/').filter(Boolean) })))
      .filter(({ pattern }) => pattern.length <= segments.length && pattern.every((segment, index) => segment.startsWith(':') || segment === segments[index]))
      .sort((left, right) => right.pattern.length - left.pattern.length);
    return matches[0]?.module ?? null;
  }

  setActiveModule(url: string): void {
    this.activeModuleId.set(this.findByUrl(url)?.id ?? null);
  }

  async loadRoutes(module: RegisteredModule): Promise<import('@angular/router').Routes> {
    const remoteConfigured = module.remoteName && (environment.federation.remotes[module.remoteName] || environment.federation.manifestUrl);
    if (module.source === 'remote' && module.remoteName && module.exposedModule && remoteConfigured) {
      if (!this.remoteLoader) throw new Error(`O carregador remoto de ${module.id} não foi inicializado.`);
      const remote = await this.withTimeout(this.remoteLoader.loadRemoteModule(module.remoteName, module.exposedModule), module.id);
      const routes = (remote as { routes?: unknown } | null)?.routes;
      if (!Array.isArray(routes)) throw new Error(`O módulo remoto ${module.id} não exportou uma lista "routes".`);
      return routes as import('@angular/router').Routes;
    }
    return module.loadRoutes();
  }

  private async withTimeout<T>(promise: Promise<T>, moduleId: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`Tempo limite ao carregar o módulo ${moduleId}.`)), this.timeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
}

@Injectable({ providedIn: 'root' })
class ModuleRouteSync {
  private readonly router = inject(Router);
  private readonly registry = inject(ModuleRegistryService);
  private started = false;

  start(): void {
    if (this.started) return;
    this.started = true;
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => this.registry.setActiveModule(event.urlAfterRedirects));
  }
}

export function provideModuleRegistry(modules: readonly RegisteredModule[]): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: MODULE_REGISTRY, useValue: modules }]);
}

export function provideRemoteModuleLoader(loader: RemoteModuleLoader): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: REMOTE_MODULE_LOADER, useValue: loader }]);
}

export function provideModuleRouteSync(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => inject(ModuleRouteSync).start());
}