export function resolve<T, W = T>(next: T | ((value: W) => T), prev: W) {
  if (next instanceof Function) {
    return next(prev);
  } else {
    return next;
  }
}

// Calls every listener even if some of them throw, and returns the collected
// errors so the caller can surface them once everybody has been notified.
// It walks a copy so that a listener re-subscribing itself is not called again
// in the same round, and skips the ones unsubscribed in the meantime.
export function emit<T>(
  listeners: Set<(value: T) => void> | undefined,
  read: () => T,
): unknown[] {
  const errors: unknown[] = [];
  if (!listeners) return errors;
  for (const fn of [...listeners]) {
    if (!listeners.has(fn)) continue;
    try {
      fn(read());
    } catch (error) {
      errors.push(error);
    }
  }
  return errors;
}

// A single error is rethrown untouched; several are grouped so none is lost.
export function throwErrors(errors: unknown[]) {
  if (errors.length === 0) return;
  if (errors.length === 1) throw errors[0];
  throw new AggregateError(errors, "Several subscribers threw an error");
}

// `JSON.stringify` renders Map and Set as `{}`; expose their content instead.
export function stringify(value: unknown): string {
  if (typeof value !== "object") return String(value);
  return JSON.stringify(value, (_key, nested) =>
    nested instanceof Map || nested instanceof Set ? [...nested] : nested,
  );
}
