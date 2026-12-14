import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideEchartsCore } from 'ngx-echarts';
import { authInterceptor } from '@core/interceptors/auth.interceptor';
import { gridApiInterceptor } from '@core/interceptors/grid-api.interceptor';
import { v2ErrorInterceptor } from '@core/interceptors/v2-error.interceptor';
import { provideModuleRegistry, provideModuleRouteSync } from '@core/services/module-registry.service';
import { redirectOnModuleLoadError } from '@core/routing/module-routes';
import { APP_MODULES } from './app.registry';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withNavigationErrorHandler(redirectOnModuleLoadError)),
    provideModuleRegistry(APP_MODULES),
    provideModuleRouteSync(),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptors([authInterceptor, gridApiInterceptor, v2ErrorInterceptor])),
    provideEchartsCore({ echarts: () => import('@core/utils/echarts').then(m => m.default) }),
  ]
};
