export async function webPathToFile(
    webPath: string,
    filename: string,
    fallbackType = 'image/jpeg',
): Promise<File> {
    const response = await fetch(webPath);
    const blob = await response.blob();
    return new File([blob], filename, { type: blob.type || fallbackType });
}
