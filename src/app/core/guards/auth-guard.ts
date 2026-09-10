import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { AuthService } from '../services/supabase/auth.service';

export const authGuard: CanMatchFn = async () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!(await authService.isAuthenticated())) {
        return router.createUrlTree(['/login']);
    }
    return true;
};
