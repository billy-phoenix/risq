import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './services/auth/auth.service';
import { CommonModule } from '@angular/common';
import { User } from './interfaces/user';
import { AuthComponent } from './components/auth/auth.component';
import { AppService } from './services/app/app.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, AuthComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  title = 'web';

  user: User = {
    authenticated: false
  }

  loading = true;

  private authService = inject(AuthService);
  private appService = inject(AppService);

  async ngOnInit(): Promise<void> {
    this.authService.user$.subscribe(data => {
      this.user = data;
    });
    this.appService.appTheme$.subscribe(theme => {
      document.documentElement.setAttribute('data-theme', theme);
    });
    await this.authService.checkSession();
    this.loading = false;
  }
}
