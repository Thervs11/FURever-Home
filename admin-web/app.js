const users = [
  { id: 'u1', initials: 'AR', name: 'Alex Rivera', email: 'alex@example.com', role: 'Adopter', status: 'Active', verification: 'Pending', joined: 'Dec 02, 2026', location: 'Imus, Cavite', phone: '0917 000 0101' },
  { id: 'u2', initials: 'JL', name: 'Jordan Lee', email: 'jordan@example.com', role: 'Pet Lister', status: 'Active', verification: 'Pending', joined: 'Dec 01, 2026', location: 'Bacoor, Cavite', phone: '0917 000 0102' },
  { id: 'u3', initials: 'SM', name: 'Sam Morgan', email: 'sam@example.com', role: 'Adopter', status: 'Active', verification: 'Approved', joined: 'Nov 28, 2026', location: 'Dasmariñas, Cavite', phone: '0917 000 0103' },
  { id: 'u4', initials: 'TC', name: 'Taylor Cruz', email: 'taylor@example.com', role: 'Pet Lister', status: 'Suspended', verification: 'Rejected', joined: 'Nov 26, 2026', location: 'General Trias, Cavite', phone: '0917 000 0104' },
  { id: 'u5', initials: 'MS', name: 'Morgan Santos', email: 'morgan@example.com', role: 'Manager', status: 'Active', verification: 'Not required', joined: 'Nov 18, 2026', location: 'Cavite, Philippines', phone: '0917 000 0105' },
  { id: 'u6', initials: 'CP', name: 'Casey Parker', email: 'casey@example.com', role: 'Adopter', status: 'Active', verification: 'Approved', joined: 'Nov 14, 2026', location: 'Imus, Cavite', phone: '0917 000 0106' },
];
const verifications = [
  { id: 'v1', userId: 'u1', name: 'Alex Rivera', initials: 'AR', role: 'Adopter', submitted: 'Dec 02, 2026', status: 'Pending' },
  { id: 'v2', userId: 'u2', name: 'Jordan Lee', initials: 'JL', role: 'Pet Lister', submitted: 'Dec 01, 2026', status: 'Pending' },
  { id: 'v3', userId: 'u4', name: 'Taylor Cruz', initials: 'TC', role: 'Pet Lister', submitted: 'Nov 26, 2026', status: 'Rejected' },
  { id: 'v4', userId: 'u3', name: 'Sam Morgan', initials: 'SM', role: 'Adopter', submitted: 'Nov 23, 2026', status: 'Approved' },
];
const listings = [
  { id: 'p1', name: 'Milo', species: 'Dog', breed: 'Mixed breed', age: '3 years', gender: 'Male', image: './pets/dog.jpg', ownerId: 'u2', location: 'Imus, Cavite', status: 'Under review', submitted: 'Dec 02, 2026', description: 'A gentle, friendly dog looking for a caring family. Milo enjoys short walks and spending time with people.', initials: 'M' },
  { id: 'p2', name: 'Luna', species: 'Cat', breed: 'Domestic shorthair', age: '1 year', gender: 'Female', image: './pets/cat.jpg', ownerId: 'u2', location: 'Bacoor, Cavite', status: 'Active', submitted: 'Nov 28, 2026', description: 'A calm indoor companion who loves a sunny window and a quiet home.', initials: 'L' },
  { id: 'p3', name: 'Clover', species: 'Rabbit', breed: 'Lionhead mix', age: '8 months', gender: 'Female', image: './pets/rabbit.jpg', ownerId: 'u4', location: 'General Trias, Cavite', status: 'Reported', submitted: 'Nov 25, 2026', description: 'A curious young rabbit. This sample record has an open report for review.', initials: 'C' },
  { id: 'p4', name: 'Pippin', species: 'Dog', breed: 'Aspin', age: '2 years', gender: 'Male', image: './pets/dog.jpg', ownerId: 'u6', location: 'Imus, Cavite', status: 'Active', submitted: 'Nov 21, 2026', description: 'An energetic, people-friendly dog looking for an active home.', initials: 'P' },
  { id: 'p5', name: 'Hazel', species: 'Dog', breed: 'Beagle mix', age: '5 months', gender: 'Female', image: './pets/dog.jpg', ownerId: 'u2', location: 'Bacoor, Cavite', status: 'Rejected', submitted: 'Nov 19, 2026', description: 'A curious puppy looking for a patient home. Sample record shown to demonstrate the rejected listing filter.', initials: 'H' },
];
const activities = [
  ['✓', '<strong>New ID verification request</strong> from Alex Rivera', 'Today, 10:24 AM'],
  ['◇', '<strong>Milo</strong> submitted for listing review', 'Today, 9:42 AM'],
  ['♙', '<strong>New account</strong> registered by Sam Morgan', 'Yesterday, 4:18 PM'],
  ['!', '<strong>Clover</strong> listing received a report', 'Yesterday, 2:06 PM'],
];
let page = 'overview';
let userFilter = 'All users';
let userStatusFilter = 'Any status';
let verificationFilter = 'Pending';
let listingFilter = 'All listings';
let query = '';
let verificationQuery = '';
let listingQuery = '';
const content = document.getElementById('page-content');
const toast = document.getElementById('toast');
let toastTimer;

function safe(value) { return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
function statusClass(value) { return `status-${String(value).toLowerCase().replace(/[^a-z]+/g, '-')}`; }
function badge(value) { return `<span class="status ${statusClass(value)}">${safe(value)}</span>`; }
function personAvatar(initials, extra = '') { return `<span class="avatar ${extra}">${safe(initials)}</span>`; }
function heading(kicker, title, subtitle, actions = '') { return `<div class="page-heading"><div><p class="eyebrow">${kicker}</p><h1 class="page-title">${title}</h1><p class="page-subtitle">${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`; }
function setToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3600);
}
function go(next, preserveHash = false) {
  page = next;
  query = '';
  if (!preserveHash) history.replaceState(null, '', `#${next}`);
  render();
  document.getElementById('sidebar').classList.remove('open');
  window.scrollTo(0, 0);
}
function metric(label, number, caption, icon) {
  return `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon}</span></div><div class="metric-number">${number}</div><div class="metric-caption">${caption}</div></article>`;
}
function personCell(user) { return `<div class="user-cell">${personAvatar(user.initials)}<span><strong>${safe(user.name)}</strong><small>${safe(user.email)}</small></span></div>`; }

function overviewPage() {
  const pendingIds = verifications.filter((item) => item.status === 'Pending').length;
  const pendingListings = listings.filter((item) => item.status === 'Under review').length;
  const activeListings = listings.filter((item) => item.status === 'Active').length;
  const openReports = listings.filter((item) => item.status === 'Reported').length;
  const attentionCount = pendingIds + pendingListings + openReports;
  return `${heading('ADMIN OVERVIEW', 'Good morning, Casey', 'Here is a snapshot of the FURever Home community.', '<span class="preview-pill"><i></i> Demo workspace</span>')}
    <div class="metrics-grid">${metric('Sample users', users.length, 'Sample records in this preview', '♙')}${metric('Pending ID checks', pendingIds, 'Awaiting admin review', '✓')}${metric('Active listings', activeListings, 'Sample listings marked active', '◇')}${metric('Needs attention', attentionCount, 'Sample reviews and reports', '!')}</div>
    <div class="dashboard-grid"><section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Recent activity</h2><p class="panel-subtitle">Latest sample updates in this preview</p></div><button class="text-link" data-go="audit">View activity</button></div><div class="activity-list">${activities.map(([icon, copy, date]) => `<div class="activity-row"><span class="activity-icon">${icon}</span><div class="activity-copy">${copy}<small>${date}</small></div><span class="activity-dot"></span></div>`).join('')}</div></section>
      <section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Needs your attention</h2><p class="panel-subtitle">Items waiting for an admin</p></div></div><div class="queue-list"><div class="queue-item"><span class="activity-icon">✓</span><div class="queue-item-copy"><strong>${pendingIds} ID checks</strong><small>Request in sample queue</small></div><button class="tiny-link" data-go="verification">Review</button></div><div class="queue-item"><span class="activity-icon">◇</span><div class="queue-item-copy"><strong>${pendingListings} listing review</strong><small>Sample listing record</small></div><button class="tiny-link" data-go="listings">Review</button></div><div class="queue-item"><span class="activity-icon">!</span><div class="queue-item-copy"><strong>${openReports} open report${openReports === 1 ? '' : 's'}</strong><small>${listings.find((item) => item.status === 'Reported')?.name || 'No reported listing'} - sample record</small></div><button class="tiny-link" data-go="reports">Review</button></div></div></section></div>`;
}

function usersPage() {
  const search = query.trim().toLowerCase();
  const visible = users.filter((user) => (userFilter === 'All users' || user.role === userFilter) && (userStatusFilter === 'Any status' || user.status === userStatusFilter) && (!search || `${user.name} ${user.email} ${user.role}`.toLowerCase().includes(search)));
  const actions = '<button class="button button-outline" data-action="export">⇩ Export</button><button class="button button-primary" data-action="invite">＋ Invite staff</button>';
  return `${heading('PEOPLE', 'User management', 'Search and review sample community accounts.', actions)}
    <div class="toolbar"><label class="search-wrap"><span>⌕</span><input class="search-input" id="search-users" placeholder="Search name or email" value="${safe(query)}" /></label><span class="toolbar-spacer"></span><select class="select-input" id="role-filter" aria-label="Filter by role">${['All users', 'Adopter', 'Pet Lister', 'Manager'].map((item) => `<option ${item === userFilter ? 'selected' : ''}>${item}</option>`).join('')}</select><select class="select-input" id="status-filter" aria-label="Filter by account status">${['Any status', 'Active', 'Suspended'].map((item) => `<option ${item === userStatusFilter ? 'selected' : ''}>${item}</option>`).join('')}</select></div>
    <div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th>USER</th><th>ROLE</th><th>ACCOUNT</th><th>ID VERIFICATION</th><th>JOINED</th><th></th></tr></thead><tbody>${visible.map((user) => `<tr><td>${personCell(user)}</td><td><span class="role-tag">${safe(user.role)}</span></td><td>${badge(user.status)}</td><td>${badge(user.verification)}</td><td>${safe(user.joined)}</td><td><div class="table-actions"><button class="table-button" data-user="${user.id}">View details</button></div></td></tr>`).join('')}</tbody></table>${visible.length ? '' : '<div class="table-empty">No sample users match this search.</div>'}</div><div class="table-foot"><span>Showing ${visible.length} of ${users.length} sample users</span><span>Preview data</span></div></div>`;
}

function userDetailPage(id) {
  const user = users.find((item) => item.id === id) || users[0];
  const userListings = listings.filter((item) => item.ownerId === user.id);
  const applicationCounts = { u1: 1, u3: 2, u6: 0 };
  const applications = applicationCounts[user.id] ?? 0;
  const userReports = userListings.filter((item) => item.status === 'Reported').length;
  return `${heading('USER MANAGEMENT', user.name, `${user.role} · Joined ${user.joined}`, '<button class="button button-outline" data-go="users">← Back to users</button>')}
    <div class="detail-layout"><div class="detail-stack"><section class="detail-card"><div class="detail-profile">${personAvatar(user.initials, 'avatar-peach')}<div><h2>${safe(user.name)}</h2><p>${safe(user.email)}</p></div><span style="margin-left:auto">${badge(user.status)}</span></div><div class="detail-fields"><div class="detail-field"><small>ROLE</small><strong>${safe(user.role)}</strong></div><div class="detail-field"><small>ACCOUNT CREATED</small><strong>${safe(user.joined)}</strong></div><div class="detail-field"><small>PHONE</small><strong>${safe(user.phone)}</strong></div><div class="detail-field"><small>LOCATION</small><strong>${safe(user.location)}</strong></div></div></section>
    <section class="detail-card"><h2>Account activity</h2><div class="detail-row"><span>Pet listings</span><strong>${userListings.length}</strong></div><div class="detail-row"><span>Adoption applications</span><strong>${applications}</strong></div><div class="detail-row"><span>Reports on their listings</span><strong>${userReports}</strong></div></section>
    <section class="detail-card"><h2>Listings</h2>${userListings.length ? userListings.map((item) => `<div class="detail-row"><span>${safe(item.name)} · ${safe(item.species)}</span>${badge(item.status)}</div>`).join('') : '<p>This sample account has no pet listings.</p>'}</section></div>
    <aside class="detail-stack"><section class="detail-card"><h2>Identity verification</h2><div class="detail-row"><span>Review status</span>${badge(user.verification)}</div><p>Verification status shown here is sample data. No identity request or document is connected.</p>${user.verification !== 'Not required' ? `<button class="button button-outline" data-review-user="${user.id}">Open ID review preview</button>` : ''}</section><section class="detail-card"><h2>Admin actions</h2><p>Account actions are disabled in this presentation preview.</p><button class="button button-outline" disabled>Change account status</button></section></aside></div>`;
}

const tools = [
  ['♙', 'User management', 'Search sample accounts and review account details.', 'users'],
  ['✓', 'ID verification', 'See the identity request queue. Document access is unavailable.', 'verification'],
  ['◇', 'Listing management', 'Review sample listings and their moderation status.', 'listings'],
  ['▤', 'Adoption monitoring', 'Preview adoption workflow summaries.', 'adoptions'],
  ['!', 'Reports and complaints', 'Preview reported content and complaint summaries.', 'reports'],
  ['▥', 'Analytics', 'See sample activity totals for a presentation.', 'analytics'],
  ['≡', 'Audit logs', 'Preview a sample history of admin actions.', 'audit'],
  ['⚙', 'Profile and Security', 'View preview profile and security information.', 'profile'],
  ['S', 'Staff Management', 'Planned section. Staff invitations are not connected.', 'staff'],
  ['Logout', 'Log Out', 'No authenticated session is connected in this preview.', 'logout'],
];
function render() {
  const labels = { overview: 'Overview', users: 'Users', 'user-detail': 'User details', verification: 'ID verification', 'verification-review': 'Review request', listings: 'Listings', 'listing-review': 'Listing review', more: 'More tools', adoptions: 'Adoption monitoring', reports: 'Reports and complaints', analytics: 'Analytics', audit: 'Audit activity', profile: 'Profile and security' };
  const current = page.split(':')[0];
  document.getElementById('crumb-current').textContent = labels[current] || 'Overview';
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.page === current || (current === 'user-detail' && item.dataset.page === 'users') || (current === 'verification-review' && item.dataset.page === 'verification') || (current === 'listing-review' && item.dataset.page === 'listings')));
  if (current === 'overview') content.innerHTML = overviewPage();
  else if (current === 'users') content.innerHTML = usersPage();
  else if (current === 'user-detail') content.innerHTML = userDetailPage(page.split(':')[1]);
  else if (current === 'verification') content.innerHTML = verificationPage();
  else if (current === 'verification-review') content.innerHTML = verificationReviewPage(page.split(':')[1]);
  else if (current === 'listings') content.innerHTML = listingsPage();
  else if (current === 'listing-review') content.innerHTML = listingReviewPage(page.split(':')[1]);
  else if (current === 'more') content.innerHTML = morePage();
  else content.innerHTML = simpleToolPage(current);
  const input = document.getElementById('search-users');
  if (input) input.addEventListener('input', (event) => { query = event.target.value; const start = event.target.selectionStart; render(); const replacement = document.getElementById('search-users'); replacement.focus(); replacement.setSelectionRange(start, start); });
  const roleFilter = document.getElementById('role-filter');
  if (roleFilter) roleFilter.addEventListener('change', (event) => { userFilter = event.target.value; render(); });
  const statusFilter = document.getElementById('status-filter');
  if (statusFilter) statusFilter.addEventListener('change', (event) => { userStatusFilter = event.target.value; render(); });
}

document.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-page]');
  if (nav) { go(nav.dataset.page); return; }
  const route = event.target.closest('[data-go]');
  if (route) { go(route.dataset.go); return; }
  const user = event.target.closest('[data-user]');
  if (user) { page = `user-detail:${user.dataset.user}`; history.replaceState(null, '', '#users'); render(); return; }
  const reviewUser = event.target.closest('[data-review-user]');
  if (reviewUser) { const request = verifications.find((item) => item.userId === reviewUser.dataset.reviewUser); page = `verification-review:${request?.id}`; render(); return; }
  const review = event.target.closest('[data-review]');
  if (review) { page = `verification-review:${review.dataset.review}`; render(); return; }
  const listing = event.target.closest('[data-listing]');
  if (listing) { page = `listing-review:${listing.dataset.listing}`; render(); return; }
  const verificationTab = event.target.closest('[data-verification-filter]');
  if (verificationTab) { verificationFilter = verificationTab.dataset.verificationFilter; render(); return; }
  const listingTab = event.target.closest('[data-listing-filter]');
  if (listingTab) { listingFilter = listingTab.dataset.listingFilter; render(); return; }
  const action = event.target.closest('[data-action]');
  if (action) setToast(action.dataset.action === 'invite' ? 'Staff invitations require connected Admin authentication and a protected backend.' : 'Export is unavailable because this preview has no live records.');
});
document.getElementById('menu-toggle').addEventListener('click', () => document.getElementById('sidebar').classList.toggle('open'));
const initialPage = location.hash.slice(1);
go(['overview', 'users', 'verification', 'listings', 'more'].includes(initialPage) ? initialPage : 'overview', true);

function displayListingStatus(item) {
  if (item.status === 'Under review') return 'Pending';
  if (item.status === 'Active') return 'Approved';
  return item.status;
}

function verificationPage() {
  const tabs = ['Pending', 'Approved', 'Rejected'];
  const search = verificationQuery.trim().toLowerCase();
  const visible = verifications.filter((item) => {
    const account = users.find((user) => user.id === item.userId);
    return item.status === verificationFilter
      && (!search || `${item.name} ${item.role} ${account?.email || ''}`.toLowerCase().includes(search));
  });
  return `${heading('M4 · TRUST & SAFETY', 'ID verification queue', 'Sample identity requests. Document decisions are unavailable in this preview.')}
    <div class="filter-tabs">${tabs.map((tab) => `<button class="filter-tab ${tab === verificationFilter ? 'active' : ''}" data-verification-filter="${tab}">${tab}<span style="color:#9aa19a"> · ${verifications.filter((item) => item.status === tab).length}</span></button>`).join('')}</div>
    <div class="toolbar"><label class="search-wrap"><span>⌕</span><input class="search-input" id="search-verifications" placeholder="Search applicant or email" value="${safe(verificationQuery)}" /></label><span class="toolbar-spacer"></span><span class="preview-pill"><i></i> Sample requests</span></div>
    <div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th>APPLICANT</th><th>ACCOUNT TYPE</th><th>SUBMITTED</th><th>VERIFICATION STATUS</th><th></th></tr></thead><tbody>${visible.map((item) => { const account = users.find((user) => user.id === item.userId); return `<tr><td>${personCell({ ...item, email: account?.email || 'Sample applicant' })}</td><td>${safe(item.role)}</td><td>${safe(item.submitted)}</td><td>${badge(item.status)}</td><td><div class="table-actions"><button class="table-button" data-review="${item.id}">View review</button></div></td></tr>`; }).join('')}</tbody></table>${visible.length ? '' : '<div class="table-empty">No sample requests match this status and search.</div>'}</div><div class="table-foot"><span>Showing ${visible.length} of ${verifications.filter((item) => item.status === verificationFilter).length} ${verificationFilter.toLowerCase()} sample requests</span><span>Nothing is loaded from Supabase</span></div></div>`;
}

function verificationReviewPage(id) {
  const item = verifications.find((entry) => entry.id === id);
  if (!item) return `${heading('M5 · ID VERIFICATION', 'Request unavailable', 'This sample request could not be found.', '<button class="button button-outline" data-go="verification">Back to queue</button>')}<section class="detail-card"><div class="callout">No request was loaded. Return to the verification queue and choose a sample record.</div></section>`;
  const account = users.find((user) => user.id === item.userId);
  const unavailableDocument = (title) => `<section class="detail-card"><h2>${title}</h2><div class="document-unavailable"><span aria-hidden="true">▧</span><strong>Document unavailable</strong><small>No verified storage source or authorized URL is configured for this preview.</small></div></section>`;
  return `${heading('M5 · ID VERIFICATION', 'Review request', `${item.name} · Submitted ${item.submitted}`, '<button class="button button-outline" data-go="verification">← Return to queue</button>')}
    <div class="detail-layout"><div class="detail-stack"><div class="callout red"><strong>Private documents are not connected.</strong> This page does not load or imitate identity documents. Storage access policies have not been verified.</div>
      ${unavailableDocument('Front of ID')}${unavailableDocument('Back of ID')}${unavailableDocument('Selfie / face photo')}
      <section class="detail-card"><h2>Review notes</h2><label class="field-label" for="review-notes">Local draft only</label><textarea class="review-notes" id="review-notes" rows="4" placeholder="Notes are not saved in this preview."></textarea><p class="field-hint">This note stays in the current page only and is not sent or saved.</p></section>
      <section class="detail-card"><h2>Decision controls</h2><p>No approval or rejection action is available in this prototype.</p><div class="heading-actions"><button class="button button-primary" disabled>Approve request</button><button class="button button-danger" disabled>Reject request</button></div></section>
    </div><aside class="detail-stack"><section class="detail-card"><h2>Applicant information</h2><div class="detail-profile">${personAvatar(item.initials, 'avatar-peach')}<div><h2>${safe(item.name)}</h2><p>${safe(account?.email || 'Sample account')}</p></div></div><div class="detail-row" style="margin-top:12px"><span>Account type</span><strong>${safe(item.role)}</strong></div><div class="detail-row"><span>Submitted</span><strong>${safe(item.submitted)}</strong></div><div class="detail-row"><span>Request status</span>${badge(item.status)}</div></section><section class="detail-card"><h2>Access note</h2><p>Verification documents must only be available to authorized Admins. Managers have no document access in this preview.</p></section></aside></div>`;
}

function listingsPage() {
  const tabs = ['All listings', 'Pending', 'Approved', 'Rejected', 'Reported'];
  const search = listingQuery.trim().toLowerCase();
  const visible = listings.filter((item) => {
    const owner = users.find((user) => user.id === item.ownerId);
    const status = displayListingStatus(item);
    const statusMatches = listingFilter === 'All listings' || status === listingFilter;
    const searchMatches = !search || `${item.name} ${item.species} ${item.breed} ${owner?.name || ''} ${owner?.email || ''} ${item.location}`.toLowerCase().includes(search);
    return statusMatches && searchMatches;
  });
  return `${heading('M6 · PET CONTENT', 'Listing management', 'Search sample listings and filter by moderation status.')}
    <div class="filter-tabs">${tabs.map((tab) => `<button class="filter-tab ${tab === listingFilter ? 'active' : ''}" data-listing-filter="${tab}">${tab}<span style="color:#9aa19a"> · ${tab === 'All listings' ? listings.length : listings.filter((item) => displayListingStatus(item) === tab).length}</span></button>`).join('')}</div>
    <div class="toolbar"><label class="search-wrap"><span>⌕</span><input class="search-input" id="search-listings" placeholder="Search pet, category, or owner" value="${safe(listingQuery)}" /></label><span class="toolbar-spacer"></span><span class="preview-pill"><i></i> Sample listings</span></div>
    <div class="table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th>PET</th><th>CATEGORY</th><th>OWNER</th><th>SUBMITTED</th><th>STATUS</th><th></th></tr></thead><tbody>${visible.map((item) => { const owner = users.find((user) => user.id === item.ownerId); return `<tr><td><div class="pet-cell"><img class="pet-thumb" src="${safe(item.image)}" alt="Sample ${safe(item.species.toLowerCase())} listing photo" /><strong>${safe(item.name)}</strong></div></td><td>${safe(item.species)}</td><td>${personCell(owner)}</td><td>${safe(item.submitted)}</td><td>${badge(displayListingStatus(item))}</td><td><div class="table-actions"><button class="table-button" data-listing="${item.id}">View details</button></div></td></tr>`; }).join('')}</tbody></table>${visible.length ? '' : '<div class="table-empty">No sample listings match this status and search.</div>'}</div><div class="table-foot"><span>Showing ${visible.length} of ${listings.length} sample listings</span><span>Listing decisions are not saved</span></div></div>`;
}

function listingReviewPage(id) {
  const item = listings.find((entry) => entry.id === id);
  if (!item) return `${heading('M7 · LISTING MANAGEMENT', 'Listing unavailable', 'This sample listing could not be found.', '<button class="button button-outline" data-go="listings">Back to listings</button>')}<section class="detail-card"><div class="callout">No listing was loaded. Return to the listing queue and choose a sample record.</div></section>`;
  const owner = users.find((user) => user.id === item.ownerId);
  return `${heading('M7 · LISTING MANAGEMENT', 'Listing details', `${item.name} · Submitted ${item.submitted}`, '<button class="button button-outline" data-go="listings">← Return to listings</button>')}
    <div class="detail-layout"><div class="detail-stack"><section class="detail-card"><div class="panel-heading"><div><h2 class="panel-title">Sample listing image</h2><p class="panel-subtitle">Bundled app asset for preview only</p></div>${badge(displayListingStatus(item))}</div><img class="listing-photo" src="${safe(item.image)}" alt="Sample ${safe(item.species.toLowerCase())} named ${safe(item.name)}" /></section>
      <section class="detail-card"><h2>Pet information</h2><div class="detail-fields"><div class="detail-field"><small>PET NAME</small><strong>${safe(item.name)}</strong></div><div class="detail-field"><small>CATEGORY</small><strong>${safe(item.species)}</strong></div><div class="detail-field"><small>BREED</small><strong>${safe(item.breed)}</strong></div><div class="detail-field"><small>AGE</small><strong>${safe(item.age)}</strong></div><div class="detail-field"><small>GENDER</small><strong>${safe(item.gender)}</strong></div><div class="detail-field"><small>LOCATION</small><strong>${safe(item.location)}</strong></div></div><div class="detail-row" style="margin-top:14px"><span>Submission date</span><strong>${safe(item.submitted)}</strong></div><div class="detail-row"><span>Listing status</span>${badge(displayListingStatus(item))}</div><p>${safe(item.description)}</p></section>
      <section class="detail-card"><h2>Moderation controls · DEMO ONLY</h2><p>Listing decisions are disabled. No real moderation action is available, and nothing is written to Supabase.</p><div class="heading-actions"><button class="button button-primary" disabled>Approve listing · DEMO ONLY</button><button class="button button-danger" disabled>Reject listing · DEMO ONLY</button></div></section>
    </div><aside class="detail-stack"><section class="detail-card"><h2>Owner information</h2>${personCell(owner)}<div class="detail-row" style="margin-top:12px"><span>Account role</span><strong>${safe(owner?.role || 'Sample owner')}</strong></div><div class="detail-row"><span>Account status</span>${badge(owner?.status || 'Unknown')}</div><div class="detail-row"><span>ID verification</span>${badge(owner?.verification || 'Unknown')}</div></section><section class="detail-card"><h2>Prototype data</h2><p>Pet details and photo are sample content from the local preview. They are not a live listing record.</p></section></aside></div>`;
}

function morePage() {
  return `${heading('M8 · ADMIN TOOLS', 'More tools', 'Open a preview section or view planned staff and session tools.')}
    <div class="callout" style="margin-bottom:14px"><strong>Preview only.</strong> These links do not create staff accounts, change authentication, or write administrative records.</div>
    <div class="more-grid">${tools.filter(([, , , target]) => target !== 'users' && target !== 'verification' && target !== 'listings').map(([icon, title, description, target]) => `<button class="tool-card" data-go="${target}"><span class="tool-icon">${icon}</span><h2>${title}</h2><p>${description}</p><span class="tool-arrow">${target === 'staff' || target === 'logout' ? 'View status' : 'Open preview'} →</span></button>`).join('')}</div>`;
}

function simpleToolPage(target) {
  const tool = tools.find((entry) => entry[3] === target) || tools.find((entry) => entry[3] === 'audit');
  if (target === 'logout') return `${heading('M8 · SESSION', 'Log out', 'Session management is not connected in this preview.', '<button class="button button-outline" data-go="more">← Back to More tools</button>')}<section class="detail-card"><div class="callout"><strong>No session is active here.</strong> This presentation preview has no authentication connection, so there is nothing to log out of.</div></section>`;
  if (target === 'staff') return `${heading('M8 · STAFF MANAGEMENT', 'Staff management', 'Planned section · staff provisioning is not connected.', '<button class="button button-outline" data-go="more">← Back to More tools</button>')}<section class="detail-card"><div class="callout"><strong>Planned.</strong> Staff invitations and role assignment require verified authentication and backend authorization. No invitation is sent here.</div></section>`;
  const samples = target === 'reports' ? [['Misleading listing details', 'Clover · Listing', 'Open'], ['Missed meetup', 'Jordan Lee · User', 'In review'], ['Inappropriate chat', 'Alex Rivera · User', 'Resolved']] : target === 'adoptions' ? [['Milo · Alex Rivera', 'Application in progress', 'Pending'], ['Luna · Sam Morgan', 'Adoption completed', 'Approved'], ['Clover · Alex Rivera', 'Application submitted', 'Pending']] : target === 'audit' ? [['ID review opened', 'Casey Admin · Alex Rivera', 'Today'], ['Listing submitted for review', 'Casey Admin · Milo', 'Today'], ['Report marked resolved', 'Casey Admin · Chat report', 'Yesterday']] : [];
  return `${heading('M8 · ADMIN TOOLS', tool[1], tool[2], '<button class="button button-outline" data-go="more">← Back to More tools</button>')}
    <section class="detail-card"><div class="callout"><strong>Presentation preview.</strong> This section displays sample content only. It has no live queries or write actions.</div>${target === 'analytics' ? `<div class="metrics-grid" style="margin-top:16px">${metric('New users', '128', 'Sample total', 'U')}${metric('New listings', '42', 'Sample total', 'P')}${metric('Applications', '76', 'Sample total', 'A')}${metric('Completed adoptions', '31', 'Sample total', '✓')}</div>` : target === 'profile' ? '<div class="detail-profile" style="margin-top:18px"><span class="avatar avatar-peach">CA</span><div><h2>Casey Admin</h2><p>Preview profile · admin@example.com</p></div></div><p>Authentication and profile editing are not connected.</p>' : `<div style="margin-top:16px">${samples.map(([title, detail, state]) => `<div class="detail-row"><strong>${title}</strong><span>${detail}</span><span>${state}</span></div>`).join('')}</div>`}</section>`;
}

document.addEventListener('input', (event) => {
  const input = event.target;
  if (input.id !== 'search-verifications' && input.id !== 'search-listings') return;
  if (input.id === 'search-verifications') verificationQuery = input.value;
  if (input.id === 'search-listings') listingQuery = input.value;
  const cursor = input.selectionStart;
  render();
  const replacement = document.getElementById(input.id);
  if (replacement) { replacement.focus(); replacement.setSelectionRange(cursor, cursor); }
});
