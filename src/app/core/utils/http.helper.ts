function enforceHttps(url: string): string {
        const parsed = new URL(url);
        parsed.protocol = 'https:';
        return parsed.toString();
}