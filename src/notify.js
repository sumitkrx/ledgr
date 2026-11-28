// Tiny app-wide toast store: call toast.success('हिंदी', 'English') from anywhere, <Toaster /> shows them.
export let items = [];
let nextId = 1;
export const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(items));

export function toast({ tone = 'success', hi, en, action, duration }) {
  const id = nextId++;
  const ms = duration ?? (tone === 'error' ? 6000 : action ? 5500 : 3200);
  items = [...items.slice(-2), { id, tone, hi, en, action, duration: ms }]; // at most 3 on screen
  emit();
  return id;
}
toast.success = (hi, en, opts) => toast({ ...opts, tone: 'success', hi, en });
toast.error = (hi, en, opts) => toast({ ...opts, tone: 'error', hi, en });
toast.info = (hi, en, opts) => toast({ ...opts, tone: 'info', hi, en });
// Firebase errors: Hindi headline + the technical message underneath
toast.fail = (hi, err) => toast.error(hi, err?.code ? `${err.code}: ${err.message}` : err?.message || String(err));

export function dismiss(id) {
  items = items.filter((t) => t.id !== id);
  emit();
}
