/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, inject, OnInit } from '@angular/core';
import { DataService } from '../../services/data/data-service.service';
import { maptilerKey } from '../../consts';
import { config, LngLat } from '@maptiler/sdk';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataPoint } from '../../interfaces/data-point';
import { AuthService } from '../../services/auth/auth.service';
import { User } from '../../interfaces/user';

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.css',
})
export class DataTableComponent implements OnInit {
  friendlyData: any;
  adversaryData: any;

  friendlyDataPaginated: any[][] = [];
  adversaryDataPaginated: any[][] = [];

  currentPageDisplayed = 1;
  dataPerPage = 10;

  dataFiltered = false;
  dataRiskScoreRangeValue = 1;
  dataSizeRangeValue = 1000;

  dataDisplayed: 'friendly' | 'adversary' = 'friendly';

  dataObjModal: any = undefined;

  dataSorted = false;
  dataSortedOrder: 'asc' | 'desc' = 'asc';
  dataPropertySorted: 'size' | 'score' | undefined;

  newDataObj = {
    group: 'friendly',
    size: 1,
    lat: 0,
    lng: 0,
  };

  private dataService = inject(DataService);
  private authService = inject(AuthService);

  user: User = {}

  ngOnInit(): void {
    if (maptilerKey) {
      config.apiKey = maptilerKey;
    }

    this.authService.user$.subscribe(data => {
      this.user = data;
    });

    this.dataService.friendlyData$.subscribe((data) => {
      if (!this.dataSorted && !this.dataFiltered) {
        this.friendlyData = data;
        this.paginateFriendlyData();
      }
    });

    this.dataService.adversaryData$.subscribe((data) => {
      if (!this.dataSorted && !this.dataFiltered) {
        this.adversaryData = data;
        this.paginateAdversaryData();
      }
    });
  }

  updateDisplayedData(group: 'friendly' | 'adversary') {
    this.currentPageDisplayed = 1;
    this.dataDisplayed = group;
    this.dataSorted = false;
    this.dataSortedOrder = 'asc';
    this.dataPropertySorted = undefined;
    if (group === 'friendly') {
      this.paginateFriendlyData();
    } else {
      this.paginateAdversaryData();
    }
    this.clearFiltering();
  }

  checkData(dataItem: DataPoint) {
    this.dataObjModal = dataItem;
  }

  deleteData() {
    if (this.dataObjModal) {
      if (this.dataObjModal?.score) {
        this.dataService.deleteFriendlyPos(this.dataObjModal.id);
      } else {
        this.dataService.deleteAdversaryPos(this.dataObjModal.id);
      }
    }
  }

  paginateFriendlyData() {
    const updatedList: any[][] = [];
    for (let i = 0; i < this.friendlyData.length; i += this.dataPerPage) {
      updatedList.push(this.friendlyData.slice(i, i + this.dataPerPage));
    }
    if (this.friendlyDataPaginated !== updatedList) {
      this.friendlyDataPaginated = updatedList;
    }
  }

  paginateAdversaryData() {
    const updatedList: any[][] = [];
    for (let i = 0; i < this.adversaryData.length; i += this.dataPerPage) {
      updatedList.push(this.adversaryData.slice(i, i + this.dataPerPage));
    }
    if (this.adversaryDataPaginated !== updatedList) {
      this.adversaryDataPaginated = updatedList;
    }
  }

  showNextPage() {
    if (this.dataDisplayed === 'friendly') {
      if (this.currentPageDisplayed !== this.friendlyDataPaginated.length) {
        this.currentPageDisplayed++;
      }
    } else {
      if (this.currentPageDisplayed !== this.adversaryDataPaginated.length) {
        this.currentPageDisplayed++;
      }
    }
  }

  showPreviousPage() {
    if (this.currentPageDisplayed !== 1) {
      this.currentPageDisplayed--;
    }
  }

  sortBySize() {
    if (!this.dataFiltered) {
      if (this.dataDisplayed === 'friendly') {
        if (this.dataPropertySorted === 'score') {
          this.dataSortedOrder = 'asc';
        }
        const sortedBySize = [...this.friendlyData];
        if (this.dataSortedOrder !== 'asc') {
          sortedBySize.sort((a, b) => a.manpower - b.manpower);
          this.dataSortedOrder = 'asc';
        } else {
          sortedBySize.sort((a, b) => b.manpower - a.manpower);
          this.dataSortedOrder = 'desc';
        }
        const updatedList: any[][] = [];
        for (let i = 0; i < sortedBySize.length; i += this.dataPerPage) {
          updatedList.push(sortedBySize.slice(i, i + this.dataPerPage));
        }
        if (this.friendlyDataPaginated !== updatedList) {
          this.friendlyDataPaginated = updatedList;
        }
        this.dataSorted = true;
        this.dataPropertySorted = 'size';
      } else {
        if (this.dataPropertySorted === 'score') {
          this.dataSortedOrder = 'asc';
        }
        const sortedBySize = [...this.adversaryData];
        if (this.dataSortedOrder !== 'asc') {
          sortedBySize.sort((a, b) => a.manpower - b.manpower);
          this.dataSortedOrder = 'asc';
        } else {
          sortedBySize.sort((a, b) => b.manpower - a.manpower);
          this.dataSortedOrder = 'desc';
        }
        const updatedList: any[][] = [];
        for (let i = 0; i < sortedBySize.length; i += this.dataPerPage) {
          updatedList.push(sortedBySize.slice(i, i + this.dataPerPage));
        }
        if (this.adversaryDataPaginated !== updatedList) {
          this.adversaryDataPaginated = updatedList;
        }
        this.dataSorted = true;
        this.dataPropertySorted = 'size';
      }
    }
  }

  sortByRisk() {
    if (!this.dataFiltered) {
      if (this.dataPropertySorted === 'size') {
        this.dataSortedOrder = 'asc';
      }
      const sortedBySize = [...this.friendlyData];
      if (this.dataSortedOrder !== 'asc') {
        sortedBySize.sort((a, b) => a.score - b.score);
        this.dataSortedOrder = 'asc';
      } else {
        sortedBySize.sort((a, b) => b.score - a.score);
        this.dataSortedOrder = 'desc';
      }
      const updatedList: any[][] = [];
      for (let i = 0; i < sortedBySize.length; i += this.dataPerPage) {
        updatedList.push(sortedBySize.slice(i, i + this.dataPerPage));
      }
      if (this.friendlyDataPaginated !== updatedList) {
        this.friendlyDataPaginated = updatedList;
      }
      this.dataSorted = true;
      this.dataPropertySorted = 'score';
    }
  }

  resetSorting() {
    if (this.dataDisplayed === 'friendly') {
      this.paginateFriendlyData();
      this.dataSorted = false;
      this.dataSortedOrder = 'asc';
      this.dataPropertySorted = undefined;
    } else {
      this.paginateAdversaryData();
      this.dataSorted = false;
      this.dataSortedOrder = 'asc';
      this.dataPropertySorted = undefined;
    }
  }

  filterData() {
    const minSizeFilter = 1000 - this.dataSizeRangeValue;
    if (this.dataDisplayed === 'friendly') {
      const minScoreFilter = 1 - this.dataRiskScoreRangeValue;
      if (minSizeFilter === 0 && minScoreFilter === 0) {
        this.clearFiltering();
      } else {
        const filteredData: any[] = [];

        for (const pos of this.friendlyData) {
          if (pos.score > minScoreFilter && pos.manpower > minSizeFilter) {
            filteredData.push(pos);
          }
        }

        const updatedList: any[][] = [];
        for (let i = 0; i < filteredData.length; i += this.dataPerPage) {
          updatedList.push(filteredData.slice(i, i + this.dataPerPage));
        }
        if (this.friendlyDataPaginated !== updatedList) {
          this.friendlyDataPaginated = updatedList;
        }
        this.dataFiltered = true;
      }
    } else {
      if (minSizeFilter === 0) {
        this.clearFiltering();
      } else {
        const filteredData: any[] = [];

        for (const pos of this.adversaryData) {
          if (pos.manpower > minSizeFilter) {
            filteredData.push(pos);
          }
        }

        const updatedList: any[][] = [];
        for (let i = 0; i < filteredData.length; i += this.dataPerPage) {
          updatedList.push(filteredData.slice(i, i + this.dataPerPage));
        }
        if (this.adversaryDataPaginated !== updatedList) {
          this.adversaryDataPaginated = updatedList;
        }
        this.dataFiltered = true;
      }
    }
  }

  clearFiltering() {
    this.dataFiltered = false;
    this.dataRiskScoreRangeValue = 1;
    this.dataSizeRangeValue = 1000;
    if (this.dataDisplayed === 'friendly') {
      this.paginateFriendlyData();
    } else {
      this.paginateAdversaryData();
    }
  }

  setDataGroup(group: 'friendly' | 'adversary') {
    this.newDataObj.group = group;
  }

  addData() {
    if (this.newDataObj.group === 'friendly') {
      const latLng: LngLat = new LngLat(
        this.newDataObj.lng,
        this.newDataObj.lat,
      );

      this.dataService.addFriendlyData(this.newDataObj.size, latLng);

      this.newDataObj = {
        group: 'friendly',
        size: 1,
        lat: 0,
        lng: 0,
      };
    } else {
      const latLng: LngLat = new LngLat(
        this.newDataObj.lng,
        this.newDataObj.lat,
      );

      this.dataService.addAdversaryData(this.newDataObj.size, latLng);

      this.newDataObj = {
        group: 'friendly',
        size: 1,
        lat: 0,
        lng: 0,
      };
    }
  }
}
