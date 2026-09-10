import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
    /* ================= AUTH ================= */

    {
        path: 'login',
        loadComponent: () => import('./screens/auth/login/login.page').then((m) => m.LoginPage),
    },
    {
        path: 'register',
        loadComponent: () =>
            import('./screens/auth/register/register.page').then((m) => m.RegisterPage),
    },
    {
        path: 'forgot-password',
        loadComponent: () =>
            import('./screens/auth/forgot-password/forgot-password.page').then(
                (m) => m.ForgotPasswordPage,
            ),
    },
    {
        path: 'reset-password',
        loadComponent: () =>
            import('./screens/auth/reset-password/reset-password.page').then(
                (m) => m.ResetPasswordPage,
            ),
    },

    /* ================= TABS SHELL ================= */

    {
        path: '',
        loadComponent: () => import('./screens/tabs/tabs.page').then((m) => m.TabsPage),
        canMatch: [authGuard],
        children: [
            {
                path: 'home',
                loadComponent: () => import('./screens/home/home.page').then((m) => m.HomePage),
                canMatch: [authGuard],
            },

            {
                path: 'library',
                loadComponent: () =>
                    import('./screens/library/library.page').then((m) => m.LibraryPage),
                canMatch: [authGuard],
            },
            {
                path: 'library/book/:id',
                loadComponent: () =>
                    import('./screens/book-detail/book-detail.page').then((m) => m.BookDetailPage),
            },
            {
                path: 'statistics',
                loadComponent: () =>
                    import('./screens/statistics/statistics.page').then((m) => m.StatisticsPage),
                canMatch: [authGuard],
            },
            {
                path: 'profile',
                loadComponent: () =>
                    import('./screens/profile/profile.page').then((m) => m.ProfilePage),
                canMatch: [authGuard],
            },

            {
                path: '',
                redirectTo: 'home',
                pathMatch: 'full',
            },
        ],
    },

    /* ================= STANDALONE SCREENS ================= */

    {
        path: 'add-book',
        loadComponent: () => import('./screens/add-book/add-book.page').then((m) => m.AddBookPage),
        canMatch: [authGuard],
    },
    {
        path: 'book-preview',
        loadComponent: () =>
            import('./screens/book-preview/book-preview.page').then((m) => m.BookPreviewPage),
        canMatch: [authGuard],
    },

    /* ================= FALLBACK ================= */

    {
        path: '**',
        redirectTo: 'login',
    },
];
