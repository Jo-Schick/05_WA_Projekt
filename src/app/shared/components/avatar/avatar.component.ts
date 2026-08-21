import {
  Component,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ChangeDetectionStrategy,
} from '@angular/core';
import { AvatarService } from '../../../core/services/supabase/avatar.service';
import { addIcons } from 'ionicons';
import { personCircle } from 'ionicons/icons';
import { IonIcon, IonSpinner } from '@ionic/angular/standalone';

@Component({
  selector: 'app-avatar',
  templateUrl: './avatar.component.html',
  styleUrls: ['./avatar.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [IonIcon, IonSpinner],
})
export class AvatarComponent implements OnChanges, OnDestroy {
  private readonly avatarService = inject(AvatarService);

  /** Id of the user whose avatar should be shown. */
  @Input() userId: string | null = null;

  /**
   * Exact storage path of the avatar (e.g. `${userId}/1699999999999.jpg`).
   * Pass this whenever the caller already knows it - most importantly right
   * after an upload - so the component renders the new picture immediately
   * instead of re-fetching. `null` means "no avatar set", `undefined` means
   * "unknown, don't render anything yet".
   */
  @Input() avatarPath: string | null | undefined = undefined;

  avatarUrl?: string;
  isLoading = false;
  hasError = false;

  private currentObjectUrl?: string;
  private loadedPath: string | null = null;

  constructor() {
    addIcons({ 'person-circle': personCircle });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['userId'] || changes['avatarPath']) {
      this.load();
    }
  }

  ngOnDestroy() {
    this.releaseObjectUrl();
  }

  /** Forces a re-download of the currently assigned avatar path. */
  refresh() {
    this.loadedPath = null;
    this.load();
  }

  private async load() {
    const path = this.avatarPath;

    if (!this.userId || path === null || !path) {
      this.reset();
      return;
    }

    if (path === this.loadedPath) return;

    this.isLoading = true;
    this.hasError = false;

    try {
      const data = await this.avatarService.downloadAvatar(path);

      if (!data) {
        this.hasError = true;
        return;
      }

      this.releaseObjectUrl();
      this.currentObjectUrl = URL.createObjectURL(data);
      this.avatarUrl = this.currentObjectUrl;
      this.loadedPath = path;
    } catch {
      this.hasError = true;
    } finally {
      this.isLoading = false;
    }
  }

  private reset() {
    this.releaseObjectUrl();
    this.avatarUrl = undefined;
    this.loadedPath = null;
    this.hasError = false;
    this.isLoading = false;
  }

  private releaseObjectUrl() {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = undefined;
    }
  }
}
