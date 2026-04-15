/* eslint-disable @typescript-eslint/no-explicit-any */
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { firstValueFrom, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { apiUrl } from '../../consts';
import { User } from '../../interfaces/user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  public userSubject = new BehaviorSubject<User>({
    authenticated: false,
    token: undefined,
    role: undefined
  });
  public user$: Observable<User> = this.userSubject.asObservable();

  private httpClient = inject(HttpClient);

  async checkUser(body: object): Promise<boolean> {
    try {
      const res: any = await firstValueFrom(this.httpClient.post(`${apiUrl}/auth/user`, body));
      if (res) {
        setTimeout(() => {
          const currentUser = this.userSubject.getValue();
          currentUser.authenticated = true;
          this.userSubject.next(currentUser);
        }, 2000)
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Error validating username:', error);
      return false;
    }
  }

  async checkSession(): Promise<boolean> {
    try {
      await firstValueFrom(this.httpClient.get(`${apiUrl}/hello`, { responseType: 'text' }));
      const currentUser = this.userSubject.getValue();
      const role = await this.getUserRole();
      currentUser.authenticated = true;
      currentUser.role = role;
      this.userSubject.next(currentUser);
      return true;
    } catch {
      return false;
    }
  }

  async getUserRole(): Promise<string | undefined> {
    try {
      const res: any = await firstValueFrom(this.httpClient.get(`${apiUrl}/auth/role`));
      return res.role as string | undefined;
    } catch (error) {
      console.error('Error fetching user role:', error);
      return undefined;
    }
  }

  logout() {
    this.httpClient.post(`${apiUrl}/auth/logout`, {}, {
      withCredentials: true
    }).subscribe(() => {
      const currentUser = this.userSubject.getValue();
      currentUser.authenticated = false;
      this.userSubject.next(currentUser);
    });
}
}
