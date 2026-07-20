/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

function formatFiniteJavaFloatingPoint(
  value: number,
  maximumPrecision: number,
  narrow: (candidate: number) => number,
): string {
  const negative = value < 0;
  const absoluteValue = Math.abs(value);
  let precision = maximumPrecision;

  for (let candidatePrecision = 1; candidatePrecision <= maximumPrecision; candidatePrecision++) {
    const candidate = Number(absoluteValue.toPrecision(candidatePrecision));

    if (Object.is(narrow(candidate), absoluteValue)) {
      precision = candidatePrecision;
      break;
    }
  }

  const shortestExponential = absoluteValue.toExponential();
  const exponent = Number(shortestExponential.slice(shortestExponential.indexOf("e") + 1));
  const scientific = exponent < -3 || exponent >= 7;

  if (scientific && precision === 1) {
    precision = 2;
  }

  const [mantissa = "0", exponentText = "0"] = absoluteValue
    .toExponential(precision - 1)
    .split("e");
  const digits = mantissa.replace(".", "");
  const decimalExponent = Number(exponentText);
  let text: string;

  if (decimalExponent >= -3 && decimalExponent < 7) {
    const integerDigits = decimalExponent + 1;

    if (integerDigits <= 0) {
      text = `0.${"0".repeat(-integerDigits)}${digits}`;
    } else if (integerDigits >= digits.length) {
      text = `${digits}${"0".repeat(integerDigits - digits.length)}.0`;
    } else {
      text = `${digits.slice(0, integerDigits)}.${digits.slice(integerDigits)}`;
    }
  } else {
    text = `${digits[0]}.${digits.slice(1)}E${decimalExponent}`;
  }

  return negative ? `-${text}` : text;
}

function formatSpecialJavaFloatingPoint(value: number): string | null {
  if (Number.isNaN(value)) {
    return "NaN";
  }
  if (value === Number.POSITIVE_INFINITY) {
    return "Infinity";
  }
  if (value === Number.NEGATIVE_INFINITY) {
    return "-Infinity";
  }
  if (Object.is(value, -0)) {
    return "-0.0";
  }
  if (value === 0) {
    return "0.0";
  }
  return null;
}

export function formatJavaDouble(value: number): string {
  return (
    formatSpecialJavaFloatingPoint(value) ??
    formatFiniteJavaFloatingPoint(value, 17, (candidate) => candidate)
  );
}

export function formatJavaFloat(value: number): string {
  const narrowedValue = Math.fround(value);

  return (
    formatSpecialJavaFloatingPoint(narrowedValue) ??
    formatFiniteJavaFloatingPoint(narrowedValue, 9, Math.fround)
  );
}
