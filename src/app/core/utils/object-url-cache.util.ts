export class ObjectUrlCache {
    private url?: string;

    set(blob: Blob): string {
        this.clear();
        this.url = URL.createObjectURL(blob);
        return this.url;
    }

    clear(): void {
        if (this.url) {
            URL.revokeObjectURL(this.url);
            this.url = undefined;
        }
    }
}
