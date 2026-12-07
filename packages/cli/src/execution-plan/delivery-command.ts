export const MAX_DELIVERY_TIMEOUT_MS = 2 * 60 * 60_000;

export function validDeliveryTimeout(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= 1 &&
    value <= MAX_DELIVERY_TIMEOUT_MS
  );
}

export function commandArguments(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    typeof value[0] === 'string' &&
    value[0].trim() !== '' &&
    value.every(argument => typeof argument === 'string')
  );
}
