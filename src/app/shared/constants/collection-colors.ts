import { hashString } from '../../core/utils/string-hash.util';

export const COLLECTION_COLORS = [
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
];

export function colorForName(name: string): string {
    return COLLECTION_COLORS[hashString(name) % COLLECTION_COLORS.length];
}
