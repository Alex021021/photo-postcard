const MONGOLIAN = /[\u1800-\u18AF]/

export function hasMongolianScript(text: string): boolean {
  return MONGOLIAN.test(text)
}

/**
 * Cyrillic Khalkha to traditional Mongolian script.
 * `@gege-mn/gege-converter` is loaded only when this runs, so phones that
 * never ask for traditional Mongolian do not download the dictionary.
 * The converter is a dictionary, not a guarantee: callers should let the user edit.
 */
export async function cyrillicToTraditionalMongolian(text: string): Promise<string> {
  const { convert } = await import('@gege-mn/gege-converter')
  return text
    .split('\n')
    .map((line) => (line.trim() ? convert(line) : line))
    .join('\n')
}
