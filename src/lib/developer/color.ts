export interface RgbaColor {
  r: number; // 0..255 integer
  g: number; // 0..255 integer
  b: number; // 0..255 integer
  a: number; // 0..1
}

export interface ContrastResult {
  ratio: number;
  aa: boolean;
  aaLarge: boolean;
  aaa: boolean;
}

export interface ColorConversionResult {
  rgba: RgbaColor;
  hex: string;
  rgbCss: string;
  hslCss: string;
  oklchCss: string;
  clipped: boolean;
  onWhite: ContrastResult;
  onBlack: ContrastResult;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

export function linearSrgbToOklab(
  r: number,
  g: number,
  b: number
): { L: number; a: number; b: number } {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function oklabToLinearSrgb(
  L: number,
  a: number,
  b: number
): { r: number; g: number; b: number } {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return {
    r: +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  };
}

export function srgbToOklch(
  r255: number,
  g255: number,
  b255: number
): { L: number; C: number; H: number } {
  const lab = linearSrgbToOklab(
    srgbToLinear(r255 / 255),
    srgbToLinear(g255 / 255),
    srgbToLinear(b255 / 255)
  );
  const C = Math.hypot(lab.a, lab.b);
  let H = C < 0.0001 ? 0 : (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L: lab.L, C, H };
}

export function oklchToSrgb(
  L: number,
  C: number,
  H: number
): { r: number; g: number; b: number; clipped: boolean } {
  const rad = (H * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);
  const lin = oklabToLinearSrgb(L, a, b);

  const eps = 1e-4;
  const clipped =
    lin.r < -eps ||
    lin.r > 1 + eps ||
    lin.g < -eps ||
    lin.g > 1 + eps ||
    lin.b < -eps ||
    lin.b > 1 + eps;

  return {
    r: Math.round(clamp(linearToSrgb(clamp(lin.r, 0, 1)), 0, 1) * 255),
    g: Math.round(clamp(linearToSrgb(clamp(lin.g, 0, 1)), 0, 1) * 255),
    b: Math.round(clamp(linearToSrgb(clamp(lin.b, 0, 1)), 0, 1) * 255),
    clipped,
  };
}

export function rgbToHsl(
  r255: number,
  g255: number,
  b255: number
): { h: number; s: number; l: number } {
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }

  const hRounded = Math.round(h * 10) / 10;
  const sRounded = Math.round(s * 1000) / 10;
  const lRounded = Math.round(l * 1000) / 10;

  return {
    h: hRounded >= 360 || Object.is(hRounded, -0) ? 0 : hRounded,
    s: Object.is(sRounded, -0) ? 0 : sRounded,
    l: Object.is(lRounded, -0) ? 0 : lRounded,
  };
}

export function hslToRgb(
  hDeg: number,
  sPct: number,
  lPct: number
): { r: number; g: number; b: number } {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const s = clamp(sPct / 100, 0, 1);
  const l = clamp(lPct / 100, 0, 1);

  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, tInput: number) => {
    let t = tInput;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

function parseAlphaToken(raw: string | undefined): number {
  if (!raw) return 1;
  const trimmed = raw.trim();
  if (trimmed.endsWith('%')) {
    const val = Number(trimmed.slice(0, -1));
    if (!Number.isFinite(val)) throw new Error('Invalid alpha value.');
    return clamp(val / 100, 0, 1);
  }
  const val = Number(trimmed);
  if (!Number.isFinite(val)) throw new Error('Invalid alpha value.');
  return clamp(val, 0, 1);
}

function parseChannelToken(raw: string): number {
  const trimmed = raw.trim();
  if (trimmed.endsWith('%')) {
    const pct = Number(trimmed.slice(0, -1));
    if (!Number.isFinite(pct)) throw new Error('Invalid percentage channel.');
    return Math.round(clamp((pct / 100) * 255, 0, 255));
  }
  const val = Number(trimmed);
  if (!Number.isFinite(val)) throw new Error('Invalid RGB channel.');
  return Math.round(clamp(val, 0, 255));
}

function parsePercentValue(raw: string): number {
  const trimmed = raw.trim();
  const numStr = trimmed.endsWith('%') ? trimmed.slice(0, -1) : trimmed;
  const val = Number(numStr);
  if (!Number.isFinite(val)) throw new Error(`Invalid number: ${raw}`);
  return val;
}

export function parseColorInput(input: string): {
  rgba: RgbaColor;
  clipped: boolean;
} {
  const s = input.trim();
  if (!s) {
    throw new Error('Enter a HEX, RGB, HSL, or OKLCH colour value.');
  }

  // HEX (#rgb, #rgba, #rrggbb, #rrggbbaa, also optional without # if hex)
  const hexMatch = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.exec(
    s
  );
  if (hexMatch) {
    const h = hexMatch[1];
    if (h.length === 3 || h.length === 4) {
      const r = parseInt(h[0] + h[0], 16);
      const g = parseInt(h[1] + h[1], 16);
      const b = parseInt(h[2] + h[2], 16);
      const a = h.length === 4 ? parseInt(h[3] + h[3], 16) / 255 : 1;
      return { rgba: { r, g, b, a }, clipped: false };
    }
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return { rgba: { r, g, b, a }, clipped: false };
  }

  // rgb(...) / rgba(...)
  const rgbMatch = /^rgba?\((.+)\)$/i.exec(s);
  if (rgbMatch) {
    const body = rgbMatch[1].trim();
    let mainParts: string[];
    let alphaPart: string | undefined;
    if (body.includes(',')) {
      const parts = body.split(',').map((p) => p.trim());
      if (parts.length < 3 || parts.length > 4) {
        throw new Error('Expected 3 or 4 values inside rgb().');
      }
      mainParts = parts.slice(0, 3);
      alphaPart = parts[3];
    } else {
      const slash = body.split('/');
      if (slash.length > 2) throw new Error('Invalid rgb() syntax.');
      mainParts = slash[0].trim().split(/\s+/);
      if (mainParts.length !== 3) {
        throw new Error('Expected 3 space-separated values inside rgb().');
      }
      alphaPart = slash[1];
    }
    return {
      rgba: {
        r: parseChannelToken(mainParts[0]),
        g: parseChannelToken(mainParts[1]),
        b: parseChannelToken(mainParts[2]),
        a: parseAlphaToken(alphaPart),
      },
      clipped: false,
    };
  }

  // hsl(...) / hsla(...)
  const hslMatch = /^hsla?\((.+)\)$/i.exec(s);
  if (hslMatch) {
    const body = hslMatch[1].trim();
    let mainParts: string[];
    let alphaPart: string | undefined;
    if (body.includes(',')) {
      const parts = body.split(',').map((p) => p.trim());
      if (parts.length < 3 || parts.length > 4) {
        throw new Error('Expected 3 or 4 values inside hsl().');
      }
      mainParts = parts.slice(0, 3);
      alphaPart = parts[3];
    } else {
      const slash = body.split('/');
      if (slash.length > 2) throw new Error('Invalid hsl() syntax.');
      mainParts = slash[0].trim().split(/\s+/);
      if (mainParts.length !== 3) {
        throw new Error('Expected 3 space-separated values inside hsl().');
      }
      alphaPart = slash[1];
    }
    const h = Number(mainParts[0].replace(/deg$/i, ''));
    const sat = parsePercentValue(mainParts[1]);
    const lig = parsePercentValue(mainParts[2]);
    if (!Number.isFinite(h)) throw new Error('Invalid hue value in hsl().');
    const rgb = hslToRgb(h, sat, lig);
    return {
      rgba: { ...rgb, a: parseAlphaToken(alphaPart) },
      clipped: false,
    };
  }

  // oklch(...)
  const oklchMatch = /^oklch\((.+)\)$/i.exec(s);
  if (oklchMatch) {
    const body = oklchMatch[1].trim();
    const slash = body.split('/');
    if (slash.length > 2) throw new Error('Invalid oklch() syntax.');
    const mainParts = slash[0].trim().split(/\s+/);
    if (mainParts.length !== 3) {
      throw new Error('Expected "oklch(L C H)" format.');
    }
    const lRaw = mainParts[0].trim();
    const L = lRaw.endsWith('%')
      ? clamp(Number(lRaw.slice(0, -1)) / 100, 0, 1)
      : clamp(Number(lRaw), 0, 1);
    const C = Number(mainParts[1]);
    const H = Number(mainParts[2].replace(/deg$/i, ''));
    if (!Number.isFinite(L) || !Number.isFinite(C) || !Number.isFinite(H)) {
      throw new Error('Invalid numeric value inside oklch().');
    }
    const { r, g, b, clipped } = oklchToSrgb(L, Math.max(0, C), H);
    return {
      rgba: { r, g, b, a: parseAlphaToken(slash[1]) },
      clipped,
    };
  }

  throw new Error('Unsupported colour format. Use HEX, rgb(), hsl(), or oklch().');
}

function relativeLuminanceRgb(r255: number, g255: number, b255: number): number {
  return (
    0.2126 * srgbToLinear(r255 / 255) +
    0.7152 * srgbToLinear(g255 / 255) +
    0.0722 * srgbToLinear(b255 / 255)
  );
}

export function wcagContrast(
  fg: { r: number; g: number; b: number },
  bg: { r: number; g: number; b: number }
): ContrastResult {
  const l1 = relativeLuminanceRgb(fg.r, fg.g, fg.b);
  const l2 = relativeLuminanceRgb(bg.r, bg.g, bg.b);
  const ratio =
    Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) /
    100;
  return {
    ratio,
    aa: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaa: ratio >= 7,
  };
}

function toHexByte(n: number): string {
  return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
}

/**
 * Parses any supported CSS colour string and converts it to HEX, RGB, HSL, OKLCH,
 * and WCAG contrast ratios against white and black.
 */
export function convertColor(input: string): ColorConversionResult {
  const { rgba, clipped } = parseColorInput(input);
  const hasAlpha = rgba.a < 0.999;

  const baseHex = `#${toHexByte(rgba.r)}${toHexByte(rgba.g)}${toHexByte(rgba.b)}`;
  const hex = hasAlpha
    ? `${baseHex}${toHexByte(Math.round(rgba.a * 255))}`
    : baseHex;

  const rgbCss = hasAlpha
    ? `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${Number(rgba.a.toFixed(2))})`
    : `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`;

  const hsl = rgbToHsl(rgba.r, rgba.g, rgba.b);
  const hslCss = hasAlpha
    ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${Number(rgba.a.toFixed(2))})`
    : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;

  const lch = srgbToOklch(rgba.r, rgba.g, rgba.b);
  const lPct = (lch.L * 100).toFixed(2);
  const cStr = lch.C.toFixed(4);
  const hStr = lch.C < 0.0001 ? '0' : lch.H.toFixed(2);
  const oklchCss = hasAlpha
    ? `oklch(${lPct}% ${cStr} ${hStr} / ${Number(rgba.a.toFixed(2))})`
    : `oklch(${lPct}% ${cStr} ${hStr})`;

  // Composite translucent colour over white/black when alpha < 1 for contrast evaluation
  const blendOver = (bgByte: number) => ({
    r: rgba.r * rgba.a + bgByte * (1 - rgba.a),
    g: rgba.g * rgba.a + bgByte * (1 - rgba.a),
    b: rgba.b * rgba.a + bgByte * (1 - rgba.a),
  });

  return {
    rgba,
    hex,
    rgbCss,
    hslCss,
    oklchCss,
    clipped,
    onWhite: wcagContrast(blendOver(255), { r: 255, g: 255, b: 255 }),
    onBlack: wcagContrast(blendOver(0), { r: 0, g: 0, b: 0 }),
  };
}
