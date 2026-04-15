/* eslint-disable @typescript-eslint/no-explicit-any */
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';

import { DataTableComponent } from './data-table.component';
import { DataService } from '../../services/data/data-service.service';

describe('DataTableComponent', () => {
  let component: DataTableComponent;
  let fixture: ComponentFixture<DataTableComponent>;
  let mockDataService: jasmine.SpyObj<DataService> & {
    friendlyData$: any;
    adversaryData$: any;
  };
  let friendlySubject: BehaviorSubject<any>;
  let adversarySubject: BehaviorSubject<any>;

  const sampleFriendlyData = [
    { id: 1, score: 0.8, manpower: 100, latitude: 51.0, longitude: -1.5 },
    { id: 2, score: 0.3, manpower: 250, latitude: 51.1, longitude: -1.6 },
    { id: 3, score: 0.6, manpower: 50, latitude: 51.2, longitude: -1.7 },
  ];

  const sampleAdversaryData = [
    { id: 10, manpower: 200, latitude: 51.0, longitude: -1.5 },
    { id: 11, manpower: 100, latitude: 51.1, longitude: -1.6 },
  ];

  beforeEach(async () => {
    friendlySubject = new BehaviorSubject<any>([]);
    adversarySubject = new BehaviorSubject<any>([]);

    mockDataService = jasmine.createSpyObj(
      'DataService',
      [
        'addFriendlyData',
        'addAdversaryData',
        'deleteFriendlyPos',
        'deleteAdversaryPos',
      ],
      {
        friendlyData$: friendlySubject.asObservable(),
        adversaryData$: adversarySubject.asObservable(),
      },
    );

    await TestBed.configureTestingModule({
      imports: [DataTableComponent],
      providers: [
        provideHttpClient(),
        { provide: DataService, useValue: mockDataService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DataTableComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialise with default values', () => {
    expect(component.currentPageDisplayed).toBe(1);
    expect(component.dataPerPage).toBe(10);
    expect(component.dataFiltered).toBeFalse();
    expect(component.dataDisplayed).toBe('friendly');
    expect(component.dataSorted).toBeFalse();
    expect(component.dataSortedOrder).toBe('asc');
    expect(component.dataPropertySorted).toBeUndefined();
  });

  describe('ngOnInit', () => {
    it('should populate friendlyData when data is emitted', () => {
      component.ngOnInit();
      friendlySubject.next(sampleFriendlyData);
      expect(component.friendlyData).toEqual(sampleFriendlyData);
    });

    it('should populate adversaryData when data is emitted', () => {
      component.ngOnInit();
      adversarySubject.next(sampleAdversaryData);
      expect(component.adversaryData).toEqual(sampleAdversaryData);
    });

    it('should not update data when dataSorted is true', () => {
      component.ngOnInit();
      friendlySubject.next(sampleFriendlyData);
      component.dataSorted = true;
      const newData = [
        { id: 99, score: 0.1, manpower: 10, latitude: 0, longitude: 0 },
      ];
      friendlySubject.next(newData);
      expect(component.friendlyData).toEqual(sampleFriendlyData);
    });

    it('should not update data when dataFiltered is true', () => {
      component.ngOnInit();
      friendlySubject.next(sampleFriendlyData);
      component.dataFiltered = true;
      const newData = [
        { id: 99, score: 0.1, manpower: 10, latitude: 0, longitude: 0 },
      ];
      friendlySubject.next(newData);
      expect(component.friendlyData).toEqual(sampleFriendlyData);
    });
  });

  describe('updateDisplayedData', () => {
    beforeEach(() => {
      component.friendlyData = sampleFriendlyData;
      component.adversaryData = sampleAdversaryData;
    });

    it('should switch to friendly display', () => {
      component.updateDisplayedData('friendly');
      expect(component.dataDisplayed).toBe('friendly');
      expect(component.currentPageDisplayed).toBe(1);
      expect(component.dataSorted).toBeFalse();
      expect(component.dataSortedOrder).toBe('asc');
      expect(component.dataPropertySorted).toBeUndefined();
    });

    it('should switch to adversary display', () => {
      component.updateDisplayedData('adversary');
      expect(component.dataDisplayed).toBe('adversary');
      expect(component.currentPageDisplayed).toBe(1);
    });
  });

  describe('checkData', () => {
    it('should set dataObjModal to the given data item', () => {
      const item = {
        category: 'Friendly',
        id: 1,
        score: 0.5,
        manpower: 100,
        lngLat: [0, 0],
      } as any;
      component.checkData(item);
      expect(component.dataObjModal).toBe(item);
    });
  });

  describe('deleteData', () => {
    it('should call deleteFriendlyPos when dataObjModal has a score', () => {
      component.dataObjModal = { id: 1, score: 0.5 };
      component.deleteData();
      expect(mockDataService.deleteFriendlyPos).toHaveBeenCalledWith(1);
    });

    it('should call deleteAdversaryPos when dataObjModal has no score', () => {
      component.dataObjModal = { id: 2, score: undefined };
      component.deleteData();
      expect(mockDataService.deleteAdversaryPos).toHaveBeenCalledWith(2);
    });

    it('should not call any delete method when dataObjModal is undefined', () => {
      component.dataObjModal = undefined;
      component.deleteData();
      expect(mockDataService.deleteFriendlyPos).not.toHaveBeenCalled();
      expect(mockDataService.deleteAdversaryPos).not.toHaveBeenCalled();
    });
  });

  describe('paginateFriendlyData', () => {
    it('should paginate friendly data into pages of dataPerPage', () => {
      component.friendlyData = Array.from({ length: 25 }, (_, i) => ({
        id: i,
      }));
      component.dataPerPage = 10;
      component.paginateFriendlyData();
      expect(component.friendlyDataPaginated.length).toBe(3);
      expect(component.friendlyDataPaginated[0].length).toBe(10);
      expect(component.friendlyDataPaginated[2].length).toBe(5);
    });

    it('should create a single page for data smaller than dataPerPage', () => {
      component.friendlyData = sampleFriendlyData;
      component.dataPerPage = 10;
      component.paginateFriendlyData();
      expect(component.friendlyDataPaginated.length).toBe(1);
      expect(component.friendlyDataPaginated[0].length).toBe(3);
    });
  });

  describe('paginateAdversaryData', () => {
    it('should paginate adversary data', () => {
      component.adversaryData = Array.from({ length: 15 }, (_, i) => ({
        id: i,
      }));
      component.dataPerPage = 10;
      component.paginateAdversaryData();
      expect(component.adversaryDataPaginated.length).toBe(2);
      expect(component.adversaryDataPaginated[0].length).toBe(10);
      expect(component.adversaryDataPaginated[1].length).toBe(5);
    });
  });

  describe('showNextPage', () => {
    beforeEach(() => {
      component.friendlyData = Array.from({ length: 25 }, (_, i) => ({
        id: i,
      }));
      component.paginateFriendlyData();
      component.dataDisplayed = 'friendly';
    });

    it('should increment currentPageDisplayed', () => {
      component.currentPageDisplayed = 1;
      component.showNextPage();
      expect(component.currentPageDisplayed).toBe(2);
    });

    it('should not increment past the last page', () => {
      component.currentPageDisplayed = component.friendlyDataPaginated.length;
      component.showNextPage();
      expect(component.currentPageDisplayed).toBe(
        component.friendlyDataPaginated.length,
      );
    });
  });

  describe('showPreviousPage', () => {
    it('should decrement currentPageDisplayed', () => {
      component.currentPageDisplayed = 3;
      component.showPreviousPage();
      expect(component.currentPageDisplayed).toBe(2);
    });

    it('should not decrement below 1', () => {
      component.currentPageDisplayed = 1;
      component.showPreviousPage();
      expect(component.currentPageDisplayed).toBe(1);
    });
  });

  describe('sortBySize', () => {
    beforeEach(() => {
      component.friendlyData = [...sampleFriendlyData];
      component.adversaryData = [...sampleAdversaryData];
      component.dataPerPage = 10;
    });

    it('should sort friendly data by manpower descending when order is asc', () => {
      component.dataDisplayed = 'friendly';
      component.dataSortedOrder = 'asc';
      component.sortBySize();
      expect(component.friendlyDataPaginated[0][0].manpower).toBe(250);
      expect(component.dataSorted).toBeTrue();
      expect(component.dataPropertySorted).toBe('size');
      expect(component.dataSortedOrder).toBe('desc');
    });

    it('should sort friendly data by manpower ascending when order is desc', () => {
      component.dataDisplayed = 'friendly';
      component.dataSortedOrder = 'desc';
      component.sortBySize();
      expect(component.friendlyDataPaginated[0][0].manpower).toBe(50);
      expect(component.dataSortedOrder).toBe('asc');
    });

    it('should sort adversary data by manpower descending when order is asc', () => {
      component.dataDisplayed = 'adversary';
      component.dataSortedOrder = 'asc';
      component.sortBySize();
      expect(component.adversaryDataPaginated[0][0].manpower).toBe(200);
      expect(component.dataSorted).toBeTrue();
    });

    it('should not sort when data is filtered', () => {
      component.dataFiltered = true;
      component.dataDisplayed = 'friendly';
      component.sortBySize();
      expect(component.dataSorted).toBeFalse();
    });
  });

  describe('sortByRisk', () => {
    beforeEach(() => {
      component.friendlyData = [...sampleFriendlyData];
      component.dataPerPage = 10;
    });

    it('should sort friendly data by score descending when order is asc', () => {
      component.dataSortedOrder = 'asc';
      component.sortByRisk();
      expect(component.friendlyDataPaginated[0][0].score).toBe(0.8);
      expect(component.dataSorted).toBeTrue();
      expect(component.dataPropertySorted).toBe('score');
      expect(component.dataSortedOrder).toBe('desc');
    });

    it('should sort friendly data by score ascending when order is desc', () => {
      component.dataSortedOrder = 'desc';
      component.sortByRisk();
      expect(component.friendlyDataPaginated[0][0].score).toBe(0.3);
      expect(component.dataSortedOrder).toBe('asc');
    });

    it('should not sort when data is filtered', () => {
      component.dataFiltered = true;
      component.sortByRisk();
      expect(component.dataSorted).toBeFalse();
    });
  });

  describe('resetSorting', () => {
    beforeEach(() => {
      component.friendlyData = sampleFriendlyData;
      component.adversaryData = sampleAdversaryData;
    });

    it('should reset sorting state for friendly display', () => {
      component.dataDisplayed = 'friendly';
      component.dataSorted = true;
      component.dataSortedOrder = 'desc';
      component.dataPropertySorted = 'size';
      component.resetSorting();
      expect(component.dataSorted).toBeFalse();
      expect(component.dataSortedOrder).toBe('asc');
      expect(component.dataPropertySorted).toBeUndefined();
    });

    it('should reset sorting state for adversary display', () => {
      component.dataDisplayed = 'adversary';
      component.dataSorted = true;
      component.resetSorting();
      expect(component.dataSorted).toBeFalse();
    });
  });

  describe('filterData', () => {
    beforeEach(() => {
      component.friendlyData = sampleFriendlyData;
      component.adversaryData = sampleAdversaryData;
      component.dataPerPage = 10;
    });

    it('should filter friendly data by score and manpower', () => {
      component.dataDisplayed = 'friendly';
      component.dataRiskScoreRangeValue = 0.5; // minScore = 0.5
      component.dataSizeRangeValue = 900; // minSize = 100
      component.filterData();
      expect(component.dataFiltered).toBeTrue();
      // Only items with score > 0.5 and manpower > 100 pass
      const allFiltered = component.friendlyDataPaginated.flat();
      for (const item of allFiltered) {
        expect(item.score).toBeGreaterThan(0.5);
        expect(item.manpower).toBeGreaterThan(100);
      }
    });

    it('should filter adversary data by manpower only', () => {
      component.dataDisplayed = 'adversary';
      component.dataSizeRangeValue = 900; // minSize = 100
      component.filterData();
      expect(component.dataFiltered).toBeTrue();
      const allFiltered = component.adversaryDataPaginated.flat();
      for (const item of allFiltered) {
        expect(item.manpower).toBeGreaterThan(100);
      }
    });

    it('should call clearFiltering when friendly filters are at minimum', () => {
      component.dataDisplayed = 'friendly';
      component.dataRiskScoreRangeValue = 1;
      component.dataSizeRangeValue = 1000;
      spyOn(component, 'clearFiltering');
      component.filterData();
      expect(component.clearFiltering).toHaveBeenCalled();
    });

    it('should call clearFiltering when adversary size filter is at minimum', () => {
      component.dataDisplayed = 'adversary';
      component.dataSizeRangeValue = 1000;
      spyOn(component, 'clearFiltering');
      component.filterData();
      expect(component.clearFiltering).toHaveBeenCalled();
    });
  });

  describe('clearFiltering', () => {
    it('should reset filter state and re-paginate friendly data', () => {
      component.friendlyData = sampleFriendlyData;
      component.dataDisplayed = 'friendly';
      component.dataFiltered = true;
      component.dataRiskScoreRangeValue = 0.5;
      component.dataSizeRangeValue = 500;
      component.clearFiltering();
      expect(component.dataFiltered).toBeFalse();
      expect(component.dataRiskScoreRangeValue).toBe(1);
      expect(component.dataSizeRangeValue).toBe(1000);
      expect(component.friendlyDataPaginated.length).toBeGreaterThan(0);
    });

    it('should re-paginate adversary data when displaying adversary', () => {
      component.adversaryData = sampleAdversaryData;
      component.dataDisplayed = 'adversary';
      component.clearFiltering();
      expect(component.adversaryDataPaginated.length).toBeGreaterThan(0);
    });
  });

  describe('setDataGroup', () => {
    it('should set newDataObj.group to friendly', () => {
      component.setDataGroup('friendly');
      expect(component.newDataObj.group).toBe('friendly');
    });

    it('should set newDataObj.group to adversary', () => {
      component.setDataGroup('adversary');
      expect(component.newDataObj.group).toBe('adversary');
    });
  });

  describe('addData', () => {
    it('should call addFriendlyData for friendly group and reset newDataObj', () => {
      component.newDataObj = {
        group: 'friendly',
        size: 50,
        lat: 51.0,
        lng: -1.5,
      };
      component.addData();
      expect(mockDataService.addFriendlyData).toHaveBeenCalledWith(
        50,
        jasmine.any(Object),
      );
      expect(component.newDataObj.size).toBe(1);
      expect(component.newDataObj.lat).toBe(0);
    });

    it('should call addAdversaryData for adversary group and reset newDataObj', () => {
      component.newDataObj = {
        group: 'adversary',
        size: 30,
        lat: 51.0,
        lng: -1.5,
      };
      component.addData();
      expect(mockDataService.addAdversaryData).toHaveBeenCalledWith(
        30,
        jasmine.any(Object),
      );
      expect(component.newDataObj.group).toBe('friendly');
    });
  });
});
