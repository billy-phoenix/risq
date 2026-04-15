/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed } from '@angular/core/testing';
import {
  HttpInterceptorFn,
  HttpRequest,
  HttpHandlerFn,
  HttpResponse,
  HttpHeaders,
  provideHttpClient,
} from '@angular/common/http';
import { of } from 'rxjs';

import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const interceptor: HttpInterceptorFn = (req, next) =>
    TestBed.runInInjectionContext(() => authInterceptor(req, next));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient()],
    });
  });

  it('should be created', () => {
    expect(interceptor).toBeTruthy();
  });

  it('should set withCredentials to true', (done) => {
    const req = new HttpRequest('GET', '/test');

    const next: HttpHandlerFn = (r) => {
      expect(r.withCredentials).toBeTrue();
      return of(new HttpResponse({ status: 200 }));
    };

    interceptor(req, next).subscribe(() => done());
  });

  it('should preserve existing headers', (done) => {
    const req = new HttpRequest('GET', '/test').clone({
      headers: new HttpHeaders({
        'Custom-Header': 'test-value',
      }),
    });

    const next: HttpHandlerFn = (r) => {
      expect(r.headers.get('Custom-Header')).toBe('test-value');
      expect(r.withCredentials).toBeTrue();
      return of(new HttpResponse({ status: 200 }));
    };

    interceptor(req, next).subscribe(() => done());
  });

  it('should preserve method and URL', (done) => {
    const req = new HttpRequest('POST', '/api/data', { key: 'value' });

    const next: HttpHandlerFn = (r) => {
      expect(r.method).toBe('POST');
      expect(r.url).toBe('/api/data');
      expect(r.withCredentials).toBeTrue();
      return of(new HttpResponse({ status: 200 }));
    };

    interceptor(req, next).subscribe(() => done());
  });

  it('should not mutate the original request instance', (done) => {
    const req = new HttpRequest('GET', '/immutable-test');

    const next: HttpHandlerFn = (r) => {
      expect(r).not.toBe(req);
      expect(req.withCredentials).toBeFalse();
      expect(r.withCredentials).toBeTrue();
      return of(new HttpResponse({ status: 200 }));
    };

    interceptor(req, next).subscribe(() => done());
  });
});