import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideEchartsCore } from 'ngx-echarts';
import { authInterceptor } from './features/auth/services/auth.interceptor';
import { gridApiInterceptor } from './core/grid-api.interceptor';
import { v2ErrorInterceptor } from './core/v2-error.interceptor';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideAnimationsAsync(),
    provideHttpClient(withInterceptors([authInterceptor, gridApiInterceptor, v2ErrorInterceptor])),
    provideEchartsCore({ echarts: () => import('./core/echarts').then(m => m.default) }),
  ]
};
