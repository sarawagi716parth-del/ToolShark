export type CompressionLevel = 'light' | 'recommended' | 'strong';
export type CompressionMode = 'level' | 'target';

export interface CompressionPreset {
  maxDimension: number;
  quality: number;
}

export const COMPRESSION_LEVELS: Record<CompressionLevel, CompressionPreset> = {
  light: { maxDimension: 2400, quality: 0.85 },
  recommended: { maxDimension: 1600, quality: 0.7 },
  strong: { maxDimension: 1100, quality: 0.5 },
};

export const TARGET_SIZE_LADDER: ReadonlyArray<CompressionPreset> = [
  { maxDimension: 2400, quality: 0.85 },
  { maxDimension: 1600, quality: 0.7 },
  { maxDimension: 1400, quality: 0.6 },
  { maxDimension: 1100, quality: 0.5 },
  { maxDimension: 900, quality: 0.45 },
  { maxDimension: 750, quality: 0.4 },
  { maxDimension: 600, quality: 0.35 },
];

export const TARGET_KB_PRESETS = [100, 200, 500, 1024] as const;

export interface DecodedRasterImage {
  width: number;
  height: number;
  gray: boolean;
  dispose(): void;
}

export interface EncodedJpegResult {
  bytes: Uint8Array;
  width: number;
  height: number;
  /** Number of color channels inside the produced JPEG (1 for grayscale, 3 for RGB/YCbCr). */
  components?: 1 | 3;
}

export interface ImageCodec {
  decodeJpeg(bytes: Uint8Array, gray: boolean): Promise<DecodedRasterImage>;
  decodeRgba(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    gray: boolean
  ): Promise<DecodedRasterImage>;
  encodeJpeg(
    image: DecodedRasterImage,
    maxDimension: number,
    quality: number
  ): Promise<EncodedJpegResult>;
}

export interface CompressPdfOptions {
  mode: CompressionMode;
  level?: CompressionLevel;
  targetKB?: number;
}

export interface CompressPdfResult {
  bytes: Uint8Array;
  originalBytes: number;
  compressedBytes: number;
  recompressedCount: number;
  skippedCount: number;
  skipReasons: Record<string, number>;
  notice?: string;
}
