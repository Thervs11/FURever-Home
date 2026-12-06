import { loadOverviewData } from './src/overview-data.js';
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
  totalUsers: { state: 'unavailable', message: 'Profile access is limited to your own row by current RLS.' },
});
let overviewData = emptyOverviewData();
let overviewRequest = 0;
let overviewPromise = null;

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
  page = next;
  if (!preserveHash) history.replaceState(null, '', `#${next}`);
  render();
  if (next === 'overview') void refreshOverview();
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo(0, 0);
}

function liveMetric(label, result, caption, icon) {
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

function refreshOverview({ force = false } = {}) {
  if (page !== 'overview') return;
  if (overviewPromise && !force) return overviewPromise;
  const version = ++overviewRequest;
  overviewData = emptyOverviewData();
  const verificationCount = document.getElementById('pending-verification-nav-count');
  if (verificationCount) verificationCount.hidden = true;
  render();
  overviewPromise = loadOverviewData(supabase).then((data) => {
    if (version !== overviewRequest) return;
    overviewData = { ...data, totalUsers: { state: 'unavailable', message: 'Profile access is limited to your own row by current RLS.' } };
    if (verificationCount) {
      verificationCount.hidden = data.pendingVerifications.state !== 'success';
      verificationCount.textContent = data.pendingVerifications.state === 'success' ? String(data.pendingVerifications.count) : '';
    }
    if (page === 'overview') render();
  }).catch(() => {
    if (version !== overviewRequest) return;
    const failure = { state: 'error', message: 'Could not load this Overview section. Retry in a moment.' };
    overviewData = { pendingVerifications: failure, pendingListings: failure, approvedListings: failure, totalReports: failure, recentActivity: failure, totalUsers: { state: 'unavailable' } };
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
});

function emptyModuleMessage(message, detail = 'Live Supabase integration is pending for this module.') {
  return `<section class="detail-card"><div class="overview-state">${safe(message)}<br />${safe(detail)}</div></section>`;
}

function emptyTablePage(title, kicker, explanation, columns, emptyMessage) {
  return `${heading(kicker, title, explanation)}
    <div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr>${columns.map((column) => `<th>${safe(column)}</th>`).join('')}</tr></thead><tbody></tbody></table><div class="table-empty">${safe(emptyMessage)}</div></div><div class="table-foot"><span>0 records displayed</span><span>Not connected to live data</span></div></div>`;
}

function usersPage() {
  return emptyTablePage('User management', 'PEOPLE', 'Live User Management integration is pending.', ['USER', 'ROLE', 'ACCOUNT', 'ID VERIFICATION', 'JOINED'], 'No user records are currently displayed.');
}

function userDetailPage() {
  return `${heading('PEOPLE', 'User details', 'No user record is selected.')}${emptyModuleMessage('No user details are displayed. Live User Management integration is pending.')}`;
}

function verificationPage() {
  return emptyTablePage('ID verification queue', 'TRUST & SAFETY', 'Live verification management integration is pending.', ['APPLICANT', 'ACCOUNT TYPE', 'SUBMITTED', 'VERIFICATION STATUS'], 'No verification requests are currently displayed.');
}

function verificationReviewPage() {
  return `${heading('TRUST & SAFETY', 'Verification review', 'No verification request is selected.')}${emptyModuleMessage('Live verification review is pending. Identity documents are not loaded.')}`;
}

function listingsPage() {
  return emptyTablePage('Listing management', 'PET CONTENT', 'Live listing management integration is pending.', ['PET', 'CATEGORY', 'OWNER', 'SUBMITTED', 'STATUS'], 'No pet listings are currently displayed.');
}

function listingReviewPage() {
  return `${heading('PET CONTENT', 'Listing details', 'No pet listing is selected.')}${emptyModuleMessage('Live listing details are not connected.')}`;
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
  const dataLabel = document.getElementById('workspace-data-label');
  const banner = document.getElementById('prototype-banner-copy');
  const footerLabel = document.getElementById('footer-data-label');
  if (dataLabel) dataLabel.innerHTML = `<i></i> ${onOverview ? 'Live Overview' : 'Not connected'}`;
  if (banner) banner.innerHTML = onOverview
    ? '<strong>Live Overview</strong> · Counts and audit activity use the existing Admin RLS access. Other modules are not connected; identity documents are not loaded.'
    : '<strong>Live integration pending</strong> · This module does not currently display Supabase records.';
  if (footerLabel) footerLabel.textContent = onOverview ? 'Overview counts and audit activity are live where permitted' : 'No live data is displayed for this module';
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

document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
document.querySelector('.brand').addEventListener('click', (event) => {
  event.preventDefault();
  go('overview');
});

const supportedPages = new Set(['overview', 'users', 'user-detail', 'verification', 'verification-review', 'listings', 'listing-review', 'more', ...modules.map(({ id }) => id)]);
const initialPage = location.hash.slice(1);
go(supportedPages.has(initialPage) ? initialPage : 'overview', true);
