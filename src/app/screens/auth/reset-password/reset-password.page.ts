import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/supabase/auth.service';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonText,
  IonTitle,
  IonToolbar,
  LoadingController,
  ToastController,
} from '@ionic/angular/standalone';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.page.html',
  styleUrls: ['./reset-password.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonInput,
    FormsModule,
    IonText,
    IonButton,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: true,
})
export class ResetPasswordPage implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loadingCtrl = inject(LoadingController);
  private readonly toastCtrl = inject(ToastController);

  password = '';
  confirmPassword = '';
  passwordStrength = 'zu schwach';

  async ngOnInit() {
    if (await this.authService.isAuthenticated()) {
      this.goToLibrary();
    }
  }

  get formValid(): boolean {
    return this.passwordStrength !== 'zu schwach' && this.password === this.confirmPassword;
  }

  checkPasswordStrength() {
    const pwd = this.password;

    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) this.passwordStrength = 'zu schwach';
    else if (score === 2) this.passwordStrength = 'mittel';
    else this.passwordStrength = 'stark';
  }

  async submit() {
    const loader = await this.loadingCtrl.create();
    await loader.present();

    try {
      const { error } = await this.authService.updatePassword(this.password);

      if (error) throw error;

      const toast = await this.toastCtrl.create({
        message: 'Passwort erfolgreich geändert',
        duration: 3000,
        color: 'danger',
      });
      await toast.present();

      this.router.navigate(['/login'], { replaceUrl: true });
    } catch (err: any) {
      const toast = await this.toastCtrl.create({
        message: err?.message ?? 'Fehler beim Aktualisieren',
        duration: 3000,
        color: 'danger',
      });
      await toast.present();
    } finally {
      loader.dismiss();
    }
  }

  goToLibrary() {
    this.router.navigate(['/library'], { replaceUrl: true });
  }
}
