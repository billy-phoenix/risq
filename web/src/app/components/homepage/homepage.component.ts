import { Component, ElementRef, inject, ViewChild, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { Map, MapStyle, config } from '@maptiler/sdk';

import { maptilerKey } from '../../consts';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data/data-service.service';
import { AppService } from '../../services/app/app.service';

@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './homepage.component.html',
  styleUrl: './homepage.component.css'
})
export class HomepageComponent implements OnInit, AfterViewInit, OnDestroy {
  pageLoaded = false;
  map: Map | undefined;

  @ViewChild('homepageMap')
  private mapContainer!: ElementRef<HTMLElement>;

  friendlyDataOveriew = {
    numOfEntires: 0,
    averageRiskScore: 0,
    total: 0
  }

  adversaryDataOverview = {
    numOfEntires: 0,
    total: 0
  }

  private dataService = inject(DataService);
  private appService = inject(AppService);
  theme: 'light' | 'dark' = 'light';

  constructor() {
    this.appService.appTheme$.subscribe((theme) => {
      this.theme = theme;
    });
  }

  ngOnInit(): void {
    if (maptilerKey) {
      config.apiKey = maptilerKey;
    }

    this.dataService.friendlyData$.subscribe((data) => {
      let totalRisk = 0
      for (const obj of data) {
        totalRisk += obj.score
      }
      this.friendlyDataOveriew.averageRiskScore = Number((totalRisk / data.length).toFixed(2))

      let total = 0
      for (const obj of data) {
        total += obj.manpower
      }
      this.friendlyDataOveriew.total = total

      this.friendlyDataOveriew.numOfEntires = data.length
    });


    this.dataService.adversaryData$.subscribe((data) => {
      let total = 0
      for (const obj of data) {
        total += obj.manpower
      }
      this.adversaryDataOverview.total = total

      this.adversaryDataOverview.numOfEntires = data.length
    })
  }

  ngAfterViewInit() {
    const initialState = { lng: 0, lat: 25, zoom: 1 };

    this.map = new Map({
      container: this.mapContainer.nativeElement,
      style: MapStyle.STREETS,
      center: [initialState.lng, initialState.lat],
      zoom: initialState.zoom
    });

    this.map.scrollZoom.disable();

    setTimeout(() => {
      this.pageLoaded = true;
    }, 500)
  }

  ngOnDestroy() {
    this.map?.remove();
  }
}
