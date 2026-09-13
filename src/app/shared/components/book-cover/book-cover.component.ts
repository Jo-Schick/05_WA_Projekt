import {
    ChangeDetectionStrategy,
    Component,
    computed,
    DestroyRef,
    inject,
    input,
    OnChanges,
    signal,
    SimpleChanges,
} from '@angular/core';

import { AuthService } from '../../../core/services/supabase/auth.service';
import { CoverService } from '../../../core/services/supabase/cover.service';

export const COVER_BASE_WIDTH = 65;
export const COVER_BASE_HEIGHT = 100;

export function getCoverWidth(scale: number): number {
    return COVER_BASE_WIDTH * scale;
}

export const FALLBACK_COLORS = [/* unverändert */];

export function hashTitle(title: string): number {
    let hash = 0;
    for (let i = 0; i < title.length; i++) hash += title.charCodeAt(i);
    return hash;
}

@Component({
    selector: 'app-book-cover',
    standalone: true,
    templateUrl: './book-cover.component.html',
    styleUrls: ['./book-cover.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookCoverComponent implements OnChanges {
    private readonly coverService = inject(CoverService);
    private readonly auth = inject(AuthService);
    private readonly destroyRef = inject(DestroyRef);

    /** Für die Vorschau vor dem Speichern (Google-URL oder lokales Foto, noch nicht in Storage). */
    readonly previewUrl = input<string | null | undefined>(null);

    /** user_books.cover_path - hat Vorrang vor dem öffentlichen Cover. */
    readonly privateCoverPath = input<string | null | undefined>(null);

    /** public_books.cover_path - Fallback, falls kein privates Cover gesetzt ist. */
    readonly coverPath = input<string | null | undefined>(null);

    readonly title = input.required<string>();
    readonly scale = input<number>(1);

    protected readonly width = computed(() => getCoverWidth(this.scale()));
    protected readonly height = computed(() => COVER_BASE_HEIGHT * this.scale());
    protected readonly fallbackLetter = computed(() => this.title().charAt(0).toUpperCase());
    protected readonly fallbackColor = computed(() => {
        const hash = hashTitle(this.title());
        return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
    });

    protected readonly coverUrl = signal<string | undefined>(undefined);
    protected readonly isLoading = signal(false);

    private currentObjectUrl?: string;
    private loadedKey: string | null = null;

    constructor() {
        this.destroyRef.onDestroy(() => this.releaseObjectUrl());
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['privateCoverPath'] || changes['coverPath']) {
            this.load();
        }
    }

    private async load() {
        const privatePath = this.privateCoverPath();
        const publicPath = this.coverPath();

        // Reihenfolge: privates Cover > öffentliches Cover > Fallback-Buchstabe.
        // previewUrl() wird NICHT hier behandelt - das übernimmt komplett das Template,
        // siehe unten (rein lokale Vorschau, nie über Storage geladen).
        const key = privatePath
            ? `private:${privatePath}`
            : publicPath
              ? `public:${publicPath}`
              : null;

        if (!key) {
            this.reset();
            return;
        }

        if (key === this.loadedKey) return;

        this.isLoading.set(true);

        try {
            const blob = privatePath
                ? await this.downloadPrivate(privatePath)
                : await this.coverService.downloadPublicCover(publicPath!);

            if (!blob) {
                this.reset();
                return;
            }

            this.releaseObjectUrl();
            this.currentObjectUrl = URL.createObjectURL(blob);
            this.coverUrl.set(this.currentObjectUrl);
            this.loadedKey = key;
        } finally {
            this.isLoading.set(false);
        }
    }

    private async downloadPrivate(path: string): Promise<Blob | null> {
        const user = await this.auth.getUser();
        if (!user) return null;
        return this.coverService.downloadPrivateCover(user.id, path);
    }

    private reset() {
        this.releaseObjectUrl();
        this.coverUrl.set(undefined);
        this.loadedKey = null;
    }

    private releaseObjectUrl() {
        if (this.currentObjectUrl) {
            URL.revokeObjectURL(this.currentObjectUrl);
            this.currentObjectUrl = undefined;
        }
    }
}
