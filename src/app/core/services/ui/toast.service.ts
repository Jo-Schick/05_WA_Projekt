import { inject, Injectable } from '@angular/core';
import { ToastController } from '@ionic/angular';

export type ToastColor = 'success' | 'warning' | 'danger';

export interface ToastOptions {
    duration?: number;
    anchored?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
    private readonly toastCtrl = inject(ToastController);

    async show(message: string, color: ToastColor, options: ToastOptions = {}): Promise<void> {
        const { duration = 3000, anchored = false } = options;

        const toast = await this.toastCtrl.create({
            message,
            duration,
            color,
            ...(anchored ? ({ position: 'bottom', positionAnchor: 'tab-bar' } as const) : {}),
        });

        await toast.present();
    }
}
