import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';

import { AuthComponent } from './auth.component';
import { AuthService } from '../../services/auth/auth.service';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;
  let mockAuthService: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    mockAuthService = jasmine.createSpyObj('AuthService', ['checkUser']);

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [
        provideHttpClient(),
        { provide: AuthService, useValue: mockAuthService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise authenticationInput with both fields false', () => {
    expect(component.authenticationInput).toEqual({ username: false, key: false });
  });

  it('should initialise user with empty name and key', () => {
    expect(component.user).toEqual({ name: '', key: '' });
  });

  it('should initialise authenticationChecksCompleted as false', () => {
    expect(component.authenticationChecksCompleted).toBeFalse();
  });

  describe('usernameEntered', () => {
    it('should set authenticationInput.username to true', () => {
      component.usernameEntered();
      expect(component.authenticationInput.username).toBeTrue();
    });
  });

  describe('securityKeyClicked', () => {
    it('should set authenticationInput.key to true', () => {
      mockAuthService.checkUser.and.returnValue(Promise.resolve(false));
      component.securityKeyClicked();
      expect(component.authenticationInput.key).toBeTrue();
    });

    it('should call authService.checkUser with the user object', () => {
      mockAuthService.checkUser.and.returnValue(Promise.resolve(false));
      component.user = { name: 'testuser', key: 'testkey' };
      component.securityKeyClicked();
      expect(mockAuthService.checkUser).toHaveBeenCalledWith({ name: 'testuser', key: 'testkey' });
    });

    it('should set authenticationChecksCompleted to true after delay on success', fakeAsync(() => {
      mockAuthService.checkUser.and.returnValue(Promise.resolve(true));
      component.securityKeyClicked();
      tick(); // resolve the promise
      tick(1000); // resolve the setTimeout
      expect(component.authenticationChecksCompleted).toBeTrue();
    }));

    it('should reset authenticationInput and user on failure', fakeAsync(() => {
      mockAuthService.checkUser.and.returnValue(Promise.resolve(false));
      component.user = { name: 'testuser', key: 'testkey' };
      component.authenticationInput = { username: true, key: false };
      component.securityKeyClicked();
      tick(); // resolve the promise
      expect(component.authenticationInput).toEqual({ username: false, key: false });
      expect(component.user).toEqual({ name: '', key: '' });
    }));
  });
});
