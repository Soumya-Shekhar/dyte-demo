import { ApplicationConfig, importProvidersFrom, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { DyteComponentsModule } from '@dytesdk/angular-ui-kit';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Registers all Dyte web components (defineCustomElements) — required for video UI
    importProvidersFrom(DyteComponentsModule),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(routes),
  ],
};
