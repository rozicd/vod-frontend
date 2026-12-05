import { Routes } from '@angular/router';

// Every page is lazy-loaded so it only ships when first visited.
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Library · vod',
    loadComponent: () => import('./features/library/library-page/library-page').then((m) => m.LibraryPage),
  },
  {
    path: 'watch/:id',
    title: 'Watch · vod',
    loadComponent: () => import('./features/player/player-page/player-page').then((m) => m.PlayerPage),
  },
  {
    path: 'upload',
    title: 'Upload · vod',
    loadComponent: () => import('./features/upload/upload-page/upload-page').then((m) => m.UploadPage),
  },
  { path: '**', redirectTo: '' },
];
