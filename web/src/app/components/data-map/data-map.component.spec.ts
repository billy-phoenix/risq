/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

import { DataMapComponent } from './data-map.component';
import { DataService } from '../../services/data/data-service.service';
import { LngLat } from '@maptiler/sdk';

describe('DataMapComponent', () => {
  let component: DataMapComponent;
  let fixture: ComponentFixture<DataMapComponent>;
  let mockDataService: jasmine.SpyObj<DataService> & {
    friendlyData$: any;
    adversaryData$: any;
  };
  let friendlySubject: BehaviorSubject<any>;
  let adversarySubject: BehaviorSubject<any>;

  beforeEach(async () => {
    friendlySubject = new BehaviorSubject<any>(null);
    adversarySubject = new BehaviorSubject<any>(null);

    mockDataService = jasmine.createSpyObj('DataService', [
      'addFriendlyData',
      'addAdversaryData',
      'deleteFriendlyPos',
      'deleteAdversaryPos'
    ], {
      friendlyData$: friendlySubject.asObservable(),
      adversaryData$: adversarySubject.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [DataMapComponent],
      providers: [
        provideHttpClient(),
        { provide: DataService, useValue: mockDataService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DataMapComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise with default values', () => {
    expect(component.pageLoaded).toBeFalse();
    expect(component.rangeValue).toBe(1);
    expect(component.isFriendlyDataDisplayed).toBeTrue();
    expect(component.isAdversaryDataDisplayed).toBeTrue();
    expect(component.newDataGroup).toBe('friendly');
    expect(component.newDataUnitSize).toBe(0);
  });

  describe('setDataGroup', () => {
    it('should set newDataGroup to "friendly"', () => {
      component.setDataGroup('friendly');
      expect(component.newDataGroup).toBe('friendly');
    });

    it('should set newDataGroup to "adversary"', () => {
      component.setDataGroup('adversary');
      expect(component.newDataGroup).toBe('adversary');
    });
  });

  describe('addMapSources', () => {
    it('should call map.addSource for both data sources when map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['addSource', 'remove']);
      component.map = mockMap as any;
      component.friendlyData = { type: 'FeatureCollection', features: [] };
      component.adversaryData = { type: 'FeatureCollection', features: [] };

      component.addMapSources();

      expect(mockMap.addSource).toHaveBeenCalledTimes(2);
      expect(mockMap.addSource).toHaveBeenCalledWith('friendly_data_source', jasmine.objectContaining({ type: 'geojson' }));
      expect(mockMap.addSource).toHaveBeenCalledWith('adversary_data_source', jasmine.objectContaining({ type: 'geojson' }));
    });

    it('should not throw when map is undefined', () => {
      component.map = undefined;
      expect(() => component.addMapSources()).not.toThrow();
    });
  });

  describe('addFriendlyDataToMap', () => {
    it('should call map.addLayer when map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['addLayer', 'remove']);
      component.map = mockMap as any;

      component.addFriendlyDataToMap();

      expect(mockMap.addLayer).toHaveBeenCalledWith(jasmine.objectContaining({
        id: 'friendly_data_point',
        type: 'circle',
        source: 'friendly_data_source'
      }));
    });

    it('should not throw when map is undefined', () => {
      component.map = undefined;
      expect(() => component.addFriendlyDataToMap()).not.toThrow();
    });
  });

  describe('removeFriendlyDataFromMap', () => {
    it('should call map.removeLayer with correct layer id', () => {
      const mockMap = jasmine.createSpyObj('Map', ['removeLayer', 'remove']);
      component.map = mockMap as any;

      component.removeFriendlyDataFromMap();

      expect(mockMap.removeLayer).toHaveBeenCalledWith('friendly_data_point');
    });
  });

  describe('addAdversaryDataToMap', () => {
    it('should call map.addLayer when map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['addLayer', 'remove']);
      component.map = mockMap as any;

      component.addAdversaryDataToMap();

      expect(mockMap.addLayer).toHaveBeenCalledWith(jasmine.objectContaining({
        id: 'adversary_data_point',
        type: 'circle',
        source: 'adversary_data_source'
      }));
    });

    it('should not throw when map is undefined', () => {
      component.map = undefined;
      expect(() => component.addAdversaryDataToMap()).not.toThrow();
    });
  });

  describe('removeAdversaryDataFromMap', () => {
    it('should call map.removeLayer with correct layer id', () => {
      const mockMap = jasmine.createSpyObj('Map', ['removeLayer', 'remove']);
      component.map = mockMap as any;

      component.removeAdversaryDataFromMap();

      expect(mockMap.removeLayer).toHaveBeenCalledWith('adversary_data_point');
    });
  });

  describe('filterMapByValue', () => {
    it('should call map.setFilter with correct filter when map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['setFilter', 'remove']);
      component.map = mockMap as any;
      component.rangeValue = 0.5;

      component.filterMapByValue();

      expect(mockMap.setFilter).toHaveBeenCalledWith('friendly_data_point', [
        'all',
        ['>=', 'score', 0.5],
        ['<=', 'score', 1]
      ]);
    });

    it('should not throw when map is undefined', () => {
      component.map = undefined;
      expect(() => component.filterMapByValue()).not.toThrow();
    });
  });

  describe('addDataByMap', () => {
    it('should call dataService.addFriendlyData for friendly group with valid data', () => {
      component.newDataGroup = 'friendly';
      component.newDataLatLong = { lat: 51.0, lng: -1.5 } as LngLat;
      component.newDataUnitSize = 10;

      component.addDataByMap();

      expect(mockDataService.addFriendlyData).toHaveBeenCalledWith(10, component.newDataLatLong);
      expect(component.newDataUnitSize).toBe(0);
    });

    it('should call dataService.addAdversaryData for adversary group with valid data', () => {
      component.newDataGroup = 'adversary';
      component.newDataLatLong = { lat: 51.0, lng: -1.5 } as LngLat;
      component.newDataUnitSize = 20;

      component.addDataByMap();

      expect(mockDataService.addAdversaryData).toHaveBeenCalledWith(20, component.newDataLatLong);
      expect(component.newDataUnitSize).toBe(0);
    });

    it('should not call dataService if newDataUnitSize is less than 1', () => {
      component.newDataGroup = 'friendly';
      component.newDataLatLong = { lat: 51.0, lng: -1.5 } as any;
      component.newDataUnitSize = 0;

      component.addDataByMap();

      expect(mockDataService.addFriendlyData).not.toHaveBeenCalled();
    });

    it('should not call dataService if newDataLatLong is undefined', () => {
      component.newDataGroup = 'friendly';
      component.newDataLatLong = undefined;
      component.newDataUnitSize = 10;

      component.addDataByMap();

      expect(mockDataService.addFriendlyData).not.toHaveBeenCalled();
    });
  });

  describe('deletePosition', () => {
    it('should call deleteFriendlyPos for a Friendly data point', () => {
      component.dataPointObj = {
        category: 'Friendly', id: 1, score: 0.8, manpower: 100, lngLat: [0, 0] as any
      };

      component.deletePosition();

      expect(mockDataService.deleteFriendlyPos).toHaveBeenCalledWith(1);
    });

    it('should call deleteAdversaryPos for an Adversary data point', () => {
      component.dataPointObj = {
        category: 'Adversary', id: 2, score: undefined, manpower: 50, lngLat: [0, 0] as any
      };

      component.deletePosition();

      expect(mockDataService.deleteAdversaryPos).toHaveBeenCalledWith(2);
    });

    it('should not call any delete method if dataPointObj is undefined', () => {
      component.dataPointObj = undefined;

      component.deletePosition();

      expect(mockDataService.deleteFriendlyPos).not.toHaveBeenCalled();
      expect(mockDataService.deleteAdversaryPos).not.toHaveBeenCalled();
    });
  });

  describe('ngOnDestroy', () => {
    it('should call map.remove if map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['remove']);
      component.map = mockMap as any;
      component.ngOnDestroy();
      expect(mockMap.remove).toHaveBeenCalled();
    });

    it('should not throw if map is undefined', () => {
      component.map = undefined;
      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });
});