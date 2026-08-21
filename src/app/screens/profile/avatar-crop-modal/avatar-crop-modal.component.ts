import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonButtons,
  IonButton,
  IonContent,
  ModalController,
} from '@ionic/angular/standalone';
import { ImageCroppedEvent, ImageCropperComponent } from 'ngx-image-cropper';

@Component({
  selector: 'app-avatar-crop-modal',
  templateUrl: './avatar-crop-modal.component.html',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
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
export class AvatarCropModalComponent {
  @Input() imageFile!: File;

  imageChangedEvent: any = '';
  croppedImageBlob?: Blob;

  constructor(private modalCtrl: ModalController) {}

  ngOnInit() {
    this.imageChangedEvent = {
      target: { files: [this.imageFile] },
    };
  }

  imageCropped(event: ImageCroppedEvent) {
    if (event.blob) {
      this.croppedImageBlob = event.blob;
    }
  }

  async save() {
    if (!this.croppedImageBlob) return;
    this.modalCtrl.dismiss(this.croppedImageBlob);
  }

  cancel() {
    this.modalCtrl.dismiss(null);
  }
}
