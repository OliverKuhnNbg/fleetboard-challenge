import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Device } from '../domain/device.model';

@Component({
  selector: 'app-device-table',
  standalone: true,
  imports: [CommonModule],
  // OnPush is crucial here: The table only re-renders when the @Input() reference changes.
  // This guarantees maximum performance even with larger datasets.
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-container" tabindex="0" aria-label="Device List Table">
      <table class="device-table">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Serial</th>
            <th scope="col">Location</th>
            <th scope="col">Status</th>
            <th scope="col">Battery</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let device of devices">
            <td>{{ device.name }}</td>
            <td>{{ device.serial }}</td>
            <td>{{ device.locationName }}</td>
            <!-- Ticket 8: Status must not be color-only. We add text and emoji/icons. -->
            <td>
              <span class="status-badge" [ngClass]="device.status">
                <span aria-hidden="true">{{ getStatusIcon(device.status) }}</span>
                {{ device.status | titlecase }}
              </span>
            </td>
            <td>{{ device.battery }}%</td>
          </tr>
          <tr *ngIf="devices.length === 0">
            <td colspan="5" class="empty-state">No devices found.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Paginierung Controls -->
    <div class="pagination" *ngIf="total > 0">
      <button
        (click)="pageChange.emit(currentPage - 1)"
        [disabled]="currentPage === 1"
        aria-label="Previous Page"
      >
        Previous
      </button>
      <span>Page {{ currentPage }}</span>
      <button
        (click)="pageChange.emit(currentPage + 1)"
        [disabled]="devices.length < pageSize"
        aria-label="Next Page"
      >
        Next
      </button>
    </div>
  `,
  styles: [
    `
      .table-container {
        overflow-x: auto;
        margin-top: 1rem;
      }
      .device-table {
        width: 100%;
        border-collapse: collapse;
        text-align: left;
      }
      th,
      td {
        padding: 0.75rem;
        border-bottom: 1px solid #ccc;
      }
      th {
        font-weight: bold;
        background-color: #f9f9f9;
      }
      .status-badge {
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        font-weight: 500;
      }
      .online {
        background-color: #d4edda;
        color: #155724;
      }
      .offline {
        background-color: #f8d7da;
        color: #721c24;
      }
      .maintenance {
        background-color: #fff3cd;
        color: #856404;
      }
      .pagination {
        display: flex;
        gap: 1rem;
        align-items: center;
        justify-content: center;
        margin-top: 1rem;
      }
      button {
        padding: 0.5rem 1rem;
        cursor: pointer;
      }
      button[disabled] {
        cursor: not-allowed;
        opacity: 0.5;
      }
    `,
  ],
})
export class DeviceTableComponent {
  @Input({ required: true }) devices: Device[] = [];
  @Input({ required: true }) currentPage = 1;
  @Input({ required: true }) pageSize = 25;
  @Input({ required: true }) total = 0;

  @Output() pageChange = new EventEmitter<number>();

  getStatusIcon(status: string): string {
    switch (status) {
      case 'online':
        return '🟢';
      case 'offline':
        return '🔴';
      case 'maintenance':
        return '🟡';
      default:
        return '⚪';
    }
  }
}
