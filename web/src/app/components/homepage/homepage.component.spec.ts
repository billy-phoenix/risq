/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

import { HomepageComponent } from './homepage.component';
import { DataService } from '../../services/data/data-service.service';

describe('HomepageComponent', () => {
  let component: HomepageComponent;
  let fixture: ComponentFixture<HomepageComponent>;
  let friendlySubject: BehaviorSubject<any>;
  let adversarySubject: BehaviorSubject<any>;

  beforeEach(async () => {
    friendlySubject = new BehaviorSubject<any>([]);
    adversarySubject = new BehaviorSubject<any>([]);

    const mockDataService = {
      friendlyData$: friendlySubject.asObservable(),
      adversaryData$: adversarySubject.asObservable()
    };

    await TestBed.configureTestingModule({
      imports: [HomepageComponent],
      providers: [
        provideHttpClient(),
        { provide: DataService, useValue: mockDataService }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(HomepageComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise pageLoaded as false', () => {
    expect(component.pageLoaded).toBeFalse();
  });

  it('should initialise friendlyDataOveriew with zeroed values', () => {
    expect(component.friendlyDataOveriew).toEqual({
      numOfEntires: 0,
      averageRiskScore: 0,
      total: 0
    });
  });

  it('should initialise adversaryDataOverview with zeroed values', () => {
    expect(component.adversaryDataOverview).toEqual({
      numOfEntires: 0,
      total: 0
    });
  });

  describe('ngOnInit', () => {
    beforeEach(() => {
      component.ngOnInit();
    });

    it('should compute friendly data overview from emitted data', () => {
      friendlySubject.next([
        { score: 0.8, manpower: 100 },
        { score: 0.6, manpower: 200 }
      ]);

      expect(component.friendlyDataOveriew.numOfEntires).toBe(2);
      expect(component.friendlyDataOveriew.averageRiskScore).toBe(0.7);
      expect(component.friendlyDataOveriew.total).toBe(300);
    });

    it('should compute adversary data overview from emitted data', () => {
      adversarySubject.next([
        { manpower: 150 },
        { manpower: 350 }
      ]);

      expect(component.adversaryDataOverview.numOfEntires).toBe(2);
      expect(component.adversaryDataOverview.total).toBe(500);
    });

    it('should handle single-item friendly data correctly', () => {
      friendlySubject.next([{ score: 0.5, manpower: 50 }]);

      expect(component.friendlyDataOveriew.numOfEntires).toBe(1);
      expect(component.friendlyDataOveriew.averageRiskScore).toBe(0.5);
      expect(component.friendlyDataOveriew.total).toBe(50);
    });
  });

  describe('ngOnDestroy', () => {
    it('should call map.remove if map exists', () => {
      const mockMap = jasmine.createSpyObj('Map', ['remove']);
      component.map = mockMap;
      component.ngOnDestroy();
      expect(mockMap.remove).toHaveBeenCalled();
    });

    it('should not throw if map is undefined', () => {
      component.map = undefined;
      expect(() => component.ngOnDestroy()).not.toThrow();
    });
  });
});
