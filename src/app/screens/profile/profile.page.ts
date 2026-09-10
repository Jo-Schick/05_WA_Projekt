import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ActionSheet, ActionSheetButtonStyle } from '@capacitor/action-sheet';
import { Camera, CameraDirection, MediaTypeSelection } from '@capacitor/camera';
import {
    IonButton,
    IonButtons,
    IonContent,
    IonDatetime,
    IonDatetimeButton,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonRefresher,
    IonRefresherContent,
    IonText,
    IonTitle,
    IonToolbar,
    LoadingController,
    ModalController,
    ToastController,
} from '@ionic/angular';
import { RefresherCustomEvent } from '@ionic/angular/lazy';

import { ProfileUpdate } from '../../core/models/profile.model';
import { AuthService } from '../../core/services/supabase/auth.service';
import { AvatarService } from '../../core/services/supabase/avatar.service';
import { ProfileService } from '../../core/services/supabase/profile.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';

import { AvatarCropModalComponent } from './avatar-crop-modal/avatar-crop-modal.component';

type ToastColor = 'success' | 'danger';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.page.html',
    styleUrls: ['./profile.page.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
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
        IonDatetimeButton,
        IonDatetime,
        IonModal,
        AvatarComponent,
        IonRefresher,
        IonRefresherContent,
        IonText,
    ],
})
export class ProfilePage implements OnInit {
    protected readonly editProfile = signal<ProfileUpdate>({});
    protected readonly isEditMode = signal(false);
    protected readonly today = new Date().toISOString();
    private readonly profileService = inject(ProfileService);
    protected readonly profile = this.profileService.profile;
    private readonly router = inject(Router);
    private readonly modalCtrl = inject(ModalController);
    private readonly loaderCtrl = inject(LoadingController);
    private readonly avatarService = inject(AvatarService);
    private readonly authService = inject(AuthService);
    private readonly toastCtrl = inject(ToastController);

    async ngOnInit() {
        await this.loadProfile();
    }

    async handleRefresh(event: RefresherCustomEvent) {
        try {
            await this.loadProfile();
        } finally {
            await event.target.complete();
        }
    }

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

    async uploadAvatar(blob: Blob) {
        await this.withLoader(async () => {
            const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
            // AvatarService.uploadAvatar() -> ProfileService.updateProfile()
            // already updates the `profile` signal internally. Nothing to
            // reassign here - the template re-renders on its own.
            await this.avatarService.uploadAvatar(file);
            await this.showToast('Profilbild aktualisiert', 'success');
        });
    }

    async removeAvatar() {
        if (!this.profile()?.avatarExtension) return;

        await this.withLoader(async () => {
            await this.avatarService.removeAvatar();
            await this.showToast('Profilbild gelöscht', 'success');
        });
    }

    async saveProfile() {
        await this.withLoader(async () => {
            await this.profileService.updateProfile(this.editProfile());
            this.isEditMode.set(false);
            await this.showToast('Profil gespeichert', 'success');
        });
    }

    toggleEdit() {
        if (this.isEditMode()) {
            this.saveProfile();
            return;
        }

        const current = this.profile();
        this.editProfile.set({
            username: current?.username ?? '',
            firstName: current?.firstName ?? '',
            lastName: current?.lastName ?? '',
            phoneNumber: current?.phoneNumber ?? null,
            dateOfBirth: current?.dateOfBirth ?? null,
        });
        this.isEditMode.set(true);
    }

    async signOut() {
        await this.authService.signOut();
        await this.router.navigate(['/login'], { replaceUrl: true });
    }

    private async loadProfile() {
        await this.profileService.loadCurrentProfile();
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
        const toast = await this.toastCtrl.create({
            message,
            duration: 2000,
            color,
            position: 'bottom',
            positionAnchor: 'tab-bar',
        });
        await toast.present();
    }
}
