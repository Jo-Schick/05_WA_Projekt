import { Routes } from '@angular/router';
import { TabsPage } from './tabs.page';

export const routes: Routes = [
  {
    path: '',
    component: TabsPage,
    children: [
      {
        path: 'home',
        loadComponent: () => import('../home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'library',
        loadComponent: () => import('../library/library.page').then((m) => m.LibraryPage),
      },
      {
        path: 'reading',
        loadComponent: () => import('../reading/reading.page').then((m) => m.ReadingPage),
      },
      {
        path: 'profile',
        loadComponent: () => import('../profile/profile.page').then((m) => m.ProfilePage),
      },
      {
        path: '',
        redirectTo: 'library',
        pathMatch: 'full',
      },
    ],
  },
];
