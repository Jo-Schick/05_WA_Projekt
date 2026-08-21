import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  LoadingController,
  ModalController,
  ToastController,
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { Camera, CameraDirection, MediaTypeSelection } from '@capacitor/camera';
import { ActionSheet, ActionSheetButtonStyle } from '@capacitor/action-sheet';
import { RefresherCustomEvent } from '@ionic/angular';
import { Profile } from '../../core/models/profile.model';
import { ProfileService } from '../../core/services/supabase/profile.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { AvatarCropModalComponent } from './avatar-crop-modal/avatar-crop-modal.component';
import { AvatarService } from '../../core/services/supabase/avatar.service';
import { AuthService } from '../../core/services/supabase/auth.service';

type ToastColor = 'success' | 'danger';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    FormsModule,
    IonItem,
    IonButton,
    IonButtons,
    IonList,
    IonLabel,
    IonInput,
    AvatarComponent,
    IonRefresher,
    IonRefresherContent,
  ],
})
export class ProfilePage implements OnInit {
  private readonly profileService = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly modalCtrl = inject(ModalController);
  private readonly loaderCtrl = inject(LoadingController);
  private readonly avatarService = inject(AvatarService);
  private readonly authService = inject(AuthService);
  private readonly toastCtrl = inject(ToastController);

  userId: string | null = null;
  email = '';

  profile: Profile = {};
  editProfile: Profile = {};

  isEditMode = false;

  async ngOnInit() {
    await this.loadUserData();
  }

  async handleRefresh(event: RefresherCustomEvent) {
    try {
      await this.loadUserData();
    } finally {
      await event.target.complete();
    }
  }

  async loadUserData() {
    try {
      const user = await this.profileService.getCompleteUser();

      this.userId = user.id;
      this.email = user.email ?? '';
      this.profile = user.profile;
    } catch (error: any) {
      await this.showToast(error.message ?? 'Profil konnte nicht geladen werden', 'danger');
    }
  }

  /* ================= AVATAR FLOW ================= */

  async changeAvatar() {
    const result = await ActionSheet.showActions({
      title: 'Profilbild bearbeiten',
      cancelable: true,
      options: [
        { title: 'Foto Aufnehmen' },
        { title: 'Bild auswählen' },
        { title: 'Bild löschen', style: ActionSheetButtonStyle.Destructive },
      ],
    });

    if (result.canceled) return;

    switch (result.index) {
      case 0:
        return this.pickAndUpload(() => this.takePhoto());
      case 1:
        return this.pickAndUpload(() => this.chooseFromGallery());
      case 2:
        return this.removeAvatar();
      default:
        return;
    }
  }

  private async takePhoto(): Promise<string | undefined> {
    const photo = await Camera.takePhoto({
      quality: 90,
      editable: 'no',
      cameraDirection: CameraDirection.Front,
      targetWidth: 512,
      targetHeight: 512,
      webUseInput: false,
    });
    return photo.webPath;
  }

  private async chooseFromGallery(): Promise<string | undefined> {
    const photo = await Camera.chooseFromGallery({
      mediaType: MediaTypeSelection.Photo,
      quality: 90,
      editable: 'no',
      targetWidth: 512,
      targetHeight: 512,
      webUseInput: false,
    });
    return photo.results[0]?.webPath;
  }

  private async pickAndUpload(pickImage: () => Promise<string | undefined>) {
    const webPath = await pickImage();
    if (!webPath) return;

    const sourceFile = await this.toFile(webPath, 'avatar-source.png');
    const croppedBlob = await this.cropImage(sourceFile);
    if (!croppedBlob) return;

    await this.uploadAvatar(croppedBlob);
  }

  private async cropImage(imageFile: File): Promise<Blob | undefined> {
    const modal = await this.modalCtrl.create({
      component: AvatarCropModalComponent,
      componentProps: { imageFile },
    });

    await modal.present();
    const { data } = await modal.onDidDismiss<Blob>();
    return data ?? undefined;
  }

  private async toFile(webPath: string, filename: string): Promise<File> {
    const response = await fetch(webPath);
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type });
  }

  async uploadAvatar(blob: Blob) {
    await this.withLoader(async () => {
      const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
      // The path returned here already carries a fresh timestamp, so simply
      // assigning it to the avatar's [avatarPath] input makes the new
      // picture load immediately - there's nothing to cache-bust.
      this.profile = { ...this.profile, avatar_path: await this.avatarService.uploadAvatar(file) };
      await this.showToast('Profilbild aktualisiert', 'success');
    });
  }

  async removeAvatar() {
    if (!this.profile.avatar_path) return;

    await this.withLoader(async () => {
      await this.avatarService.removeAvatar();
      this.profile = { ...this.profile, avatar_path: null };
      await this.showToast('Profilbild gelöscht', 'success');
    });
  }

  /* ================= SAVE PROFILE ================= */

  async saveProfile() {
    await this.withLoader(async () => {
      await this.profileService.updateProfile(this.editProfile);

      this.profile = { ...this.editProfile };
      this.isEditMode = false;

      await this.showToast('Profil gespeichert', 'success');
    });
  }

  toggleEdit() {
    if (this.isEditMode) {
      this.saveProfile();
    } else {
      this.editProfile = { ...this.profile };
      this.isEditMode = true;
    }
  }

  async signOut() {
    await this.authService.signOut();
    await this.router.navigate(['/login'], { replaceUrl: true });
  }

  /* ================= HELPERS ================= */

  private async withLoader(action: () => Promise<void>) {
    const loader = await this.loaderCtrl.create();
    await loader.present();

    try {
      await action();
    } catch (error: any) {
      await this.showToast(error.message ?? 'Ein Fehler ist aufgetreten', 'danger');
    } finally {
      await loader.dismiss();
    }
  }

  private async showToast(message: string, color: ToastColor) {
    const toast = await this.toastCtrl.create({ message, duration: 3000, color });
    await toast.present();
  }
}
