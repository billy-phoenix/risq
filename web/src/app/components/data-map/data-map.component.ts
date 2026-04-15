/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, ElementRef, inject, ViewChild, OnInit, AfterViewInit, OnDestroy } from '@angular/core';
import { FilterSpecification, Map, MapMouseEvent, MapStyle, Marker, Popup, config } from '@maptiler/sdk';

import { maptilerKey } from '../../consts';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data/data-service.service';
import { FormsModule } from '@angular/forms';
import { GeoJson } from '../../interfaces/geojson';
import { DataPoint } from '../../interfaces/data-point';
import { AppService } from '../../services/app/app.service';
import { AuthService } from '../../services/auth/auth.service';
import { User } from '../../interfaces/user';

@Component({
  selector: 'app-data-map',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './data-map.component.html',
  styleUrl: './data-map.component.css'
})
export class DataMapComponent implements OnInit, AfterViewInit, OnDestroy {
  friendlyData: any;
  adversaryData: any;

  pageLoaded = false;
  map: Map | undefined;
  rangeValue = 1;

  isFriendlyDataDisplayed = true;
  isAdversaryDataDisplayed = true;

  newDataPopup: Popup | undefined;
  newDataLatLong: MapMouseEvent["lngLat"] | undefined
  newDataGroup: 'friendly' | 'adversary' = 'friendly'
  newDataUnitSize = 0;

  newDataMap: Map | undefined;
  newDataMarker: Marker | undefined;

  dataPointObj: DataPoint | undefined;
  dataPointMap: Map | undefined;
  dataPointMaker: Marker | undefined;

  private dataService = inject(DataService);
  private appService = inject(AppService);
  private authService = inject(AuthService);

  user: User = {}

  theme: 'light' | 'dark' = 'light';

  @ViewChild('dataMap')
  private mapContainer!: ElementRef<HTMLElement>;

  @ViewChild('newDataMap')
  private newDataMapContainer!: ElementRef<HTMLElement>;

  @ViewChild('dataPointMap')
  private dataPointMapContainer!: ElementRef<HTMLElement>;

  ngOnInit(): void {
    if (maptilerKey) {
      config.apiKey = maptilerKey;
    }

    this.authService.user$.subscribe(data => {
      this.user = data;
    });

    this.appService.appTheme$.subscribe(theme => {
      this.theme = theme;
    });

    this.dataService.friendlyData$.subscribe(data => {
      if (data !== null) {
        const geoJson: GeoJson = {
          name: "Friendly_Data",
          type: "FeatureCollection",
          features: []
        }

        for (const pos of data) {
          geoJson.features.push({
            type: "Feature",
            properties: {
              score: pos.score,
              manpower: pos.manpower,
              id: pos.id
            },
            geometry: {
              type: "Point",
              coordinates: [
                pos.longitude,
                pos.latitude
              ]
            }
          });
        }

        this.friendlyData = geoJson;

        this.map?.removeLayer('friendly_data_point');

        this.map?.removeSource('friendly_data_source');

        this.map?.addSource('friendly_data_source', {
          type: 'geojson',
          data: this.friendlyData,
        });

        this.addFriendlyDataToMap();
      }
    });

    this.dataService.adversaryData$.subscribe(data => {
      if (data !== null) {
        const geoJson: GeoJson = {
          name: "Adversary_Data",
          type: "FeatureCollection",
          features: []
        }

        for (const pos of data) {
          geoJson.features.push({
            type: "Feature",
            properties: {
              score: undefined,
              manpower: pos.manpower,
              id: pos.id
            },
            geometry: {
              type: "Point",
              coordinates: [
                pos.longitude,
                pos.latitude
              ]
            }
          });
        }

        this.adversaryData = geoJson;

        this.map?.removeLayer('adversary_data_point');

        this.map?.removeSource('adversary_data_source');

        this.map?.addSource('adversary_data_source', {
          type: 'geojson',
          data: this.adversaryData,
        });

        this.addAdversaryDataToMap();
      }
    })
  }

  ngAfterViewInit() {
    const initialState = { lng: -1.8691723, lat: 51.2267233, zoom: 12 };
    // 51.2267233,-1.8691723 FRIENDLY DATA CENTRE
    // 51.189575, -1.842226 ADVERSARY DATA CENTRE

    this.map = new Map({
      container: this.mapContainer.nativeElement,
      style: MapStyle.STREETS,
      center: [initialState.lng, initialState.lat],
      zoom: initialState.zoom,
      terrain: true,
      terrainControl: true
    });

    this.newDataMap = new Map({
      container: this.newDataMapContainer.nativeElement,
      style: MapStyle.STREETS,
      zoom: 14
    });

    this.newDataMap.scrollZoom.disable();

    this.dataPointMap = new Map({
      container: this.dataPointMapContainer.nativeElement,
      style: MapStyle.STREETS,
      zoom: 14
    });

    this.dataPointMap.scrollZoom.disable();

    this.map.on('load', async () => {
      if (this.map !== undefined) {
        this.addMapSources()
        this.addFriendlyDataToMap()
        this.addAdversaryDataToMap()
      }
    });
    
    if (this.user.role !== 'viewer') {
      this.map.on('click', (e: MapMouseEvent) => {
        if (this.map !== undefined) {
          const features = this.map.queryRenderedFeatures(e.point, { layers: ['friendly_data_point', 'adversary_data_point'] });

          if (features.length === 0) {
            if (this.newDataPopup !== undefined) {
              this.newDataPopup.remove();
            }

            this.newDataPopup = new Popup({ closeOnClick: false })
              .setLngLat(e.lngLat)
              .setHTML('<button class="btn" id="addDataButton">Add Data</button>')
              .addTo(this.map);

            this.newDataLatLong = e.lngLat;

            const addButton = document.getElementById('addDataButton');
            if (addButton) {
              addButton.addEventListener('click', () => this.showNewDataModal());
            }
          }
        }
      });
    }

    this.map.on('click', 'friendly_data_point', (e) => {
      if (this.newDataPopup !== undefined) {
        this.newDataPopup.remove();
      }

      const features = e.features;
      if (features && features.length > 0) {
        const feature = features[0];

        const score = feature.properties['score'];
        const manpower = feature.properties['manpower'];
        const id = feature.properties['id'];
        const coordinates = feature.geometry['coordinates'];

        const dataPoint: DataPoint = {
          category: 'Friendly',
          id,
          score,
          manpower,
          lngLat: coordinates,
        }

        this.dataPointObj = dataPoint

        this.showDataPointModal()
      }
    });

    this.map.on('click', 'adversary_data_point', (e) => {
      if (this.newDataPopup !== undefined) {
        this.newDataPopup.remove();
      }

      const features = e.features;
      if (features && features.length > 0) {
        const feature = features[0];

        const score = undefined;
        const manpower = feature.properties['manpower'];
        const id = feature.properties['id'];
        const coordinates = feature.geometry['coordinates'];

        const dataPoint: DataPoint = {
          category: 'Adversary',
          id,
          score,
          manpower,
          lngLat: coordinates,
        }

        this.dataPointObj = dataPoint

        this.showDataPointModal()
      }
    });

    setTimeout(() => {
      this.pageLoaded = true;
    }, 1000)
  }

  addMapSources() {
    if (this.map !== undefined) {
      this.map.addSource('friendly_data_source', {
        'type': 'geojson',
        'data': this.friendlyData,
      });

      this.map.addSource('adversary_data_source', {
        'type': 'geojson',
        'data': this.adversaryData,
      });
    }
  }

  addFriendlyDataToMap() {
    if (this.map !== undefined) {
      this.map.addLayer({
        'id': 'friendly_data_point',
        'type': 'circle',
        'source': 'friendly_data_source',
        'minzoom': 0,
        'paint': {
          'circle-pitch-alignment': "map",
          // Size circle radius by earthquake magnitude and zoom level
          'circle-radius': ['interpolate', ['linear'], ['zoom'],
            4, ['interpolate', ['linear'], ['get', 'score'], 0, 0.01, 1, 0.1],
            8, ['interpolate', ['linear'], ['get', 'score'], 0, 1, 1, 4],
            16, ['interpolate', ['linear'], ['get', 'score'], 0, 5, 1, 50]
          ],
          // Color circle by earthquake magnitude
          'circle-color': ['interpolate', ['linear'], ['get', 'score'],
            0, "rgba(255, 255, 0, 0)",
            0.5, "rgba(255, 255, 0, 1)",
            0.7, "rgba(255, 162, 0, 1)",
            0.9, "rgba(255, 0, 0, 1)",
          ],
          // Transition from heatmap to circle layer by zoom level
          'circle-opacity': ['interpolate', ['linear'], ['zoom'],
            3, 0,
            5, 0.3,
            8, 0.8,
          ]
        }
      });
    }
  }

  removeFriendlyDataFromMap() {
    this.map?.removeLayer('friendly_data_point')
  }

  addAdversaryDataToMap() {
    if (this.map !== undefined) {
      this.map.addLayer({
        'id': 'adversary_data_point',
        'type': 'circle',
        'source': 'adversary_data_source',
        'minzoom': 0,
        'paint': {
          'circle-pitch-alignment': 'map',

          // Circle size changes with zoom and manpower
          'circle-radius': [
            'interpolate', ['linear'], ['zoom'],
            4, [
              'interpolate', ['linear'], ['get', 'manpower'],
              0, 0.01,
              25, 0.02,
              50, 0.03,
              100, 0.5,
              250, 0.75,
              500, 0.1
            ],
            8, [
              'interpolate', ['linear'], ['get', 'manpower'],
              0, 0.5,
              25, 0.75,
              50, 1,
              100, 1.25,
              250, 1.5,
              500, 2
            ],
            16, [
              'interpolate', ['linear'], ['get', 'manpower'],
              0, 5,
              25, 7.5,
              50, 10,
              100, 15,
              250, 25,
              500, 30
            ]
          ],

          // Circle color is solid black
          'circle-color': 'rgba(0, 0, 0, 1)',
          // Circle opacity fades in with zoom level
          'circle-opacity': [
            'interpolate', ['linear'], ['zoom'],
            3, 0,
            5, 0.3,
            8, 0.8
          ]
        }
      });
    }
  }

  removeAdversaryDataFromMap() {
    this.map?.removeLayer('adversary_data_point')
  }

  filterMapByValue() {
    if (this.map !== undefined) {
      const min = parseFloat((1 - this.rangeValue).toFixed(2));
      const filters: FilterSpecification = [
        'all',
        ['>=', 'score', min],
        ['<=', 'score', 1]
      ];

      this.map.setFilter('friendly_data_point', filters);
    }
  }

  showNewDataModal() {
    if (this.newDataLatLong !== undefined && this.newDataMap !== undefined) {
      if (this.newDataMarker !== undefined) {
        this.newDataMarker.remove()
      }

      this.newDataMarker = new Marker()
        .setLngLat(this.newDataLatLong)
        .addTo(this.newDataMap);

      const center = this.newDataLatLong

      center.lat += 0.005
      center.lng -= 0.001

      this.newDataMap.setCenter(center)

      const dialog = document.querySelector('#new_data_modal') as HTMLDialogElement
      dialog.showModal()
    }
  }

  setDataGroup(group: 'friendly' | 'adversary') {
    this.newDataGroup = group;
  }

  addDataByMap() {
    if (this.newDataGroup === 'friendly' && this.newDataLatLong && this.newDataUnitSize >= 1) {
      this.dataService.addFriendlyData(this.newDataUnitSize, this.newDataLatLong)

      this.newDataPopup?.remove()

      this.newDataUnitSize = 0
    } else if (this.newDataLatLong && this.newDataUnitSize >= 1) {
      this.dataService.addAdversaryData(this.newDataUnitSize, this.newDataLatLong)

      this.newDataPopup?.remove()

      this.newDataUnitSize = 0
    }
  }

  showDataPointModal() {
    if (this.dataPointMaker !== undefined) {
      this.dataPointMaker.remove()
    }

    if (this.dataPointMap) {
      this.dataPointMaker = new Marker()
        .setLngLat([this.dataPointObj?.lngLat[0], this.dataPointObj?.lngLat[1]])
        .addTo(this.dataPointMap);

      const center = this.dataPointObj?.lngLat

      if (center) {
        center[1] += 0.005
        center[0] -= 0.001

        this.dataPointMap.setCenter(center)

        const dialog = document.querySelector('#data_point_modal') as HTMLDialogElement
        dialog.showModal()
      }
    }
  }

  deletePosition() {
    if (this.dataPointObj) {
      if (this.dataPointObj?.category === 'Friendly') {
        this.dataService.deleteFriendlyPos(this.dataPointObj.id)
      } else {
        this.dataService.deleteAdversaryPos(this.dataPointObj.id)
      }
    }
  }

  ngOnDestroy() {
    this.map?.remove();
  }
}

