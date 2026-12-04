/** decodeURIComponent that never throws on malformed input (e.g. "%E0%A4%A"). */
export function safeDecodeParam(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
