import { unzipSync } from 'fflate';

export function unzip(
  bytes: Uint8Array
): Array<{ name: string; bytes: Uint8Array }> {
  const entries = unzipSync(bytes);
  return Object.entries(entries).map(([name, data]) => ({
    name,
    bytes: data,
  }));
}
