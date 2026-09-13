export function hashString(value: string): number {
    let hash = 0;
    for (let i = 0; i < value.length; i++) hash += value.charCodeAt(i);
    return hash;
}
