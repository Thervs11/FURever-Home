function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function dateLabel(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function verificationReviewHash(requestId) {
  return `#verification-review:${encodeURIComponent(requestId)}`;
}

export function verificationStatus(queue) {
  if (queue.state === 'loading') return { state: 'loading', label: 'Loading' };
  if ((queue.state === 'success' && !queue.applicantError) || queue.state === 'empty') {
    return { state: 'success', label: 'Live' };
  }
  return { state: 'error', label: 'Error' };
}

export function renderVerificationQueue(queue) {
  let contents;
  if (queue.state === 'loading') {
    contents = '<div class="table-empty" role="status">Loading pending verification requests from Supabase…</div>';
  } else if (queue.state === 'error') {
    contents = `<div class="table-empty users-error" role="alert">${safe(queue.message)}<br /><button class="button button-outline" type="button" data-verification-retry>Retry</button></div>`;
  } else if (queue.state === 'empty') {
    contents = '<div class="table-empty">No pending verification requests.</div>';
  } else {
    const notice = queue.applicantError
      ? `<div class="table-empty users-error" role="alert">Applicant names and emails could not be loaded. ${safe(queue.applicantError)} <button class="button button-outline" type="button" data-verification-retry>Retry</button></div>`
      : '';
    const rows = queue.requests.map((request) => {
      const applicant = request.applicant;
      const name = applicant?.full_name || 'Applicant information unavailable';
      const email = applicant?.email || 'Email unavailable';
      return `<tr><td><div class="user-cell"><span class="user-initial" aria-hidden="true">${safe(name.trim().charAt(0).toUpperCase() || '?')}</span><div><strong>${safe(name)}</strong><small>${safe(email)}</small></div></div></td><td>${safe(dateLabel(request.created_at))}</td><td><span class="user-role-chip">${safe(request.status)}</span></td><td><button class="table-button" type="button" data-verification-review="${safe(request.id)}">Open review</button></td></tr>`;
    }).join('');
    contents = `${notice}<table class="data-table"><thead><tr><th>APPLICANT</th><th>SUBMITTED</th><th>STATUS</th><th><span class="sr-only">REVIEW</span></th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  const count = queue.state === 'loading'
    ? 'Loading requests…'
    : queue.state === 'success'
      ? `${queue.requests.length} pending request${queue.requests.length === 1 ? '' : 's'}`
      : queue.state === 'empty' ? '0 pending requests' : 'Request count unavailable';

  return `<div class="table-card users-table-card"><div class="table-scroll">${contents}</div><div class="table-foot"><span>${safe(count)}</span><span>Identity documents are not loaded in this queue</span></div></div>`;
}

export function renderVerificationReview(requestId) {
  if (!requestId) {
    return '<section class="detail-card"><div class="overview-state">Select a request from the pending verification queue.</div></section>';
  }
  return `<section class="detail-card"><div class="overview-state">Request selected: <strong>${safe(requestId)}</strong><br />Document access and review actions are not part of this queue milestone.</div></section>`;
}
