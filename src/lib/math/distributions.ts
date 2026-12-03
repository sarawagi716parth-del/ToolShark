const SQRT2 = Math.SQRT2;

/**
 * Complementary error function erfc(x) using W. J. Cody's rational Chebyshev approximation,
 * accurate to ~1e-15 across all real inputs.
 */
function erfcCody(x: number): number {
  const absX = Math.abs(x);

  if (absX < 0.46875) {
    const p = [
      3.1611237438705656,
      1.1386415415105016e2,
      3.7748523768530202e2,
      3.2093775891384695e3,
      1.8577770618460315e-1,
    ];
    const q = [
      2.3601290952344121e1,
      2.4402463793444417e2,
      1.2826165260773723e3,
      2.8442368334391706e3,
    ];
    const z2 = x * x;
    let num = p[4] * z2;
    let den = z2;
    for (let i = 0; i < 3; i++) {
      num = (num + p[i]) * z2;
      den = (den + q[i]) * z2;
    }
    const erfVal = (x * (num + p[3])) / (den + q[3]);
    return 1 - erfVal;
  }

  let res: number;
  if (absX <= 4.0) {
    const p = [
      5.6418849698867008e-1,
      8.8831497943883759,
      6.611919063714163e1,
      2.9863513819740013e2,
      8.8195222124176909e2,
      1.7120476126340706e3,
      2.0510783778260715e3,
      1.2303393547979972e3,
      2.1531153547440385e-8,
    ];
    const q = [
      1.5744926110709835e1,
      1.176939508913125e2,
      5.3718110186200986e2,
      1.6213895745666902e3,
      3.2907992357334596e3,
      4.3626190901432472e3,
      3.4393676741437216e3,
      1.2303385119073442e3,
    ];
    let num = p[8] * absX;
    let den = absX;
    for (let i = 0; i < 7; i++) {
      num = (num + p[i]) * absX;
      den = (den + q[i]) * absX;
    }
    res = ((num + p[7]) / (den + q[7])) * Math.exp(-absX * absX);
  } else if (absX < 26.6) {
    const p = [
      3.0532663496123234e-1,
      3.6034489994980444e-1,
      1.2578172611122925e-1,
      1.6083785148742277e-2,
      6.587491615298378e-4,
      1.6315387137302098e-2,
    ];
    const q = [
      2.5685201922898223,
      1.8729528499234605,
      5.2790510295142841e-1,
      6.051834131244132e-2,
      2.3352049762686919e-3,
    ];
    const z2 = 1 / (absX * absX);
    let num = p[5] * z2;
    let den = z2;
    for (let i = 0; i < 4; i++) {
      num = (num + p[i]) * z2;
      den = (den + q[i]) * z2;
    }
    const r = (z2 * (num + p[4])) / (den + q[4]);
    res = (Math.exp(-absX * absX) * (1 / Math.sqrt(Math.PI) - r)) / absX;
  } else {
    res = 0;
  }

  return x < 0 ? 2 - res : res;
}

/**
 * Standard normal cumulative distribution function Phi(z).
 */
export function normalCdf(z: number): number {
  if (!Number.isFinite(z)) {
    throw new Error('z-score must be a finite number.');
  }
  if (z === 0) return 0.5;
  return 0.5 * erfcCody(-z / SQRT2);
}

/**
 * Natural logarithm of the Gamma function using the Lanczos approximation.
 */
function logGamma(z: number): number {
  const coefficients = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return (
      Math.log(Math.PI) -
      Math.log(Math.sin(Math.PI * z)) -
      logGamma(1 - z)
    );
  }
  const shifted = z - 1;
  let x = coefficients[0];
  for (let i = 1; i < coefficients.length; i++) {
    x += coefficients[i] / (shifted + i);
  }
  const t = shifted + 7.5;
  return (
    0.5 * Math.log(2 * Math.PI) +
    (shifted + 0.5) * Math.log(t) -
    t +
    Math.log(x)
  );
}

/**
 * Continued fraction for the regularized incomplete beta function using modified Lentz's method.
 */
function betaContinuedFraction(x: number, a: number, b: number): number {
  const maxIterations = 300;
  const eps = 3e-14;
  const fpMin = 1e-300;

  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIterations; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < eps) {
      break;
    }
  }
  return h;
}

/**
 * Regularized incomplete beta function I_x(a, b).
 */
export function betaInc(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  const bt = Math.exp(
    logGamma(a + b) -
      logGamma(a) -
      logGamma(b) +
      a * Math.log(x) +
      b * Math.log(1 - x)
  );

  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuedFraction(x, a, b)) / a;
  }
  return 1 - (bt * betaContinuedFraction(1 - x, b, a)) / b;
}

/**
 * Cumulative distribution function of Student's t-distribution with df degrees of freedom.
 */
export function studentTCdf(t: number, df: number): number {
  if (!Number.isFinite(t)) {
    throw new Error('t-score must be a finite number.');
  }
  if (!Number.isFinite(df) || df <= 0) {
    throw new Error('Degrees of freedom must be greater than 0.');
  }
  if (t === 0) return 0.5;

  const x = df / (df + t * t);
  const ib = betaInc(x, df / 2, 0.5);
  return t > 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

/**
 * Inverse CDF (quantile function) of Student's t-distribution using bisection.
 */
export function studentTInv(p: number, df: number): number {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) {
    throw new Error('Probability p must be strictly between 0 and 1.');
  }
  if (!Number.isFinite(df) || df <= 0) {
    throw new Error('Degrees of freedom must be greater than 0.');
  }
  if (p === 0.5) return 0;

  const sign = p < 0.5 ? -1 : 1;
  const targetP = p < 0.5 ? 1 - p : p;

  let low = 0;
  let high = 1;
  while (studentTCdf(high, df) < targetP) {
    high *= 2;
    if (high > 1e12) break;
  }

  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (low + high);
    if (studentTCdf(mid, df) < targetP) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return sign * 0.5 * (low + high);
}
