import { ApplicationConfig, importProvidersFrom, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { RealtimeKitComponentsModule } from '@cloudflare/realtimekit-angular-ui';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    importProvidersFrom(RealtimeKitComponentsModule),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(routes),
  ],
};
