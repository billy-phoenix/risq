import { Component, inject } from '@angular/core';
import { AuthService } from '../../services/auth/auth.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css',
})
export class AuthComponent {
  authenticationInput = {
    username: false,
    key: false,
  };

  user = {
    name: '',
    key: '',
  };

  authenticationChecksCompleted = false;

  private authService = inject(AuthService);

  usernameEntered() {
    this.authenticationInput.username = true;
  }

  securityKeyClicked() {
    this.authenticationInput.key = true;
    this.authService.checkUser(this.user).then((res) => {
      if (res) {
        setTimeout(() => {
          this.authenticationChecksCompleted = true;
        }, 1000)
      } else {
        this.authenticationInput = {
          username: false,
          key: false,
        };

        this.user = {
          name: '',
          key: '',
        };
      }
    });
  }
}
