import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Stellt Router und ActivatedRoute bereit (für Ticket 6: URL-Sync)
    provideRouter([]),
    // Stellt den HttpClient bereit (für unsere API-Calls)
    provideHttpClient(),
  ],
};
