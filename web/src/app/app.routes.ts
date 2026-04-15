import { Routes } from '@angular/router';
import { DataMapComponent } from './components/data-map/data-map.component';
import { HomepageComponent } from './components/homepage/homepage.component';
import { DataTableComponent } from './components/data-table/data-table.component';
import { SettingsComponent } from './components/settings/settings.component';

export const routes: Routes = [
    {
        path: '',
        component: HomepageComponent
    },
    {
        path: 'map',
        component: DataMapComponent
    },
    {
        path: 'data',
        component: DataTableComponent
    },
    {
        path: 'settings',
        component: SettingsComponent
    }
];
