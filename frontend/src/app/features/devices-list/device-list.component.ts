import { Component, OnInit, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { DeviceApiService } from '../../core/device-api.service';
import { PagedResponse, Device } from '../../domain/device.model';
import {
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  switchMap,
  tap,
} from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DeviceTableComponent } from '../../ui/device-table.component';

interface DeviceListState {
  data: PagedResponse<Device> | null;
  loading: boolean;
  error: string | null;
}

@Component({
  selector: 'app-device-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DeviceTableComponent],
  template: `
    <!-- Wir bauen das Template im nächsten Schritt in eine "Dumb Component" aus. 
         Für den Moment visualisieren wir nur den State, um die Logik zu testen! -->
    <div class="container">
      <h1>FleetBoard Devices</h1>

      <input
        type="text"
        [formControl]="searchControl"
        placeholder="Search devices..."
        aria-label="Search devices by name or serial"
      />

      <div *ngIf="state().loading">Loading devices (simulating 400ms delay)...</div>

      <div *ngIf="state().error" class="error-banner">
        {{ state().error }}
        <button (click)="retry()">Retry</button>
      </div>

      <app-device-table
        *ngIf="!state().loading && !state().error && state().data"
        [devices]="state().data!.items"
        [currentPage]="state().data!.page"
        [pageSize]="state().data!.pageSize"
        [total]="state().data!.total"
        (pageChange)="updateUrl({ page: $event })"
      >
      </app-device-table>
    </div>
  `,
})
export class DeviceListComponent implements OnInit {
  private readonly apiService = inject(DeviceApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  // Reactive Form for the search input
  readonly searchControl = inject(FormBuilder).control('');

  // Angular Signal holding our entire UI state
  readonly state = signal<DeviceListState>({
    data: null,
    loading: true,
    error: null,
  });

  // A Subject to trigger manual retries
  private readonly retry$ = new Subject<void>();

  constructor() {
    // Sync Input -> URL
    // When the user types, we wait 300ms (Debounce), then update the URL.
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((searchTerm) => {
        this.updateUrl({ q: searchTerm || null, page: 1 }); // Reset to page 1 on new search
      });
  }

  ngOnInit(): void {
    // The Route is our Single Source of Truth!
    // We listen to query param changes. Whenever the URL changes, we fetch new data.
    this.route.queryParams
      .pipe(
        tap((params) => {
          // Sync URL back to Input (e.g. on page reload with ?q=alpha)
          if (this.searchControl.value !== (params['q'] || '')) {
            this.searchControl.setValue(params['q'] || '', { emitEvent: false });
          }
          this.state.update((s) => ({ ...s, loading: true, error: null }));
        }),
        // switchMap is the magic bullet against Race Conditions!
        // If a new URL change comes in before the old HTTP request finishes,
        // switchMap cancels the old request. The newer response ALWAYS wins.
        switchMap((params) =>
          this.apiService.getDevices(params).pipe(
            map((response) => ({ data: response, loading: false, error: null })),
            catchError((err) =>
              of({
                data: null,
                loading: false,
                error: 'Failed to load devices. The server might be unstable.',
              }),
            ),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((newState) => {
        this.state.set(newState);
      });

    // Handle manual retries (e.g. when FLAKY mode causes a 500 error)
    this.retry$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      // Re-trigger the query param stream by essentially doing a fake navigation to the same URL
      this.router.navigate([], {
        relativeTo: this.route,
        queryParamsHandling: 'preserve',
      });
    });
  }

  retry(): void {
    this.retry$.next();
  }

  /**
   * Helper to push state changes to the URL.
   */
  public updateUrl(queryParams: Record<string, string | number | null>): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge', // Keep existing params like 'status' or 'sort'
    });
  }
}
