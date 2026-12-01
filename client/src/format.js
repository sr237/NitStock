// Format values shown in the app's tables.
export function money(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function date(value) {
  return value ? new Date(value).toLocaleDateString('en-IN') : '—';
}
