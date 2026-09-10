import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    effect,
    inject,
    input,
    signal,
} from '@angular/core';
import { IonIcon, IonSpinner } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { personCircle, alertCircle } from 'ionicons/icons';

import { AvatarService } from '../../../core/services/supabase/avatar.service';

@Component({
    selector: 'app-avatar',
    templateUrl: './avatar.component.html',
    styleUrls: ['./avatar.component.scss'],
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [IonIcon, IonSpinner],
})
export class AvatarComponent {
    private readonly avatarService = inject(AvatarService);
    private readonly destroyRef = inject(DestroyRef);

    readonly userId = input<string | null>(null);
    readonly avatarExtension = input<string | null | undefined>(undefined);
    readonly avatarUpdatedAt = input<string | null | undefined>(undefined);

    protected readonly avatarUrl = signal<string | undefined>(undefined);
    protected readonly isLoading = signal(false);
    protected readonly hasError = signal(false);

    private currentObjectUrl?: string;
    private loadedKey: string | null = null;

    constructor() {
        addIcons({ 'person-circle': personCircle, 'alert-circle': alertCircle });

        // Ersetzt ngOnChanges: läuft immer, wenn userId/avatarExtension/avatarUpdatedAt sich ändern,
        // da effect() automatisch auf jedes im Body gelesene Signal reagiert (inkl. input()-Signale).
        effect(() => this.load(this.userId(), this.avatarExtension(), this.avatarUpdatedAt()));

        this.destroyRef.onDestroy(() => this.releaseObjectUrl());
    }

    refresh() {
        this.loadedKey = null;
        this.load(this.userId(), this.avatarExtension(), this.avatarUpdatedAt());
    }

    private async load(
        userId: string | null,
        avatarExtension: string | null | undefined,
        avatarUpdatedAt: string | null | undefined,
    ) {
        if (!userId || !avatarExtension) {
            this.reset();
            return;
        }

        const path = `${userId}/avatar.${avatarExtension}`;
        const key = `${path}|${avatarUpdatedAt ?? ''}`;

        if (key === this.loadedKey) return;

        this.isLoading.set(true);
        this.hasError.set(false);

        try {
            const data = await this.avatarService.downloadAvatar(path);

            if (!data) {
                console.error(
                    `Avatar-Download fehlgeschlagen für Pfad "${path}". ` +
                        'Prüfe: Bucket-Name korrekt? SELECT-Policy auf storage.objects vorhanden?',
                );
                this.hasError.set(true);
                return;
            }

            this.releaseObjectUrl();
            this.currentObjectUrl = URL.createObjectURL(data);
            this.avatarUrl.set(this.currentObjectUrl);
            this.loadedKey = key;
        } catch (err) {
            console.error(`Avatar-Download für Pfad "${path}" hat eine Exception geworfen:`, err);
            this.hasError.set(true);
        } finally {
            this.isLoading.set(false);
        }
    }

    private reset() {
        this.releaseObjectUrl();
        this.avatarUrl.set(undefined);
        this.loadedKey = null;
        this.hasError.set(false);
        this.isLoading.set(false);
    }

    private releaseObjectUrl() {
        if (this.currentObjectUrl) {
            URL.revokeObjectURL(this.currentObjectUrl);
            this.currentObjectUrl = undefined;
        }
    }
}
