/* eslint-disable @typescript-eslint/no-explicit-any */
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

import { DataService } from './data-service.service';
import { AuthService } from '../auth/auth.service';
import { apiUrl } from '../../consts';

describe('DataServiceService', () => {
  let service: DataService;
  let httpMock: HttpTestingController;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let userSubject: BehaviorSubject<any>;

  beforeEach(() => {
    userSubject = new BehaviorSubject<any>({ authenticated: false, token: undefined });
    mockAuthService = jasmine.createSpyObj('AuthService', ['getToken'], {
      user$: userSubject.asObservable()
    });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: mockAuthService }
      ]
    });

    service = TestBed.inject(DataService);
    httpMock = TestBed.inject(HttpTestingController);

    // Flush the initial loadFriendlyData and loadAdversaryData requests from constructor
    const friendlyReq = httpMock.expectOne(`${apiUrl}/friendly`);
    friendlyReq.flush([{ id: 1, score: 0.5, manpower: 100, latitude: 51.0, longitude: -1.5 }]);

    const adversaryReq = httpMock.expectOne(`${apiUrl}/adversary`);
    adversaryReq.flush([{ id: 10, manpower: 200, latitude: 51.0, longitude: -1.5 }]);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should load friendly data on construction', fakeAsync(() => {
    let data: any;
    service.friendlyData$.subscribe(d => data = d);
    tick();
    expect(data).toBeTruthy();
    expect(data.length).toBe(1);
    expect(data[0].id).toBe(1);
  }));

  it('should load adversary data on construction', fakeAsync(() => {
    let data: any;
    service.adversaryData$.subscribe(d => data = d);
    tick();
    expect(data).toBeTruthy();
    expect(data.length).toBe(1);
    expect(data[0].id).toBe(10);
  }));

  describe('addFriendlyData', () => {
    it('should POST to the friendly endpoint with correct body', fakeAsync(() => {
      const lngLat = { lat: 51.0, lng: -1.5 } as any;
      service.addFriendlyData(100, lngLat);

      const req = httpMock.expectOne(`${apiUrl}/friendly`);
      expect(req.request.method).toBe('POST');

      const body = JSON.parse(req.request.body);
      expect(body.manpower).toBe(100);
      expect(body.latitude).toBe(51.0);
      expect(body.longitude).toBe(-1.5);

      req.flush(42); // return an id
      tick();
    }));
  });

  describe('addAdversaryData', () => {
    it('should POST to the adversary endpoint with correct body', fakeAsync(() => {
      const lngLat = { lat: 52.0, lng: -2.0 } as any;
      service.addAdversaryData(200, lngLat);

      const req = httpMock.expectOne(`${apiUrl}/adversary`);
      expect(req.request.method).toBe('POST');

      const body = JSON.parse(req.request.body);
      expect(body.manpower).toBe(200);
      expect(body.latitude).toBe(52.0);
      expect(body.longitude).toBe(-2.0);

      req.flush(43);
      tick();
    }));
  });

  describe('deleteFriendlyPos', () => {
    it('should send DELETE to the friendly endpoint with correct body', fakeAsync(() => {
      service.deleteFriendlyPos(1);

      const req = httpMock.expectOne(`${apiUrl}/friendly`);
      expect(req.request.method).toBe('DELETE');
      expect(req.request.body).toEqual({ id: 1 });

      req.flush(null);
      tick();

      let data: any;
      service.friendlyData$.subscribe(d => data = d);
      tick();
      // The item with id 1 should be removed
      const found = data.find((p: any) => p.id === 1);
      expect(found).toBeUndefined();
    }));
  });

  describe('deleteAdversaryPos', () => {
    it('should send DELETE to the adversary endpoint with correct body', fakeAsync(() => {
      service.deleteAdversaryPos(10);

      const req = httpMock.expectOne(`${apiUrl}/adversary`);
      expect(req.request.method).toBe('DELETE');
      expect(req.request.body).toEqual({ id: 10 });

      req.flush(null);
      tick();

      let data: any;
      service.adversaryData$.subscribe(d => data = d);
      tick();
      const found = data.find((p: any) => p.id === 10);
      expect(found).toBeUndefined();
    }));
  });
});
