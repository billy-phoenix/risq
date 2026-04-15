import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth/auth.service';
import { AppService } from '../../services/app/app.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css'
})
export class SettingsComponent {
  private authService = inject(AuthService);
  private appService = inject(AppService);

  theme: 'light' | 'dark' = 'light';

  constructor() {
    this.appService.appTheme$.subscribe((theme) => {
      this.theme = theme;
    });
  }

  logout() {
    this.authService.logout();
  }

  updateTheme(checked: boolean) {
    this.appService.updateTheme(checked ? 'dark' : 'light');
  }
}
