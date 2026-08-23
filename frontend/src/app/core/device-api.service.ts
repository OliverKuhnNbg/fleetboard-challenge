// src/app/core/device-api.service.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Device, PagedResponse } from '../domain/device.model';

@Injectable({ providedIn: 'root' })
export class DeviceApiService {
  private readonly http = inject(HttpClient);
  // Using a relative path. We will set up a proxy in angular.json to route to localhost:3000
  private readonly apiUrl = '/api/devices';

  /**
   * Fetches a paginated, filtered, and sorted list of devices.
   *
   * Architectural decision: We accept a generic Record for params to easily
   * pass URL query parameters directly into the HTTP call without mapping
   * every single property manually.
   */
  getDevices(params: Record<string, string | number | boolean>): Observable<PagedResponse<Device>> {
    let httpParams = new HttpParams();

    // Dynamically append all defined parameters to the HTTP request
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.append(key, String(value));
      }
    });

    return this.http.get<PagedResponse<Device>>(this.apiUrl, { params: httpParams });
  }
}
