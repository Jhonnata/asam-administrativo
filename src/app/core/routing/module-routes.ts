import { inject } from '@angular/core';
import { CanMatchFn, NavigationError, RedirectCommand, Route, Router, Routes, UrlMatcher, UrlSegment } from '@angular/router';
import { AuthStore } from '@core/services/auth.store';
import { RegisteredModule } from '@core/models/module-registry.models';
import { ModuleRegistryService } from '@core/services/module-registry.service';

function pathSegments(path: string): string[] {
  return path.split('/').filter(Boolean);
}

function matchesPathSegment(pattern: string, actual: string): boolean {
  return pattern.startsWith(':') ? actual.length > 0 : pattern === actual;
}

function prefixMatcher(pattern: readonly string[]): UrlMatcher {
  return (segments: UrlSegment[]) => {
    if (segments.length < pattern.length || !pattern.every((part, index) => matchesPathSegment(part, segments[index].path))) return null;
    const posParams: Record<string, UrlSegment> = {};
    pattern.forEach((part, index) => {
      if (part.startsWith(':')) posParams[part.slice(1)] = segments[index];
    });
    return Object.keys(posParams).length
      ? { consumed: segments.slice(0, pattern.length), posParams }
      : { consumed: segments.slice(0, pattern.length) };
  };
}

function rebaseRoute(route: Route, remainingPrefix: readonly string[]): Route {
  if (route.matcher || route.path === undefined || route.path === '') {
    return { ...route, children: route.children?.map(child => rebaseRoute(child, remainingPrefix)) };
  }

  const routePath = pathSegments(route.path);
  let common = 0;
  while (common < routePath.length && common < remainingPrefix.length && matchesPathSegment(remainingPrefix[common], routePath[common])) common++;

  if (common === remainingPrefix.length) {
    const path = routePath.slice(common).join('/');
    return { ...route, path, children: route.children?.map(child => rebaseRoute(child, [])) };
  }

  if (common === routePath.length) {
    return { ...route, path: '', children: route.children?.map(child => rebaseRoute(child, remainingPrefix.slice(common))) };
  }

  return { ...route, children: route.children?.map(child => rebaseRoute(child, remainingPrefix)) };
}

export function rebaseRoutes(routes: Routes, prefix: readonly string[]): Routes {
  return routes.map(route => rebaseRoute(route, prefix));
}

const moduleAccessGuard: CanMatchFn = async route => {
  const scopes = route.data?.['scopes'] as readonly string[] | undefined;
  if (!scopes?.length) return true;
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.loadAccess();
  return scopes.some(scope => auth.can()(scope)) ? true : router.parseUrl('/dashboard?denied=1');
};

export function moduleRoutes(modules: readonly RegisteredModule[]): Routes {
  return modules.flatMap(module => module.paths.map(path => ({ module, path, prefix: pathSegments(path) })))
    .sort((left, right) => right.prefix.length - left.prefix.length || left.path.localeCompare(right.path))
    .map(({ module, path, prefix }) => ({
      matcher: prefixMatcher(prefix),
      canMatch: [moduleAccessGuard],
      data: { moduleId: module.id, modulePath: path, scopes: module.scopes ?? [] },
      loadChildren: async () => rebaseRoutes(await inject(ModuleRegistryService).loadRoutes(module), prefix),
    }));
}

export const retryUnknownRoute: CanMatchFn = () => inject(Router).parseUrl('/dashboard');

export const redirectOnModuleLoadError = (error: NavigationError): RedirectCommand => {
  const router = inject(Router);
  return new RedirectCommand(router.createUrlTree(['/modulo-indisponivel'], { queryParams: { returnTo: error.url } }));
};