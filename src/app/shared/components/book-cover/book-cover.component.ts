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

import { CoverService } from '../../../core/services/supabase/cover.service';

export const COVER_BASE_WIDTH = 65;
export const COVER_BASE_HEIGHT = 100;

/** Einzige Quelle für die berechnete Cover-Breite - wird auch von book-card.component.ts genutzt, um den Container exakt passend zu dimensionieren, ohne die Zahl zu duplizieren. */
export function getCoverWidth(scale: number): number {
    return COVER_BASE_WIDTH * scale;
}

const FALLBACK_COLORS = [
    '#C67139',
    '#B2622D',
    '#9E5424',
    '#8C491A',
    '#A8553F',
    '#7A8A5E',
    '#6B7B50',
    '#5A6A43',
    '#4E5C3A',
    '#645C50',
    '#4F4940',
    '#2E2B25',
    '#8C6D3F',
    '#5F7D74',
    '#7D5B5B',
    '#4A5560',
];

@Component({
    selector: 'app-book-cover',
    standalone: true,
    templateUrl: './book-cover.component.html',
    styleUrls: ['./book-cover.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookCoverComponent implements OnChanges {
    private readonly coverService = inject(CoverService);
    private readonly destroyRef = inject(DestroyRef);

    readonly coverPath = input<string | null | undefined>(null);
    readonly title = input.required<string>();
    readonly scale = input<number>(1);

    protected readonly width = computed(() => getCoverWidth(this.scale()));
    protected readonly height = computed(() => COVER_BASE_HEIGHT * this.scale());
    protected readonly fallbackLetter = computed(() => this.title().charAt(0).toUpperCase());
    protected readonly fallbackColor = computed(() => {
        const hash = this.hashTitle(this.title());
        return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
    });

    protected readonly coverUrl = signal<string | undefined>(undefined);
    protected readonly isLoading = signal(false);

    private currentObjectUrl?: string;
    private loadedPath: string | null = null;

    constructor() {
        this.destroyRef.onDestroy(() => this.releaseObjectUrl());
    }

    ngOnChanges(changes: SimpleChanges) {
        if (changes['coverPath']) {
            this.load();
        }
    }

    private async load() {
        const path = this.coverPath();

        if (!path) {
            this.reset();
            return;
        }

        if (path === this.loadedPath) return;

        this.isLoading.set(true);

        try {
            const blob = await this.coverService.downloadPublicCover(path);

            if (!blob) {
                this.reset();
                return;
            }

            this.releaseObjectUrl();
            this.currentObjectUrl = URL.createObjectURL(blob);
            this.coverUrl.set(this.currentObjectUrl);
            this.loadedPath = path;
        } finally {
            this.isLoading.set(false);
        }
    }

    private reset() {
        this.releaseObjectUrl();
        this.coverUrl.set(undefined);
        this.loadedPath = null;
    }

    private releaseObjectUrl() {
        if (this.currentObjectUrl) {
            URL.revokeObjectURL(this.currentObjectUrl);
            this.currentObjectUrl = undefined;
        }
    }

    private hashTitle(title: string): number {
        let hash = 0;
        for (let i = 0; i < title.length; i++) hash += title.charCodeAt(i);
        return hash;
    }
}
