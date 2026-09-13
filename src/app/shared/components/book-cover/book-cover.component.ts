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
import { ObjectUrlCache } from '../../../core/utils/object-url-cache.util';
import { hashString } from '../../../core/utils/string-hash.util';

export const COVER_BASE_WIDTH = 65;
export const COVER_BASE_HEIGHT = 100;

export function getCoverWidth(scale: number): number {
    return COVER_BASE_WIDTH * scale;
}

export const FALLBACK_COLORS = ['#C57139', '#7A8A5E', '#F6A06B', '#82796A', '#B0855B', '#5C6F7A'];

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

    readonly previewUrl = input<string | null | undefined>(null);
    readonly privateCoverPath = input<string | null | undefined>(null);
    readonly coverPath = input<string | null | undefined>(null);

    readonly title = input.required<string>();
    readonly scale = input<number>(1);

    protected readonly width = computed(() => getCoverWidth(this.scale()));
    protected readonly height = computed(() => COVER_BASE_HEIGHT * this.scale());
    protected readonly fallbackLetter = computed(() => this.title().charAt(0).toUpperCase());
    protected readonly fallbackColor = computed(() => {
        const hash = hashString(this.title());
        return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
    });

    protected readonly coverUrl = signal<string | undefined>(undefined);
    protected readonly isLoading = signal(false);

    private readonly objectUrlCache = new ObjectUrlCache();
    private loadedKey: string | null = null;

    constructor() {
        this.destroyRef.onDestroy(() => this.objectUrlCache.clear());
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['privateCoverPath'] || changes['coverPath']) {
            this.load();
        }
    }

    private async load() {
        const privatePath = this.privateCoverPath();
        const publicPath = this.coverPath();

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

            this.coverUrl.set(this.objectUrlCache.set(blob));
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
        this.objectUrlCache.clear();
        this.coverUrl.set(undefined);
        this.loadedKey = null;
    }
}
