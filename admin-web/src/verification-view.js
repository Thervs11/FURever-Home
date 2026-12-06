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

export function renderVerificationReview(requestId, state = { state: 'loading' }, actionState = { state: 'idle' }, rejectionReason = '') {
  if (!requestId) {
    return '<section class="detail-card"><div class="overview-state">Select a request from the pending verification queue.</div></section>';
  }
  if (state.state === 'loading') {
    return '<section class="detail-card"><div class="overview-state" role="status">Loading verification request and secure document previews…</div></section>';
  }
  const labels = { front: 'Front ID', back: 'Back ID', selfie: 'Selfie holding ID' };
  const cards = Object.entries(labels).map(([key, label]) => {
    const document = state.documents?.[key];
    let preview;
    if (document?.state === 'success' && document.url) {
      preview = `<div class="verification-document-preview"><img src="${safe(document.url)}" alt="${safe(label)} document preview" referrerpolicy="no-referrer" data-document-image /><div class="document-unavailable verification-image-error" hidden><span aria-hidden="true">!</span><strong>Preview could not be displayed</strong><small>Generate a fresh secure preview and try again.</small><button class="button button-outline" type="button" data-document-retry>Reload preview</button></div></div>`;
    } else {
      const unavailableMessage = document?.message || (state.state === 'error' ? 'Preview unavailable until request metadata is verified.' : 'This document is not available.');
      preview = `<div class="document-unavailable"><span aria-hidden="true">!</span><strong>${safe(unavailableMessage)}</strong></div>`;
    }
    return `<article class="verification-document-card"><h3>${safe(label)}</h3>${preview}</article>`;
  }).join('');
  const partial = state.state === 'partial'
    ? '<div class="callout" role="status">One or more secure previews could not be generated. Retry to load all three documents.</div><button class="button button-outline verification-document-retry" type="button" data-document-retry>Retry all previews</button>'
    : '';
  const error = state.state === 'error'
    ? `<div class="overview-state users-error" role="alert">${safe(state.message || 'Could not load verification documents.')}<br /><button class="button button-outline" type="button" data-document-retry>Retry</button></div>`
    : '';
  const actions = ['success', 'partial'].includes(state.state)
    ? `<section class="verification-actions" aria-labelledby="verification-actions-title"><div><h2 id="verification-actions-title">Review decision</h2><p>Only an authorized Admin can submit this decision.</p></div>${actionState.state === 'error' || actionState.state === 'stale' ? `<div class="overview-state users-error" role="alert">${safe(actionState.message)}</div>` : ''}${actionState.state === 'stale' ? '<button class="button button-outline" type="button" data-go="verification">Return to queue</button>' : `${actionState.state === 'processing' ? '<div class="overview-state" role="status">Saving review decision…</div>' : ''}<label class="field-label" for="verification-rejection-reason">Rejection reason</label><textarea id="verification-rejection-reason" class="review-notes" data-rejection-reason rows="3" placeholder="Explain why this verification request is being rejected" ${actionState.state === 'processing' ? 'disabled' : ''}>${safe(rejectionReason)}</textarea><p class="field-hint">Required when rejecting a request.</p><div class="verification-action-buttons"><button class="button button-primary" type="button" data-review-action="approved" ${actionState.state === 'processing' ? 'disabled' : ''}>Approve</button><button class="button button-danger" type="button" data-review-action="rejected" ${actionState.state === 'processing' ? 'disabled' : ''}>Reject</button></div>`}</section>`
    : '';
  return `<section class="detail-card verification-review-card"><div class="verification-review-heading"><div><h2>Identity documents</h2><p>Secure previews expire after 60 seconds. Reload a preview if it expires.</p></div>${state.state === 'success' ? '<button class="button button-outline" type="button" data-document-retry>Refresh previews</button>' : ''}</div>${error}${partial}${actions}<div class="verification-document-grid">${cards}</div></section>`;
}
