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
    return `<tr><td><div class="admin-listing-pet"><div class="admin-listing-no-photo" role="img" aria-label="No uploaded photos available"><span aria-hidden="true">▧</span><small>No uploaded photos available</small></div><div><button class="table-button admin-listing-detail-link" type="button" data-listing-detail="${safe(listing.id)}">${safe(listing.name || 'Unnamed pet')}</button><small>${safe(details)}</small></div></div></td><td>${safe(listing.lister?.full_name || 'Lister information unavailable')}</td><td>${safe(location)}</td><td>${safe(submittedDate(listing.created_at))}</td><td><span class="status status-${safe(listing.status)}">${safe(listing.status)}</span></td></tr>`;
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

function valueLabel(value) {
  return value === null || value === undefined || String(value).trim() === '' ? 'Not provided' : String(value);
}

function dateLabel(value) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'Not provided' : date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function ageDetail(months) {
  if (!Number.isInteger(months) || months < 0) return 'Not provided';
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  const friendly = years && remainder
    ? `${years} year${years === 1 ? '' : 's'} ${remainder} month${remainder === 1 ? '' : 's'}`
    : years ? `${years} year${years === 1 ? '' : 's'}` : `${months} month${months === 1 ? '' : 's'}`;
  return `${friendly} (${months} month${months === 1 ? '' : 's'})`;
}

function detailField(label, value) {
  return `<div class="detail-field"><small>${safe(label)}</small><strong>${safe(valueLabel(value))}</strong></div>`;
}

function detailState(state, retry = false) {
  const message = safe(state.message || (state.state === 'missing' ? 'This listing was not found or is not available.' : 'Could not load listing details.'));
  return `<section class="detail-card"><div class="overview-state" role="${state.state === 'error' ? 'alert' : 'status'}">${message}</div>${retry ? '<div class="listing-detail-state-actions"><button class="button button-outline" type="button" data-listing-detail-retry>Retry</button></div>' : ''}</section>`;
}

export function listingDetailHash(id) {
  return `#listing-review:${encodeURIComponent(id)}`;
}

export function renderListingDetail(data) {
  if (!data || data.state === 'loading') return '<section class="detail-card"><div class="overview-state" role="status">Loading listing details…</div></section>';
  if (data.state === 'error') return detailState(data, true);
  if (data.state === 'missing') return detailState(data);
  const listing = data.listing;
  if (!listing) return detailState({ state: 'missing', message: 'This listing was not found or is not available.' });
  const location = [listing.address, listing.city, listing.province].map(valueLabel);
  const coordinates = listing.latitude == null && listing.longitude == null
    ? 'Not provided'
    : `${valueLabel(listing.latitude)}, ${valueLabel(listing.longitude)}`;
  const lister = listing.lister;
  const listerSection = data.listerError
    ? `<p class="listing-lister-message" role="status">Lister information could not be loaded. ${safe(data.listerError)}</p>`
    : lister
      ? `<div class="detail-fields">${detailField('Full name', lister.full_name)}${detailField('Email', lister.email)}${detailField('User ID', lister.user_id)}</div>`
      : '<p class="listing-lister-message" role="status">Lister information could not be resolved from the Admin directory.</p>';
  return `<div class="listing-detail-layout">
    <div class="detail-stack">
      <section class="detail-card"><h2>Pet Information</h2><div class="detail-fields">${detailField('Pet name', listing.name)}${detailField('Species', listing.species)}${detailField('Breed', listing.breed)}${detailField('Age', ageDetail(listing.age_months))}${detailField('Age in months', listing.age_months)}${detailField('Gender', listing.gender)}${detailField('Health status', listing.health_status)}${detailField('Vaccination status', listing.vaccination_status)}<div class="detail-field listing-description"><small>Description</small><strong>${safe(valueLabel(listing.description))}</strong></div></div></section>
      <section class="detail-card"><h2>Listing Information</h2><div class="detail-fields">${detailField('Status', listing.status)}${detailField('Submitted', dateLabel(listing.created_at))}${detailField('Last updated', dateLabel(listing.updated_at))}${detailField('Reviewed date', dateLabel(listing.reviewed_at))}${detailField('Reviewer UUID', listing.reviewed_by)}</div></section>
      <section class="detail-card"><h2>Location</h2><div class="detail-fields">${detailField('Address', location[0])}${detailField('City', location[1])}${detailField('Province', location[2])}${detailField('Latitude, longitude', coordinates)}</div></section>
    </div>
    <aside class="detail-stack"><section class="detail-card"><h2>Lister Information</h2>${listerSection}</section><section class="detail-card"><h2>Photos</h2><div class="listing-no-photos" role="status">No uploaded photos available</div></section></aside>
  </div>`;
}
