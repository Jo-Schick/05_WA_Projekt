export function getFileExtension(file: File): string | null {
    const match = /\.([a-zA-Z0-9]+)$/.exec(file.name);
    return match ? match[1].toLowerCase() : null;
}
