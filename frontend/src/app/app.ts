import { Component, signal } from '@angular/core';
import { DeviceListComponent } from './features/devices-list/device-list.component';

@Component({
  selector: 'app-root',
  standalone: true, // <-- Das hat gefehlt!
  imports: [DeviceListComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('frontend');
}
