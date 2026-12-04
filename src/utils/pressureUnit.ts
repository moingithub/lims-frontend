/** Set to `false` to disable PSIA → PSIG conversion (revert for customer / PSIA UI). */
export const CONVERT_PSIA_TO_PSIG = true;

export const PSIA_TO_PSIG_OFFSET = 14.696;

export const CHECK_IN_PRESSURE_UNIT = "PSIG" as const;

function isPsiaUnit(unit: string | undefined | null): boolean {
  const normalized = String(unit ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  return normalized === "PSIA" || normalized === "PSI-A";
}

function pressureTextImpliesPsia(pressure: string): boolean {
  return /\bpsia\b/i.test(pressure) || /\bpsi\s*-\s*a\b/i.test(pressure);
}

function parsePressureNumeric(pressure: string): number | null {
  const raw = String(pressure ?? "").trim();
  if (!raw) return null;

  let cleaned = raw
    .replace(/\s*\(?\s*psia\s*\)?/gi, "")
    .replace(/\s*\(?\s*psig\s*\)?/gi, "")
    .replace(/\s*psi\b/gi, "")
    .trim();

  const match = cleaned.match(/^([+-]?(?:\d+\.?\d*|\.\d+))/);
  if (!match) return null;

  const value = Number.parseFloat(match[1]);
  return Number.isFinite(value) ? value : null;
}

function formatPressureNumeric(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}

/**
 * Normalize sample check-in pressure for save/display: always PSIG unit.
 * When CONVERT_PSIA_TO_PSIG is enabled, PSIA readings become PSIG = PSIA − 14.696.
 */
export function normalizePressureForCheckIn(
  pressure: string,
  pressureUnit?: string | null,
): { pressure: string; pressure_unit: typeof CHECK_IN_PRESSURE_UNIT } {
  const rawPressure = String(pressure ?? "").trim();
  const numeric = parsePressureNumeric(rawPressure);
  const shouldConvert =
    CONVERT_PSIA_TO_PSIG &&
    numeric !== null &&
    (isPsiaUnit(pressureUnit) || pressureTextImpliesPsia(rawPressure));

  if (shouldConvert && numeric !== null) {
    return {
      pressure: formatPressureNumeric(numeric - PSIA_TO_PSIG_OFFSET),
      pressure_unit: CHECK_IN_PRESSURE_UNIT,
    };
  }

  if (numeric !== null && pressureTextImpliesPsia(rawPressure)) {
    return {
      pressure: formatPressureNumeric(numeric),
      pressure_unit: CHECK_IN_PRESSURE_UNIT,
    };
  }

  return {
    pressure: rawPressure,
    pressure_unit: CHECK_IN_PRESSURE_UNIT,
  };
}