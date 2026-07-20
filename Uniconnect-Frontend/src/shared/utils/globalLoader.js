let pendingCount = 0;
const listeners = new Set();

function emit() {
  for (const listener of listeners) {
    listener(pendingCount > 0);
  }
}

export function beginGlobalLoading() {
  pendingCount += 1;
  emit();
}

export function endGlobalLoading() {
  pendingCount = Math.max(0, pendingCount - 1);
  emit();
}

export function subscribeGlobalLoading(listener) {
  listeners.add(listener);
  listener(pendingCount > 0);
  return () => listeners.delete(listener);
}
