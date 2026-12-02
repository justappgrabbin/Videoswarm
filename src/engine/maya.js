/**
 * Native Maya Vigesimal Arithmetic, Long Count & Tzolk'in Calculation System (Section 7)
 *
 * Grounded in John E. Teeple, "Maya Astronomy" (1931):
 *   - Three-symbol vigesimal digit representation: Dot = 1, Bar = 5, Shell = 0 (d = 5b + o)
 *   - Pure base-20 positional place-by-place addition, subtraction, carry & borrow (BigInt-safe)
 *   - Calendrical Tun-based Long Count (18 uinals = 1 tun = 360 kins; 20 kins = 1 uinal)
 *   - Elapsed counting principle: completed transitions registered only after full execution,
 *     distinct from the currently occupied position
 *   - Tzolk'in 260-day cycle: c13 = t mod 13, c20 = t mod 20, LCM(13, 20) = 260
 *   - Direct CRT cycle-distance resolution: Δ = (40·δ13 + 221·δ20) mod 260
 *   - Dresden Eclipse (405 moons = 11,960 days) & Venus (584 days = 236+90+8+250; 37,960 grand round)
 *     without fabricating unverified historical correction schedules.
 */

export const TZOLKIN_DAY_NAMES = Object.freeze([
  'Imix', 'Ik', 'Akbal', 'Kan', 'Chicchan',
  'Cimi', 'Manik', 'Lamat', 'Muluc', 'Oc',
  'Chuen', 'Eb', 'Ben', 'Ix', 'Men',
  'Cib', 'Caban', 'Etznab', 'Cauac', 'Ahau',
]);

export const HAAB_MONTH_NAMES = Object.freeze([
  'Pop', 'Uo', 'Zip', 'Zotz', 'Tzec', 'Xul',
  'Yaxkin', 'Mol', 'Chen', 'Yax', 'Zac', 'Ceh',
  'Mac', 'Kankin', 'Muan', 'Pax', 'Kayab', 'Cumku', 'Uayeb',
]);

// Standard Long Count reference epoch: 0.0.0.0.0 = 4 Ahau 8 Cumku (GMT 584283)
export const MAYA_EPOCH_REFERENCE = Object.freeze({
  longCount: [0, 0, 0, 0, 0],
  tzolkinC13: 3, // 0-indexed -> Traditional 4
  tzolkinC20: 19, // 0-indexed -> Ahau
  tzolkinLabel: '4 Ahau',
  haabLabel: '8 Cumku',
  gmtCorrelation: 584283,
});

// ---------------------------------------------------------------------------
// 1. THREE-SYMBOL VIGESIMAL DIGIT (d = 5b + o, b ∈ [0..3], o ∈ [0..4])
// ---------------------------------------------------------------------------

export function encodeMayaDigit(d) {
  const val = Math.floor(Number(d));
  if (!Number.isInteger(val) || val < 0 || val > 19) {
    throw new RangeError(`MAYA_DIGIT_OUT_OF_RANGE: expected 0..19, got ${d}`);
  }
  const bars = Math.floor(val / 5);
  const dots = val % 5;
  const isShell = val === 0;
  const dotGlyph = dots > 0 ? '•'.repeat(dots) : '';
  const barGlyph = bars > 0 ? '━'.repeat(bars) : '';
  const glyph = isShell ? '◎' : `${dotGlyph}${barGlyph}`;
  return {
    value: val,
    bars,
    dots,
    isShell,
    glyph,
  };
}

export function decodeMayaDigit(bars, dots) {
  if (!Number.isInteger(bars) || bars < 0 || bars > 3) {
    throw new RangeError(`MAYA_BARS_OUT_OF_RANGE: expected 0..3, got ${bars}`);
  }
  if (!Number.isInteger(dots) || dots < 0 || dots > 4) {
    throw new RangeError(`MAYA_DOTS_OUT_OF_RANGE: expected 0..4, got ${dots}`);
  }
  return 5 * bars + dots;
}

// ---------------------------------------------------------------------------
// 2. PURE BASE-20 POSITIONAL ARITHMETIC (Native Place-by-Place Carry/Borrow)
//    Places array is stored least-significant first: [ones, twenties, fourHundreds, ...]
// ---------------------------------------------------------------------------

export function toVigesimalPlaces(value) {
  let n = BigInt(value);
  if (n < 0n) {
    throw new RangeError(`VIGESIMAL_NEGATIVE_UNSUPPORTED: ${value}`);
  }
  if (n === 0n) return [encodeMayaDigit(0)];
  const places = [];
  while (n > 0n) {
    const rem = Number(n % 20n);
    places.push(encodeMayaDigit(rem));
    n = n / 20n;
  }
  return places;
}

export function fromVigesimalPlaces(places) {
  if (!Array.isArray(places) || places.length === 0) return 0n;
  let total = 0n;
  let weight = 1n;
  for (let i = 0; i < places.length; i++) {
    const d = typeof places[i] === 'number' ? places[i] : places[i].value;
    total += BigInt(d) * weight;
    weight *= 20n;
  }
  return total;
}

/**
 * Native place-by-place vigesimal addition with explicit carry count (no flat integer conversion).
 */
export function addVigesimal(placesA, placesB) {
  const len = Math.max(placesA.length, placesB.length);
  const out = [];
  let carry = 0;
  let carriesPerformed = 0;

  for (let i = 0; i < len || carry > 0; i++) {
    const a = i < placesA.length ? (typeof placesA[i] === 'number' ? placesA[i] : placesA[i].value) : 0;
    const b = i < placesB.length ? (typeof placesB[i] === 'number' ? placesB[i] : placesB[i].value) : 0;
    const sum = a + b + carry;
    if (sum >= 20) {
      carry = Math.floor(sum / 20);
      carriesPerformed += 1;
      out.push(encodeMayaDigit(sum % 20));
    } else {
      carry = 0;
      out.push(encodeMayaDigit(sum));
    }
  }

  return { places: out, carriesPerformed };
}

/**
 * Native place-by-place vigesimal subtraction (A >= B) with explicit borrow count.
 */
export function subtractVigesimal(placesA, placesB) {
  const valA = fromVigesimalPlaces(placesA);
  const valB = fromVigesimalPlaces(placesB);
  if (valA < valB) {
    throw new RangeError('VIGESIMAL_UNDERFLOW: minuend must be >= subtrahend');
  }
  const len = Math.max(placesA.length, placesB.length);
  const out = [];
  let borrow = 0;
  let borrowsPerformed = 0;

  for (let i = 0; i < len; i++) {
    const a = i < placesA.length ? (typeof placesA[i] === 'number' ? placesA[i] : placesA[i].value) : 0;
    const b = i < placesB.length ? (typeof placesB[i] === 'number' ? placesB[i] : placesB[i].value) : 0;
    let diff = a - b - borrow;
    if (diff < 0) {
      diff += 20;
      borrow = 1;
      borrowsPerformed += 1;
    } else {
      borrow = 0;
    }
    out.push(encodeMayaDigit(diff));
  }

  // Trim trailing high-order shells while preserving at least one shell for 0
  while (out.length > 1 && out[out.length - 1].value === 0) {
    out.pop();
  }

  return { places: out, borrowsPerformed };
}

export function formatVigesimalNotation(places) {
  return places
    .slice()
    .reverse()
    .map((p) => (typeof p === 'number' ? p : p.value))
    .join('.');
}

export function formatVigesimalGlyphs(places) {
  return places
    .slice()
    .reverse()
    .map((p) => (typeof p === 'number' ? encodeMayaDigit(p).glyph : p.glyph))
    .join(' | ');
}

// ---------------------------------------------------------------------------
// 3. CALENDRICAL TUN-BASED LONG COUNT (18 uinals = 1 tun = 360 kins)
//    Distinct from pure base-20 positional vigesimal arithmetic!
// ---------------------------------------------------------------------------

export const LONG_COUNT_WEIGHTS = Object.freeze([144000n, 7200n, 360n, 20n, 1n]);

export function fromLongCount(tuple) {
  if (!Array.isArray(tuple) || tuple.length !== 5) {
    throw new RangeError('LONG_COUNT_FORMAT: expected [baktun, katun, tun, uinal, kin]');
  }
  const [baktun, katun, tun, uinal, kin] = tuple.map((v) => BigInt(v));
  if (uinal < 0n || uinal >= 18n) {
    throw new RangeError(`LONG_COUNT_UINAL_RANGE: uinal must be 0..17, got ${uinal}`);
  }
  if (kin < 0n || kin >= 20n || tun < 0n || tun >= 20n || katun < 0n || katun >= 20n) {
    throw new RangeError(`LONG_COUNT_PLACE_RANGE: katun/tun/kin must be 0..19`);
  }
  return baktun * 144000n + katun * 7200n + tun * 360n + uinal * 20n + kin;
}

export function toLongCount(totalDays) {
  let rem = BigInt(totalDays);
  if (rem < 0n) {
    throw new RangeError(`LONG_COUNT_NEGATIVE: ${totalDays}`);
  }
  const baktun = Number(rem / 144000n);
  rem %= 144000n;
  const katun = Number(rem / 7200n);
  rem %= 7200n;
  const tun = Number(rem / 360n);
  rem %= 360n;
  const uinal = Number(rem / 20n);
  const kin = Number(rem % 20n);

  const tuple = [baktun, katun, tun, uinal, kin];
  return {
    tuple,
    notation: tuple.join('.'),
    places: tuple.map((v) => encodeMayaDigit(Math.min(19, v))),
    totalDays: BigInt(totalDays),
  };
}

// ---------------------------------------------------------------------------
// 4. TZOLK'IN 260-DAY INDEPENDENT CYCLES & DIRECT CRT RESOLUTION
// ---------------------------------------------------------------------------

/**
 * Resolve zero-indexed internal Tzolk'in coordinates (c13, c20) directly for any integer t
 * without traversing preceding days. Traditional 1-indexed presentation applied separately.
 */
export function resolveTzolkin(t, epochOffset = { c13: 0, c20: 0 }) {
  const bigT = BigInt(t);
  const modPos = (v, m) => Number(((v % m) + m) % m);
  const c13 = modPos(bigT + BigInt(epochOffset.c13 || 0), 13n);
  const c20 = modPos(bigT + BigInt(epochOffset.c20 || 0), 20n);
  const cycleIndex = modPos(bigT, 260n);
  return {
    t: bigT,
    c13, // internal 0..12
    c20, // internal 0..19
    cycleIndex, // 0..259
    traditionalNumber: c13 + 1, // 1..13
    dayName: TZOLKIN_DAY_NAMES[c20],
    traditionalLabel: `${c13 + 1} ${TZOLKIN_DAY_NAMES[c20]}`,
    reconstructedCausalHistory: false, // Coordinate resolution != causal history reconstruction
  };
}

/**
 * Resolve Long Count + epoch-anchored Tzolk'in (0.0.0.0.0 = 4 Ahau)
 */
export function resolveLongCountTzolkin(totalDays) {
  const lc = toLongCount(totalDays);
  const tz = resolveTzolkin(totalDays, {
    c13: MAYA_EPOCH_REFERENCE.tzolkinC13,
    c20: MAYA_EPOCH_REFERENCE.tzolkinC20,
  });
  return {
    longCount: lc,
    tzolkin: tz,
  };
}

/**
 * Direct cycle-distance jump using Chinese Remainder Theorem:
 *   Δ = (40·δ13 + 221·δ20) mod 260
 * Executes in O(1) without stepping through intermediate days.
 */
export function tzolkinDirectJump(fromCoord, toCoord) {
  const d13 = (((toCoord.c13 - fromCoord.c13) % 13) + 13) % 13;
  const d20 = (((toCoord.c20 - fromCoord.c20) % 20) + 20) % 20;
  const delta = (40 * d13 + 221 * d20) % 260;
  return {
    delta,
    d13,
    d20,
    operations: 1,
    reconstructedCausalHistory: false,
  };
}

// ---------------------------------------------------------------------------
// 5. ASTRONOMICAL TABLES (Teeple 1931: Dresden Eclipse & Venus Stations)
//    Explicitly retains verified table intervals without inventing correction schedules.
// ---------------------------------------------------------------------------

export const VENUS_SYNODIC_STATIONS = Object.freeze([
  { name: 'Morning Star', durationDays: 236 },
  { name: 'Superior Conjunction', durationDays: 90 },
  { name: 'Evening Star', durationDays: 250 },
  { name: 'Inferior Conjunction', durationDays: 8 },
]);

export const DRESDEN_ECLIPSE_SPEC = Object.freeze({
  totalMoons: 405,
  totalDays: 11960, // 46 × 260 Tzolk'in cycles
  tzolkinMultiples: 46,
  semesterIntervals: [177, 178, 148],
  meanSynodicMonth: 29.530864,
});

export function resolveVenusStation(elapsedDays) {
  const big = BigInt(elapsedDays);
  const synodicPeriod = 584n;
  const grandRound = 37960n; // 65 × 584 = 146 × 260 = 104 × 365
  const dayInCycle = Number(((big % synodicPeriod) + synodicPeriod) % synodicPeriod);
  const dayInGrandRound = Number(((big % grandRound) + grandRound) % grandRound);

  let acc = 0;
  let station = VENUS_SYNODIC_STATIONS[0];
  let dayInStation = dayInCycle;
  for (const st of VENUS_SYNODIC_STATIONS) {
    if (dayInCycle < acc + st.durationDays) {
      station = st;
      dayInStation = dayInCycle - acc;
      break;
    }
    acc += st.durationDays;
  }

  return {
    stationName: station.name,
    dayInStation,
    stationDuration: station.durationDays,
    dayInSynodic584: dayInCycle,
    dayInGrandRound37960: dayInGrandRound,
    completedSynodicCycles: Number(big / synodicPeriod),
    correctionScheduleStatus: 'unresolved-teeple-schedule-not-hardcoded',
  };
}

export function resolveEclipseWindow(elapsedDays) {
  const big = BigInt(elapsedDays);
  const period = BigInt(DRESDEN_ECLIPSE_SPEC.totalDays); // 11960
  const pos = Number(((big % period) + period) % period);
  const approxMoon = Math.floor(pos / DRESDEN_ECLIPSE_SPEC.meanSynodicMonth);
  // Check proximity to standard 177-day (6-moon) eclipse warning window
  const rem177 = pos % 177;
  const inEclipseWarningWindow = rem177 <= 2 || rem177 >= 175;
  return {
    dayInTable11960: pos,
    approxCompletedMoons: approxMoon,
    remInSemester177: rem177,
    inEclipseWarningWindow,
  };
}

// ---------------------------------------------------------------------------
// 6. ELAPSED COUNTING REGISTER (Distinguishes Occupied Position vs Completed Count)
// ---------------------------------------------------------------------------

export class ElapsedMayaCounter {
  constructor(initialCompleted = 0n, initialOccupied = 0) {
    this.completedPlaces = toVigesimalPlaces(initialCompleted);
    this.occupiedPosition = initialOccupied;
    this.pendingTransition = false;
  }

  beginTransition(nextPosition) {
    this.occupiedPosition = nextPosition;
    this.pendingTransition = true;
  }

  /**
   * Elapsed counting principle: completed count increments ONLY when a transition completes!
   */
  completeTransition() {
    if (!this.pendingTransition) return false;
    const { places } = addVigesimal(this.completedPlaces, [encodeMayaDigit(1)]);
    this.completedPlaces = places;
    this.pendingTransition = false;
    return true;
  }

  getCompletedValue() {
    return fromVigesimalPlaces(this.completedPlaces);
  }

  getTzolkinCoordinate() {
    return resolveTzolkin(this.getCompletedValue());
  }

  serialize() {
    return {
      occupiedPosition: this.occupiedPosition,
      pendingTransition: this.pendingTransition,
      completedValue: this.getCompletedValue().toString(),
      completedNotation: formatVigesimalNotation(this.completedPlaces),
      completedGlyphs: formatVigesimalGlyphs(this.completedPlaces),
      places: this.completedPlaces.map((p) => ({ ...p })),
    };
  }
}
