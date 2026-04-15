/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';

import { AuthService } from './auth.service';
import { apiUrl } from '../../consts';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialise userSubject with unauthenticated state', () => {
    const user = service.userSubject.getValue();
    expect(user.authenticated).toBeFalse();
    expect(user.token).toBeUndefined();
  });

  describe('checkUser', () => {
    it('should return true and update user on successful auth', fakeAsync(() => {
      let result: boolean | undefined;

      service.checkUser({ name: 'test', key: '123' }).then(r => result = r);

      const req = httpMock.expectOne(`${apiUrl}/auth/user`);
      expect(req.request.method).toBe('POST');
      req.flush({ token: 'abc123' });

      tick(); // resolve promise
      expect(result).toBeTrue();

      tick(2000); // resolve setTimeout

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeTrue();
    }));

    it('should return false when server returns falsy response', fakeAsync(() => {
      let result: boolean | undefined;

      service.checkUser({ name: 'test', key: 'wrong' }).then(r => result = r);

      const req = httpMock.expectOne(`${apiUrl}/auth/user`);
      req.flush(null);

      tick();
      expect(result).toBeFalse();

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeFalse();
    }));

    it('should return false on HTTP error', fakeAsync(() => {
      let result: boolean | undefined;

      service.checkUser({ name: 'test', key: '123' }).then(r => result = r);

      const req = httpMock.expectOne(`${apiUrl}/auth/user`);
      req.error(new ProgressEvent('error'));

      tick();
      expect(result).toBeFalse();

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeFalse();
    }));
  });

  describe('checkSession', () => {
    it('should return true and update authenticated state on success', fakeAsync(() => {
      let result: boolean | undefined;

      service.checkSession().then(r => result = r);

      const req = httpMock.expectOne(`${apiUrl}/hello`);
      expect(req.request.method).toBe('GET');
      req.flush('hello');

      tick();

      const roleReq = httpMock.expectOne(`${apiUrl}/auth/role`);
      expect(roleReq.request.method).toBe('GET');
      roleReq.flush({ role: 'test' });

      tick();

      expect(result).toBeTrue();

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeTrue();
      expect(user.role).toBe('test');
    }));

    it('should return false on HTTP error', fakeAsync(() => {
      let result: boolean | undefined;

      service.checkSession().then(r => result = r);

      const req = httpMock.expectOne(`${apiUrl}/hello`);
      req.error(new ProgressEvent('error'));

      tick();

      expect(result).toBeFalse();

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeFalse();
    }));
  });

  describe('logout', () => {
    it('should reset authenticated state after successful logout request', fakeAsync(() => {
      // Set authenticated state first
      const currentUser = service.userSubject.getValue();
      currentUser.authenticated = true;
      service.userSubject.next(currentUser);

      service.logout();

      const req = httpMock.expectOne(`${apiUrl}/auth/logout`);
      expect(req.request.method).toBe('POST');
      expect(req.request.withCredentials).toBeTrue();

      req.flush({});

      tick();

      const user = service.userSubject.getValue();
      expect(user.authenticated).toBeFalse();
    }));
  });
});