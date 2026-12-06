function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

export function renderOverviewMetric(label, result, caption, icon, { retry = false } = {}) {
  const value = result.state === 'success' ? result.count : result.state === 'loading' ? '…' : '—';
  const note = result.state === 'error'
    ? `${safe(result.message)}${retry ? ' <button class="overview-retry" data-retry-overview>Retry</button>' : ''}`
    : result.state === 'loading' ? 'Loading from Supabase…' : safe(caption);
  const alertAttribute = result.state === 'error' ? ' role="alert"' : '';
  return `<article class="metric-card"><div class="metric-top"><span>${safe(label)}</span><span class="metric-icon">${icon}</span></div><div class="metric-number">${safe(value)}</div><div class="metric-caption" data-state="${safe(result.state)}"${alertAttribute}>${note}</div></article>`;
}
