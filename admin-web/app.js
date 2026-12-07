import { loadOverviewData } from './src/overview-data.js';
import { renderOverviewMetric } from './src/overview-view.js';
import { loadAdminUsers, USER_PAGE_SIZE } from './src/users-data.js';
import { renderUserDetails, renderUsersTable } from './src/users-view.js';
import { loadPendingVerificationRequest, loadPendingVerifications, loadVerificationDocuments, reviewVerificationRequest } from './src/verification-data.js';
import { renderVerificationQueue, renderVerificationReview, verificationReviewHash, verificationStatus } from './src/verification-view.js';
import { LISTING_PAGE_SIZE, loadAdminListingDetail, loadAdminListings } from './src/listings-data.js';
import { listingDetailHash, listingQueueStatus, renderListingDetail, renderListingsQueue } from './src/listings-view.js';
import { supabase } from './src/lib/supabase.js';

let page = 'overview';
const content = document.getElementById('page-content');
const toast = document.getElementById('toast');
let toastTimer;

const emptyOverviewData = () => ({
  pendingVerifications: { state: 'loading' },
  pendingListings: { state: 'loading' },
  approvedListings: { state: 'loading' },
  totalReports: { state: 'loading' },
  recentActivity: { state: 'loading' },
  totalUsers: { state: 'loading' },
});
let overviewData = emptyOverviewData();
let overviewRequest = 0;
let overviewPromise = null;
const usersQuery = { search: '', role: '', limit: USER_PAGE_SIZE, offset: 0 };
let usersData = { state: 'loading', users: [], totalCount: null, limit: USER_PAGE_SIZE, offset: 0 };
let usersRequest = 0;
let usersSearchTimer;
let selectedUser = null;
let verificationData = { state: 'loading', requests: [], applicantError: null };
let verificationRequest = 0;
let selectedVerificationId = null;
let verificationDocumentRequest = 0;
let verificationDocumentData = { state: 'loading' };
let verificationActionData = { state: 'idle' };
let verificationRejectionReason = '';
const listingsQuery = { search: '', status: '', limit: LISTING_PAGE_SIZE, offset: 0 };
let listingsData = { state: 'loading', listings: [], totalCount: null, limit: LISTING_PAGE_SIZE, offset: 0 };
let listingsRequest = 0;
let listingsSearchTimer;
let selectedListingId = null;
let listingDetailRequest = 0;
let listingDetailData = { state: 'loading' };

const modules = [
  { id: 'adoptions', icon: '▤', title: 'Adoption monitoring', description: 'Live adoption records are not connected.' },
  { id: 'reports', icon: '!', title: 'Reports and complaints', description: 'Live report records are not connected.' },
  { id: 'analytics', icon: '▥', title: 'Analytics', description: 'Live analytics are not connected.' },
  { id: 'audit', icon: '≡', title: 'Audit logs', description: 'The full audit log is not connected.' },
  { id: 'profile', icon: '⚙', title: 'Profile and Security', description: 'Profile and security details are not connected.' },
  { id: 'staff', icon: 'S', title: 'Staff Management', description: 'Live staff management is not connected.' },
];

function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function heading(kicker, title, subtitle, actions = '') {
  return `<div class="page-heading"><div><p class="eyebrow">${kicker}</p><h1 class="page-title">${title}</h1><p class="page-subtitle">${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`;
}

function setToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
}

function go(next, preserveHash = false) {
  if (next !== 'verification-review') {
    verificationDocumentRequest += 1;
    verificationDocumentData = { state: 'loading' };
    verificationActionData = { state: 'idle' };
    verificationRejectionReason = '';
  }
  if (next !== 'listing-review') {
    listingDetailRequest += 1;
    listingDetailData = { state: 'loading' };
    selectedListingId = null;
  }
  page = next;
  if (!preserveHash) history.replaceState(null, '', `#${next}`);
  render();
  if (next === 'overview') void refreshOverview();
  if (next === 'users') void refreshUsers();
  if (next === 'verification') void refreshVerifications();
  if (next === 'listings') void refreshListings();
  if (next === 'listing-review') void refreshListingDetail();
  if (next === 'verification-review') void refreshVerificationDocuments();
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo(0, 0);
}

function liveMetric(label, result, caption, icon) {
  if (label === 'Total users') {
    return renderOverviewMetric(label, overviewData.totalUsers, 'Current total', icon, { retry: true });
  }
  const value = result.state === 'success' ? result.count : result.state === 'loading' ? '…' : '—';
  const note = result.state === 'error' ? result.message : result.state === 'loading' ? 'Loading from Supabase…' : caption;
  return `<article class="metric-card"><div class="metric-top"><span>${safe(label)}</span><span class="metric-icon">${icon}</span></div><div class="metric-number">${safe(value)}</div><div class="metric-caption" data-state="${safe(result.state)}">${safe(note)}</div></article>`;
}

function overviewPage() {
  const activity = overviewData.recentActivity;
  let activityContent;
  if (activity.state === 'loading') activityContent = '<div class="overview-state" role="status">Loading recent administrative activity…</div>';
  else if (activity.state === 'error') activityContent = `<div class="overview-state overview-error" role="alert">${safe(activity.message)} <button class="overview-retry" data-retry-overview>Retry</button></div>`;
  else if (activity.state === 'empty') activityContent = '<div class="overview-state">No recent administrative activity.</div>';
  else activityContent = activity.items.map((item) => {
    const date = item.created_at ? new Date(item.created_at) : null;
    const dateText = date && !Number.isNaN(date.valueOf()) ? date.toLocaleString() : 'Date unavailable';
    const description = [item.action, item.target_type].filter(Boolean).map(safe).join(' · ') || 'Administrative action';
    return `<div class="activity-row"><span class="activity-icon">•</span><div class="activity-copy">${description}<small>${safe(dateText)}</small></div><span class="activity-dot"></span></div>`;
  }).join('');
  const countText = (result) => result.state === 'success' ? safe(result.count) : result.state === 'loading' ? '…' : '—';
  const countNote = (result) => result.state === 'error'
    ? `<small class="overview-error">${safe(result.message)} <button class="overview-retry" data-retry-overview>Retry</button></small>`
    : `<small>${result.state === 'loading' ? 'Loading…' : 'Current total'}</small>`;
  return `${heading('ADMIN OVERVIEW', 'FURever Home overview', 'Live administrative totals and the latest permitted audit activity.')}
    <div class="metrics-grid">${liveMetric('Total users', { state: 'unavailable' }, 'Unavailable: profile rows are restricted by existing RLS.', '♙')}${liveMetric('Pending ID checks', overviewData.pendingVerifications, 'Awaiting admin review', '✓')}${liveMetric('Active listings', overviewData.approvedListings, 'Listings with approved status', '◇')}${liveMetric('Total Reports', overviewData.totalReports, 'All report records; status is not interpreted', '!')}</div>
    <div class="dashboard-grid"><section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Recent administrative activity</h2><p class="panel-subtitle">Latest permitted audit entries</p></div></div><div class="activity-list">${activityContent}</div></section>
      <section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Review totals</h2><p class="panel-subtitle">Current database counts</p></div></div><div class="queue-list"><div class="queue-item"><span class="activity-icon">✓</span><div class="queue-item-copy"><strong>${countText(overviewData.pendingVerifications)} pending ID checks</strong>${countNote(overviewData.pendingVerifications)}</div><button class="tiny-link" data-go="verification">Open ID verification</button></div><div class="queue-item"><span class="activity-icon">◇</span><div class="queue-item-copy"><strong>${countText(overviewData.pendingListings)} pending listings</strong>${countNote(overviewData.pendingListings)}</div><button class="tiny-link" data-go="listings">Open listings</button></div><div class="queue-item"><span class="activity-icon">!</span><div class="queue-item-copy"><strong>${countText(overviewData.totalReports)} total reports</strong>${countNote(overviewData.totalReports)}</div><button class="tiny-link" data-go="reports">Open reports</button></div></div></section></div>`;
}

function refreshOverview({ force = false, background = false } = {}) {
  if (page !== 'overview' && !background) return;
  if (overviewPromise && !force) return overviewPromise;
  const version = ++overviewRequest;
  overviewData = emptyOverviewData();
  const verificationCount = document.getElementById('pending-verification-nav-count');
  if (verificationCount) verificationCount.hidden = true;
  if (page === 'overview') render();
  overviewPromise = loadOverviewData(supabase).then((data) => {
    if (version !== overviewRequest) return;
    overviewData = data;
    if (verificationCount) {
      verificationCount.hidden = data.pendingVerifications.state !== 'success';
      verificationCount.textContent = data.pendingVerifications.state === 'success' ? String(data.pendingVerifications.count) : '';
    }
    if (page === 'overview') render();
  }).catch(() => {
    if (version !== overviewRequest) return;
    const failure = { state: 'error', message: 'Could not load this Overview section. Retry in a moment.' };
    overviewData = { pendingVerifications: failure, pendingListings: failure, approvedListings: failure, totalReports: failure, recentActivity: failure, totalUsers: failure };
    if (page === 'overview') render();
  }).finally(() => {
    if (version === overviewRequest) overviewPromise = null;
  });
  return overviewPromise;
}

window.addEventListener('admin-session-ready', () => refreshOverview());
window.addEventListener('admin-session-ended', () => {
  overviewRequest += 1;
  overviewPromise = null;
  overviewData = emptyOverviewData();
  usersRequest += 1;
  verificationRequest += 1;
  verificationDocumentRequest += 1;
  listingsRequest += 1;
  listingDetailRequest += 1;
  clearTimeout(usersSearchTimer);
  usersData = { state: 'loading', users: [], totalCount: null, limit: USER_PAGE_SIZE, offset: 0 };
  verificationData = { state: 'loading', requests: [], applicantError: null };
  selectedVerificationId = null;
  verificationDocumentData = { state: 'loading' };
  verificationActionData = { state: 'idle' };
  verificationRejectionReason = '';
  listingsData = { state: 'loading', listings: [], totalCount: null, limit: LISTING_PAGE_SIZE, offset: 0 };
  selectedListingId = null;
  listingDetailData = { state: 'loading' };
  listingsQuery.search = '';
  listingsQuery.status = '';
  listingsQuery.offset = 0;
  usersQuery.search = '';
  usersQuery.role = '';
  usersQuery.offset = 0;
  selectedUser = null;
  clearTimeout(listingsSearchTimer);
});

function emptyModuleMessage(message, detail = 'Live Supabase integration is pending for this module.') {
  return `<section class="detail-card"><div class="overview-state">${safe(message)}<br />${safe(detail)}</div></section>`;
}

function emptyTablePage(title, kicker, explanation, columns, emptyMessage) {
  return `${heading(kicker, title, explanation)}
    <div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr>${columns.map((column) => `<th>${safe(column)}</th>`).join('')}</tr></thead><tbody></tbody></table><div class="table-empty">${safe(emptyMessage)}</div></div><div class="table-foot"><span>0 records displayed</span><span>Not connected to live data</span></div></div>`;
}

function usersPage() {
  return `${heading('PEOPLE', 'User management', 'Search the live account directory and review assigned roles.')}${renderUsersTable(usersData, usersQuery)}`;
}

function userDetailPage() {
  const selectedId = decodeURIComponent(location.hash.split(':')[1] || '');
  const user = selectedUser || usersData.users?.find((item) => item.user_id === selectedId);
  return `${heading('PEOPLE', safe(user?.full_name || 'User details'), 'Account information available from the user directory.', '<button class="button button-outline" data-go="users">← Back to users</button>')}${renderUserDetails(user)}`;
}

function verificationPage() {
  return `${heading('TRUST & SAFETY', 'ID verification queue', 'Pending requests submitted by adopters and pet listers.')}${renderVerificationQueue(verificationData)}`;
}

function verificationReviewPage() {
  return `${heading('TRUST & SAFETY', 'Verification review', selectedVerificationId ? 'Review the identity documents for this pending request.' : 'No verification request is selected.', '<button class="button button-outline" data-go="verification">Back to queue</button>')}${renderVerificationReview(selectedVerificationId, verificationDocumentData, verificationActionData, verificationRejectionReason)}`;
}

async function refreshVerifications() {
  if (page !== 'verification') return;
  const version = ++verificationRequest;
  verificationData = { state: 'loading', requests: [], applicantError: null };
  render();
  const result = await loadPendingVerifications(supabase);
  if (version !== verificationRequest || page !== 'verification') return;
  verificationData = result;
  render();
}

async function refreshListings() {
  if (page !== 'listings') return;
  const version = ++listingsRequest;
  listingsData = {
    state: 'loading', listings: [], totalCount: null,
    limit: listingsQuery.limit, offset: listingsQuery.offset,
  };
  render();
  const result = await loadAdminListings(supabase, listingsQuery);
  if (version !== listingsRequest || page !== 'listings') return;
  if (result.state === 'empty' && listingsQuery.offset > 0) {
    listingsQuery.offset = 0;
    void refreshListings();
    return;
  }
  listingsData = result;
  render();
}

async function refreshListingDetail() {
  if (page !== 'listing-review' || !selectedListingId) return;
  const version = ++listingDetailRequest;
  listingDetailData = { state: 'loading' };
  render();
  const result = await loadAdminListingDetail(supabase, selectedListingId);
  if (version !== listingDetailRequest || page !== 'listing-review') return;
  listingDetailData = result;
  render();
}

async function refreshVerificationDocuments() {
  if (page !== 'verification-review' || !selectedVerificationId) return;
  const version = ++verificationDocumentRequest;
  verificationDocumentData = { state: 'loading' };
  verificationActionData = { state: 'idle' };
  render();
  const requestResult = await loadPendingVerificationRequest(supabase, selectedVerificationId);
  if (version !== verificationDocumentRequest || page !== 'verification-review') return;
  if (requestResult.state !== 'success') {
    verificationDocumentData = requestResult;
    render();
    return;
  }
  const result = await loadVerificationDocuments(supabase, requestResult.request);
  if (version !== verificationDocumentRequest || page !== 'verification-review') return;
  verificationDocumentData = result;
  render();
}

async function submitVerificationReview(decision) {
  if (page !== 'verification-review' || !selectedVerificationId || verificationActionData.state === 'processing') return;
  const rejectionReason = verificationRejectionReason.trim();
  if (decision === 'rejected' && !rejectionReason) {
    verificationActionData = { state: 'error', message: 'Enter a rejection reason before submitting.' };
    render();
    return;
  }
  if (decision === 'rejected' && !window.confirm('Reject this verification request with the reason provided?')) return;

  const requestId = selectedVerificationId;
  verificationRejectionReason = rejectionReason;
  verificationActionData = { state: 'processing' };
  render();
  const result = await reviewVerificationRequest(supabase, { requestId, decision, rejectionReason });
  if (result.state === 'success') {
    setToast(decision === 'approved' ? 'Verification request approved.' : 'Verification request rejected.');
    if (page === 'verification-review' && selectedVerificationId === requestId) go('verification');
    else if (page === 'verification') void refreshVerifications();
    void refreshOverview({ force: true, background: true });
    return;
  }
  if (page !== 'verification-review' || selectedVerificationId !== requestId) return;
  if (result.code === 'not_pending') {
    verificationActionData = { state: 'stale', message: result.message };
    void refreshOverview({ force: true, background: true });
  } else {
    verificationActionData = { state: 'error', message: result.message || 'Could not save this review action. Retry in a moment.' };
  }
  render();
}

function listingsPage() {
  return `${heading('PET CONTENT', 'Listing management', 'Review the live pet listing queue and search by listing details.')}${renderListingsQueue(listingsData, listingsQuery)}`;
}

function listingReviewPage() {
  return `${heading('PET CONTENT', 'Listing details', 'Read-only pet and lister information from the live listing record.', '<button class="button button-outline" data-go="listings">← Back to Listings</button>')}${selectedListingId ? renderListingDetail(listingDetailData) : '<section class="detail-card"><div class="overview-state" role="status">Select a listing from the queue to view its details.</div></section>'}`;
}

function morePage() {
  return `${heading('ADMIN TOOLS', 'More tools', 'Choose a module to see its current connection status.')}
    <div class="callout" style="margin-bottom:14px"><strong>Not connected.</strong> These modules currently show empty states and do not load database records.</div>
    <div class="more-grid">${modules.map(({ id, icon, title, description }) => `<button class="tool-card" data-go="${id}"><span class="tool-icon">${icon}</span><h2>${title}</h2><p>${description}</p><span class="tool-arrow">View status →</span></button>`).join('')}</div>`;
}

function simpleModulePage(target) {
  const module = modules.find((item) => item.id === target);
  if (!module) return `${heading('ADMIN TOOLS', 'Page unavailable', 'This Admin page is not available.')}`;
  const messages = {
    adoptions: 'No adoption records are currently displayed. Live Adoption Monitoring integration is pending.',
    reports: 'No report records are currently displayed. Live Reports integration is pending.',
    analytics: 'Live analytics are not yet connected.',
    audit: 'The full Audit Logs module is not yet connected. Recent permitted administrative activity remains available on Overview.',
    profile: 'Admin profile details and security settings are not connected to live Supabase data.',
    staff: 'No staff records are currently displayed. Live Staff Management integration is pending.',
  };
  return `${heading('ADMIN TOOLS', module.title, module.description, '<button class="button button-outline" data-go="more">← Back to More tools</button>')}${emptyModuleMessage(messages[target])}`;
}

function render() {
  const labels = { overview: 'Overview', users: 'Users', 'user-detail': 'User details', verification: 'ID verification', 'verification-review': 'Verification review', listings: 'Listings', 'listing-review': 'Listing details', more: 'More tools' };
  modules.forEach(({ id, title }) => { labels[id] = title; });
  const current = page.split(':')[0];
  const onOverview = current === 'overview';
  const onUsers = current === 'users' || current === 'user-detail';
  const onVerificationQueue = current === 'verification';
  const onListings = current === 'listings' || current === 'listing-review';
  const queueStatus = verificationStatus(verificationData);
  const listingsStatus = listingQueueStatus(listingsData);
  const dataLabel = document.getElementById('workspace-data-label');
  const banner = document.getElementById('prototype-banner-copy');
  const footerLabel = document.getElementById('footer-data-label');
  if (dataLabel) {
    const label = onOverview ? 'Live Overview' : onUsers ? 'Live User Directory' : onVerificationQueue ? queueStatus.label : current === 'verification-review' ? 'Review' : onListings ? listingsStatus.label : 'Not connected';
    dataLabel.innerHTML = `<i></i> ${label}`;
    if (onVerificationQueue) dataLabel.dataset.state = queueStatus.state;
    else if (onListings) dataLabel.dataset.state = listingsStatus.state;
    else delete dataLabel.dataset.state;
  }
  if (banner) banner.innerHTML = onOverview
    ? '<strong>Live Overview</strong> · Counts and audit activity use permitted access. User Management, ID Verification, and the read-only listing queue are connected; remaining modules are not connected.'
    : '<strong>Live integration pending</strong> · This module does not currently display Supabase records.';
  if (footerLabel) footerLabel.textContent = onOverview ? 'Overview counts and audit activity are live where permitted' : 'No live data is displayed for this module';
  if (onUsers) {
    if (banner) banner.innerHTML = '<strong>Live User Directory</strong> · Directory fields come from the protected Admin RPC. Private documents are not loaded.';
    if (footerLabel) footerLabel.textContent = 'User directory fields are returned by the protected Admin RPC';
  }
  if (onListings) {
    if (banner) banner.innerHTML = '<strong>Live listing management</strong> · Read-only Admin access to listing details and authorized lister information. Pet photos are not uploaded yet.';
    if (footerLabel) footerLabel.textContent = 'Live listing metadata; no listing images or review actions are available';
  }
  if (current === 'verification' || current === 'verification-review') {
    if (banner) banner.innerHTML = '<strong>Live verification queue</strong> · Pending request metadata and applicant directory fields use Admin-authorized Supabase access. Identity documents are not loaded.';
    if (footerLabel) footerLabel.textContent = 'Pending verification request metadata only; no identity documents are loaded';
  }
  document.getElementById('crumb-current').textContent = labels[current] || 'Admin';
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.page === current || (current === 'user-detail' && item.dataset.page === 'users') || (current === 'verification-review' && item.dataset.page === 'verification') || (current === 'listing-review' && item.dataset.page === 'listings')));
  if (current === 'overview') content.innerHTML = overviewPage();
  else if (current === 'users') content.innerHTML = usersPage();
  else if (current === 'user-detail') content.innerHTML = userDetailPage();
  else if (current === 'verification') content.innerHTML = verificationPage();
  else if (current === 'verification-review') content.innerHTML = verificationReviewPage();
  else if (current === 'listings') content.innerHTML = listingsPage();
  else if (current === 'listing-review') content.innerHTML = listingReviewPage();
  else if (current === 'more') content.innerHTML = morePage();
  else content.innerHTML = simpleModulePage(current);
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-retry-overview]')) { void refreshOverview({ force: true }); return; }
  if (event.target.closest('[data-users-retry]')) { void refreshUsers({ reset: true }); return; }
  if (event.target.closest('[data-verification-retry]')) { void refreshVerifications(); return; }
  if (event.target.closest('[data-document-retry]')) { void refreshVerificationDocuments(); return; }
  if (event.target.closest('[data-listings-retry]')) { void refreshListings(); return; }
  if (event.target.closest('[data-listing-detail-retry]')) { void refreshListingDetail(); return; }
  const reviewAction = event.target.closest('[data-review-action]');
  if (reviewAction) { void submitVerificationReview(reviewAction.dataset.reviewAction); return; }
  const verificationReviewButton = event.target.closest('[data-verification-review]');
  if (verificationReviewButton) {
    selectedVerificationId = verificationReviewButton.dataset.verificationReview;
    page = 'verification-review';
    history.replaceState(null, '', verificationReviewHash(selectedVerificationId));
    render();
    void refreshVerificationDocuments();
    document.getElementById('sidebar').classList.remove('open');
    window.scrollTo(0, 0);
    return;
  }
  const userDetailButton = event.target.closest('[data-user-detail]');
  if (userDetailButton) {
    selectedUser = usersData.users.find((user) => user.user_id === userDetailButton.dataset.userDetail) || null;
    page = 'user-detail';
    history.replaceState(null, '', `#user-detail:${encodeURIComponent(userDetailButton.dataset.userDetail)}`);
    render();
    document.getElementById('sidebar').classList.remove('open');
    window.scrollTo(0, 0);
    return;
  }
  const listingDetailButton = event.target.closest('[data-listing-detail]');
  if (listingDetailButton) {
    selectedListingId = listingDetailButton.dataset.listingDetail;
    listingDetailData = { state: 'loading' };
    page = 'listing-review';
    history.replaceState(null, '', listingDetailHash(selectedListingId));
    render();
    void refreshListingDetail();
    document.getElementById('sidebar').classList.remove('open');
    window.scrollTo(0, 0);
    return;
  }
  const paginationButton = event.target.closest('[data-users-page]');
  if (paginationButton && !paginationButton.disabled) {
    clearTimeout(usersSearchTimer);
    const typedSearch = document.getElementById('users-search')?.value.trim() || '';
    const hasPendingSearch = typedSearch !== usersQuery.search;
    usersQuery.search = typedSearch;
    usersQuery.offset = hasPendingSearch ? 0 : Math.max(0, usersQuery.offset + (paginationButton.dataset.usersPage === 'next' ? usersQuery.limit : -usersQuery.limit));
    void refreshUsers();
    return;
  }
  const listingsPaginationButton = event.target.closest('[data-listings-page]');
  if (listingsPaginationButton && !listingsPaginationButton.disabled) {
    clearTimeout(listingsSearchTimer);
    listingsQuery.search = document.getElementById('listings-search')?.value.trim() || '';
    listingsQuery.status = document.getElementById('listings-status')?.value || '';
    listingsQuery.offset = Math.max(0, listingsQuery.offset + (listingsPaginationButton.dataset.listingsPage === 'next' ? listingsQuery.limit : -listingsQuery.limit));
    void refreshListings();
    return;
  }
  const nav = event.target.closest('[data-page]');
  if (nav) { go(nav.dataset.page); return; }
  const route = event.target.closest('[data-go]');
  if (route) { go(route.dataset.go); return; }
  const action = event.target.closest('[data-action]');
  if (action) {
    const messages = {
      invite: 'Staff invitations are not available yet. No invitation was sent.',
      export: 'Export is unavailable because this module has no live records.',
      notifications: 'Notifications are not connected yet.',
    };
    setToast(messages[action.dataset.action] || 'This action is unavailable.');
  }
});

content.addEventListener('error', (event) => {
  const image = event.target.closest?.('[data-document-image]');
  if (!image) return;
  image.hidden = true;
  const failedState = image.parentElement?.querySelector('.verification-image-error');
  if (failedState) failedState.hidden = false;
}, true);

document.addEventListener('input', (event) => {
  if (event.target.matches('[data-rejection-reason]')) {
    verificationRejectionReason = event.target.value;
    return;
  }
  if (event.target.id === 'listings-search') {
    const search = event.target.value;
    clearTimeout(listingsSearchTimer);
    listingsSearchTimer = setTimeout(() => {
      listingsQuery.search = search.trim();
      listingsQuery.offset = 0;
      void refreshListings();
    }, 300);
    return;
  }
  if (event.target.id !== 'users-search') return;
  const search = event.target.value;
  clearTimeout(usersSearchTimer);
  usersSearchTimer = setTimeout(() => {
    usersQuery.search = search.trim();
    usersQuery.offset = 0;
    void refreshUsers({ reset: true });
  }, 300);
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'listings-status') {
    clearTimeout(listingsSearchTimer);
    listingsQuery.search = document.getElementById('listings-search')?.value.trim() || '';
    listingsQuery.status = event.target.value;
    listingsQuery.offset = 0;
    void refreshListings();
    return;
  }
  if (event.target.id !== 'users-role') return;
  clearTimeout(usersSearchTimer);
  usersQuery.search = document.getElementById('users-search')?.value.trim() || '';
  usersQuery.role = event.target.value;
  usersQuery.offset = 0;
  void refreshUsers({ reset: true });
});

async function refreshUsers({ reset = false } = {}) {
  if (page !== 'users') return;
  const version = ++usersRequest;
  if (reset) {
    usersData = { state: 'loading', users: [], totalCount: null, limit: usersQuery.limit, offset: usersQuery.offset };
  } else {
    usersData = { ...usersData, state: 'loading', users: [], limit: usersQuery.limit, offset: usersQuery.offset };
  }
  render();
  const result = await loadAdminUsers(supabase, usersQuery);
  if (version !== usersRequest || page !== 'users') return;
  if (result.state === 'empty' && usersQuery.offset > 0) {
    usersQuery.offset = 0;
    void refreshUsers({ reset: true });
    return;
  }
  usersData = result;
  render();
}

document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.querySelector('.brand').addEventListener('click', (event) => {
  event.preventDefault();
  go('overview');
});

const supportedPages = new Set(['overview', 'users', 'user-detail', 'verification', 'verification-review', 'listings', 'listing-review', 'more', ...modules.map(({ id }) => id)]);
const hashPage = location.hash.slice(1);
const verificationReviewMatch = hashPage.match(/^verification-review:(.+)$/);
const listingDetailMatch = hashPage.match(/^listing-review:(.+)$/);
if (verificationReviewMatch) {
  try { selectedVerificationId = decodeURIComponent(verificationReviewMatch[1]); } catch { selectedVerificationId = null; }
}
if (listingDetailMatch) {
  try { selectedListingId = decodeURIComponent(listingDetailMatch[1]); } catch { selectedListingId = null; }
}
const initialPage = verificationReviewMatch ? 'verification-review' : listingDetailMatch ? 'listing-review' : hashPage;
go(supportedPages.has(initialPage) ? initialPage : 'overview', true);
