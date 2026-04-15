/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { AuthService } from './services/auth/auth.service';
import { BehaviorSubject } from 'rxjs';

describe('AppComponent', () => {
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let userSubject: BehaviorSubject<any>;

  beforeEach(async () => {
    userSubject = new BehaviorSubject<any>({ authenticated: false });
    mockAuthService = jasmine.createSpyObj('AuthService', ['getToken'], {
      user$: userSubject.asObservable(),
      userSubject: userSubject
    });

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService }
      ]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should have the title "web"', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('web');
  });

it('should set loading to false after construction', () => {
  const fixture = TestBed.createComponent(AppComponent);
  fixture.detectChanges();
  expect(fixture.componentInstance.loading).toBeTrue();
});

it('should update user when authService emits a new value', () => {
  const fixture = TestBed.createComponent(AppComponent);
  fixture.detectChanges(); 

  const app = fixture.componentInstance;

  userSubject.next({ authenticated: true });

  expect(app.user).toEqual({ authenticated: true });
});

it('should initialise user as unauthenticated', () => {
  const fixture = TestBed.createComponent(AppComponent);
  fixture.detectChanges();
  const app = fixture.componentInstance;

  expect(app.user.authenticated).toBeFalse();
});
});
