/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { BehaviorSubject, filter, firstValueFrom, Observable, take } from 'rxjs';
import { apiUrl, wsUrl } from '../../consts';
import { LngLat } from 'maplibre-gl';
import { DataPoint } from '../../interfaces/data-point';
import { AuthService } from '../auth/auth.service';

@Injectable({
  providedIn: 'root',
})
export class DataService {
  private friendlyDataSubject = new BehaviorSubject<any>(null);
  public friendlyData$: Observable<any> =
    this.friendlyDataSubject.asObservable();

  private adversaryDataSubject = new BehaviorSubject<any>(null);
  public adversaryData$: Observable<any> =
  this.adversaryDataSubject.asObservable();

  private httpClient = inject(HttpClient);
  private authService = inject(AuthService);
  constructor() {
    this.loadFriendlyData();
    this.loadAdversaryData();

    this.authService.user$.pipe(
      filter((user: any) => user?.authenticated === true),
      take(1)
    ).subscribe(() => {
      this.openFriendlyWs();
      this.openAdversaryWs();
    });
  }

  private async loadFriendlyData(): Promise<void> {
    try {
      this.httpClient.get(`${apiUrl}/friendly`).subscribe((res) => {
        this.friendlyDataSubject.next(res);
      });
    } catch (error) {
      console.error('Error loading data:', error);
      this.friendlyDataSubject.error(error);
    }
  }

  openFriendlyWs() {
    const socket = new WebSocket(`${wsUrl}/friendly/ws`);

    socket.onopen = () => {
      console.log('Connected to WebSocket server');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.friendlyDataSubject.next(data);
      } catch (error) {
        console.error('Error parsing web socket data:', error);
        this.friendlyDataSubject.error(error);
      }
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onclose = () => {
      console.log('Disconnected from WebSocket server');
    };
  }

  private async loadAdversaryData(): Promise<void> {
    try {
      this.httpClient.get(`${apiUrl}/adversary`).subscribe((res) => {
        this.adversaryDataSubject.next(res);
      });
    } catch (error) {
      console.error('Error loading data:', error);
      this.adversaryDataSubject.error(error);
    }
  }

  openAdversaryWs() {
    const socket = new WebSocket(`${wsUrl}/adversary/ws`);

    socket.onopen = () => {
      console.log('Connected to WebSocket server');
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        this.adversaryDataSubject.next(data);
      } catch (error) {
        console.error('Error parsing web socket data:', error);
        this.adversaryDataSubject.error(error);
      }
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onclose = () => {
      console.log('Disconnected from WebSocket server');
    };
  }

  addFriendlyData(manpower: number, latLng: LngLat) {
    const body = {
      manpower,
      latitude: latLng.lat,
      longitude: latLng.lng,
    };

    this.httpClient
      .post(`${apiUrl}/friendly`, JSON.stringify(body))
      .subscribe(async (res) => {
        const newFriendlyPos = {
          id: res,
          score: 0.5,
          manpower,
          latitude: latLng.lat,
          longitude: latLng.lng,
        };

        return firstValueFrom(this.friendlyDataSubject).then(
          (currentFeatures) => {
            currentFeatures.push(newFriendlyPos);
            this.friendlyDataSubject.next(currentFeatures);
          }
        );
      });
  }

  addAdversaryData(manpower: number, latLng: LngLat) {
    const body = {
      manpower,
      latitude: latLng.lat,
      longitude: latLng.lng,
    };

    this.httpClient
      .post(`${apiUrl}/adversary`, JSON.stringify(body))
      .subscribe(async (res) => {
        const newAdversaryPos = {
          id: res,
          score: undefined,
          manpower,
          latitude: latLng.lat,
          longitude: latLng.lng,
        };

        return firstValueFrom(this.adversaryDataSubject).then(
          (currentFeatures) => {
            currentFeatures.push(newAdversaryPos);
            this.adversaryDataSubject.next(currentFeatures);
          }
        );
      });
  }

  deleteFriendlyPos(id: number) {
    const body = { id };

    this.httpClient
      .delete(`${apiUrl}/friendly`, { body: body })
      .subscribe(async () => {
        try {
          const friendlyPositions: DataPoint[] = await firstValueFrom(
            this.friendlyDataSubject
          );
          const index = friendlyPositions.findIndex((pos) => pos.id === id);

          if (index !== -1) {
            friendlyPositions.splice(index, 1);
          }
          this.friendlyDataSubject.next(friendlyPositions);
        } catch (error) {
          console.error('Error deleting friendly position:', error);
          this.adversaryDataSubject.error(error);
        }
      });
  }

  deleteAdversaryPos(id: number) {
    const body = { id };

    this.httpClient
      .delete(`${apiUrl}/adversary`, { body: body })
      .subscribe(async () => {
        try {
          const adversaryPositions: DataPoint[] = await firstValueFrom(
            this.adversaryDataSubject
          );
          const index = adversaryPositions.findIndex((pos) => pos.id === id);

          if (index !== -1) {
            adversaryPositions.splice(index, 1);
          }
          this.adversaryDataSubject.next(adversaryPositions);
        } catch (error) {
          console.error('Error deleting adversary position:', error);
          this.adversaryDataSubject.error(error);
        }
      });
  }
}
