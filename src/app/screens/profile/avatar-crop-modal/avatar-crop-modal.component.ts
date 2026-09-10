import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import {
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    ModalController,
} from '@ionic/angular';
import { ImageCroppedEvent, ImageCropperComponent } from 'ngx-image-cropper';

@Component({
    selector: 'app-avatar-crop-modal',
    templateUrl: './avatar-crop-modal.component.html',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        IonHeader,
        IonToolbar,
        IonTitle,
        IonButtons,
        IonButton,
        IonContent,
        ImageCropperComponent,
    ],
})
export class AvatarCropModalComponent implements OnInit {
    // Von ModalController.create({ componentProps: { imageFile } }) direkt
    // per Object.assign gesetzt - bewusst kein Signal, siehe Erklärung oben.
    imageFile!: File;

    imageChangedEvent: any = '';
    readonly croppedImageBlob = signal<Blob | undefined>(undefined);

    private readonly modalCtrl = inject(ModalController);

    ngOnInit() {
        this.imageChangedEvent = {
            target: { files: [this.imageFile] },
        };
    }

    imageCropped(event: ImageCroppedEvent) {
        if (event.blob) {
            this.croppedImageBlob.set(event.blob);
        }
    }

    async save() {
        const blob = this.croppedImageBlob();
        if (!blob) return;
        await this.modalCtrl.dismiss(blob);
    }

    async cancel() {
        await this.modalCtrl.dismiss(null);
    }
}
