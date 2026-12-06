function safe(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function dateLabel(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'Date unavailable' : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

const roleFilters = [
  { label: 'Adopter', value: 'adopter' },
  { label: 'Pet Lister', value: 'pet_lister' },
  { label: 'Manager', value: 'manager' },
  { label: 'Admin', value: 'admin' },
];

function statusContent(directory, search, role) {
  if (directory.state === 'loading') return '<div class="table-empty" role="status">Loading users from Supabase…</div>';
  if (directory.state === 'error') {
    return `<div class="table-empty users-error" role="alert">${safe(directory.message)}<br /><button class="button button-outline users-retry" type="button" data-users-retry>Retry</button></div>`;
  }
  if (directory.state === 'empty') {
    const message = search || role ? 'No users match the current search and role filter.' : 'No user accounts were returned.';
    return `<div class="table-empty">${message}</div>`;
  }
  return directory.users.map((user) => {
    const roles = Array.isArray(user.roles) ? user.roles : [];
    const roleTags = roles.length ? roles.map((assignedRole) => `<span class="user-role-chip">${safe(assignedRole)}</span>`).join(' ') : '<span class="role-tag">No roles assigned</span>';
    const name = user.full_name || 'Name unavailable';
    return `<tr><td><div class="user-cell"><span class="user-initial" aria-hidden="true">${safe(name.trim().charAt(0).toUpperCase() || '?')}</span><div><strong>${safe(name)}</strong><small>${safe(user.email || 'Email unavailable')}</small></div></div></td><td><div class="users-role-list">${roleTags}</div></td><td>${safe(dateLabel(user.created_at))}</td><td><button class="table-button" type="button" data-user-detail="${safe(user.user_id)}">View details</button></td></tr>`;
  }).join('');
}

export function renderUsersTable(directory, { search = '', role = '', limit = 50, offset = 0 } = {}) {
  const total = Number.isSafeInteger(directory.totalCount) ? directory.totalCount : null;
  const first = total && directory.users?.length ? offset + 1 : 0;
  const last = total && directory.users?.length ? Math.min(offset + directory.users.length, total) : 0;
  const pageCount = total === null ? 0 : Math.ceil(total / limit);
  const pageNumber = pageCount ? Math.floor(offset / limit) + 1 : 0;
  const loading = directory.state === 'loading';
  const count = directory.state === 'loading' ? 'Loading users…' : total === null ? 'Total unavailable' : `${first}–${last} of ${total} users`;

  return `<div class="toolbar users-toolbar"><label class="search-wrap"><span aria-hidden="true">⌕</span><input class="search-input" id="users-search" type="search" value="${safe(search)}" placeholder="Search name or email" autocomplete="off" aria-label="Search users by name or email" /></label><label class="users-filter-label" for="users-role">Role</label><select class="select-input" id="users-role" aria-label="Filter users by role"><option value=""${role === '' ? ' selected' : ''}>All roles</option>${roleFilters.map(({ label, value }) => `<option value="${value}"${role === value ? ' selected' : ''}>${label}</option>`).join('')}</select><span class="toolbar-spacer"></span><span class="users-page-size">${limit} per page</span></div>
    <div class="table-card users-table-card"><div class="table-scroll"><table class="data-table users-table"><thead><tr><th>USER</th><th>ASSIGNED ROLE(S)</th><th>ACCOUNT CREATED</th><th><span class="sr-only">DETAILS</span></th></tr></thead><tbody>${directory.users?.length ? statusContent(directory, search, role) : ''}</tbody></table>${directory.users?.length ? '' : statusContent(directory, search, role)}</div><div class="table-foot"><span>${safe(count)}</span><div class="users-pagination"><button class="button button-outline" type="button" data-users-page="previous"${offset <= 0 || loading || !total ? ' disabled' : ''}>Previous</button><span>${pageCount ? `Page ${pageNumber} of ${pageCount}` : 'Page 0 of 0'}</span><button class="button button-outline" type="button" data-users-page="next"${!total || offset + limit >= total || loading ? ' disabled' : ''}>Next</button></div></div></div>`;
}

export function renderUserDetails(user) {
  if (!user) return '<div class="detail-card"><div class="overview-state">Select a user from the directory to view available details.</div></div>';
  const roles = Array.isArray(user.roles) && user.roles.length ? user.roles.map(safe).join(', ') : 'No roles assigned';
  return `<div class="detail-layout users-detail-layout"><section class="detail-card"><div class="detail-profile"><span class="user-initial user-initial-large" aria-hidden="true">${safe((user.full_name || '?').trim().charAt(0).toUpperCase())}</span><div><h2>${safe(user.full_name || 'Name unavailable')}</h2><p>${safe(user.email || 'Email unavailable')}</p></div></div><div class="detail-fields"><div class="detail-field"><small>Assigned role(s)</small><strong>${roles}</strong></div><div class="detail-field"><small>Account created</small><strong>${safe(dateLabel(user.created_at))}</strong></div><div class="detail-field users-id-field"><small>User ID</small><strong>${safe(user.user_id || 'Unavailable')}</strong></div></div></section><section class="detail-card users-details-note"><h2>Available information</h2><p>This view only shows information returned by the Admin user directory.</p></section></div>`;
}
