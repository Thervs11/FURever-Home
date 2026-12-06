function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function submittedDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function ageLabel(months) {
  if (!Number.isFinite(months) || months < 0) return 'Age unavailable';
  if (months < 12) return `${months} month${months === 1 ? '' : 's'}`;
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  return remainingMonths ? `${years} yr ${remainingMonths} mo` : `${years} year${years === 1 ? '' : 's'}`;
}

function listingRows(listings) {
  return listings.map((listing) => {
    const location = [listing.city, listing.province].filter(Boolean).join(', ') || 'Location unavailable';
    const breed = listing.breed || 'Breed unavailable';
    const details = [listing.species, breed, ageLabel(listing.age_months), listing.gender].filter(Boolean).join(' · ');
    return `<tr><td><div class="admin-listing-pet"><div class="admin-listing-no-photo" role="img" aria-label="No uploaded photos available"><span aria-hidden="true">▧</span><small>No uploaded photos available</small></div><div><strong>${safe(listing.name || 'Unnamed pet')}</strong><small>${safe(details)}</small></div></div></td><td>${safe(listing.lister?.full_name || 'Lister information unavailable')}</td><td>${safe(location)}</td><td>${safe(submittedDate(listing.created_at))}</td><td><span class="status status-${safe(listing.status)}">${safe(listing.status)}</span></td></tr>`;
  }).join('');
}

function resultContent(data, { search, status }) {
  if (data.state === 'loading') return '<div class="table-empty" role="status">Loading pet listings from Supabase…</div>';
  if (data.state === 'error') return `<div class="table-empty users-error" role="alert">${safe(data.message)}<br /><button class="button button-outline" type="button" data-listings-retry>Retry</button></div>`;
  if (data.state === 'empty') {
    const message = search || status
      ? 'No pet listings match the current search and status filter.'
      : 'No pet listings are available to this Admin session.';
    return `<div class="table-empty" role="status">${message}</div>`;
  }
  return `<table class="data-table admin-listings-table"><thead><tr><th>PET</th><th>LISTER</th><th>LOCATION</th><th>SUBMITTED</th><th>STATUS</th></tr></thead><tbody>${listingRows(data.listings)}</tbody></table>`;
}

export function listingQueueStatus(data) {
  if (data.state === 'loading') return { state: 'loading', label: 'Loading' };
  if (data.state === 'error') return { state: 'error', label: 'Error' };
  return { state: 'success', label: 'Live' };
}

export function renderListingsQueue(data, { search = '', status = '', limit = 20, offset = 0 } = {}) {
  const total = Number.isSafeInteger(data.totalCount) ? data.totalCount : null;
  const rows = data.state === 'success' ? data.listings || [] : [];
  const first = rows.length ? offset + 1 : 0;
  const last = rows.length ? Math.min(offset + rows.length, total ?? 0) : 0;
  const pageCount = total === null ? 0 : Math.ceil(total / limit);
  const pageNumber = pageCount ? Math.floor(offset / limit) + 1 : 0;
  const loading = data.state === 'loading';
  const count = loading ? 'Loading listings…' : total === null ? 'Listing count unavailable' : `${first}–${last} of ${total} listings`;
  const options = [
    ['', 'All statuses'],
    ['pending', 'Pending'],
    ['approved', 'Approved'],
    ['rejected', 'Rejected'],
    ['adopted', 'Adopted'],
    ['archived', 'Archived'],
  ];

  return `<div class="toolbar admin-listings-toolbar"><label class="search-wrap"><span aria-hidden="true">⌕</span><input class="search-input" id="listings-search" type="search" value="${safe(search)}" placeholder="Search pet, breed, or location" autocomplete="off" aria-label="Search listings by pet or listing details" /></label><label class="users-filter-label" for="listings-status">Status</label><select class="select-input" id="listings-status" aria-label="Filter pet listings by status">${options.map(([value, label]) => `<option value="${value}"${status === value ? ' selected' : ''}>${label}</option>`).join('')}</select><span class="toolbar-spacer"></span><span class="users-page-size">${limit} per page</span></div>
    <div class="table-card users-table-card"><div class="table-scroll">${resultContent(data, { search, status })}</div><div class="table-foot"><span>${safe(count)}</span><div class="users-pagination"><button class="button button-outline" type="button" data-listings-page="previous"${offset <= 0 || loading || !total ? ' disabled' : ''}>Previous</button><span>${pageCount ? `Page ${pageNumber} of ${pageCount}` : 'Page 0 of 0'}</span><button class="button button-outline" type="button" data-listings-page="next"${!total || offset + limit >= total || loading ? ' disabled' : ''}>Next</button></div></div></div>`;
}
