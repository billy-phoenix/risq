import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AppService {
  private appThemeSubject = new BehaviorSubject<'light' | 'dark'>('dark');
  public appTheme$: Observable<'light' | 'dark'> =
    this.appThemeSubject.asObservable();

  constructor() {
    if (localStorage.getItem('theme') === 'light') {
      this.appThemeSubject.next('light');
    }
  }

  updateTheme(theme: 'light' | 'dark') {
    this.appThemeSubject.next(theme);
    localStorage.setItem('theme', theme);
  }
}
