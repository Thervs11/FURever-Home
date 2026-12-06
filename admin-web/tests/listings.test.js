import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { LISTING_MAX_PAGE_SIZE, LISTING_PAGE_SIZE, LISTING_STATUSES, loadAdminListings } from '../src/listings-data.js';
import { listingQueueStatus, renderListingsQueue } from '../src/listings-view.js';

const listingRow = {
  id: 'listing-1', lister_id: 'lister-1', name: 'Milo', species: 'Dog', breed: 'Mixed breed',
  age_months: 18, gender: 'Male', city: 'Imus', province: 'Cavite', status: 'pending',
  created_at: '2026-12-01T00:00:00Z',
};

function makeClient({ listings = [listingRow], count = listings.length, listingError = null, listers = [], listerError = null, hasAdmin = true, hasUser = true } = {}) {
  const calls = { auth: 0, rpc: [], from: [], select: null, filters: [], search: null, order: null, range: null };
  const client = {
    auth: {
      async getUser() {
        calls.auth += 1;
        return { data: { user: hasUser ? { id: 'admin-1' } : null }, error: null };
      },
    },
    async rpc(name, params) {
      calls.rpc.push({ name, params });
      if (name === 'has_role') return { data: hasAdmin, error: null };
      return { data: listers, error: listerError };
    },
    from(table) {
      calls.from.push(table);
      const query = {
        select(columns, options) { calls.select = { columns, options }; return this; },
        eq(column, value) { calls.filters.push([column, value]); return this; },
        or(filters) { calls.search = filters; return this; },
        order(column, options) { calls.order = [column, options]; return this; },
        range(from, to) { calls.range = [from, to]; return this; },
        then(resolve, reject) {
          return Promise.resolve({ data: listings, count, error: listingError }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return { client, calls };
}

test('loads a verified status page and resolves lister names with the Admin-only directory RPC', async () => {
  const { client, calls } = makeClient({
    listers: [{ user_id: 'lister-1', full_name: 'Jordan Lee', email: 'unused@example.test', total_count: 1 }],
  });
  const result = await loadAdminListings(client, { status: 'pending', limit: 20, offset: 20 });
  assert.equal(result.state, 'success');
  assert.equal(result.listings[0].lister.full_name, 'Jordan Lee');
  assert.equal(Object.hasOwn(result.listings[0].lister, 'email'), false);
  assert.equal(calls.auth, 1);
  assert.deepEqual(calls.rpc, [
    { name: 'has_role', params: { _role: 'admin' } },
    { name: 'admin_list_users', params: { p_search: null, p_role: 'pet_lister', p_limit: 100, p_offset: 0 } },
  ]);
  assert.deepEqual(calls.from, ['pet_listings']);
  assert.deepEqual(calls.select, {
    columns: 'id,lister_id,name,species,breed,age_months,gender,city,province,status,created_at',
    options: { count: 'exact' },
  });
  assert.deepEqual(calls.filters, [['status', 'pending']]);
  assert.deepEqual(calls.order, ['created_at', { ascending: false }]);
  assert.deepEqual(calls.range, [20, 39]);
});

test('supports all verified statuses and safely searches pet and location fields', async () => {
  assert.deepEqual(LISTING_STATUSES, ['pending', 'approved', 'rejected', 'adopted', 'archived']);
  const { client, calls } = makeClient({ listers: [{ user_id: 'lister-1', full_name: 'Jordan', total_count: 1 }] });
  await loadAdminListings(client, { search: '  cat, name% OR status.eq.archived  ', status: 'archived' });
  assert.deepEqual(calls.filters, [['status', 'archived']]);
  assert.match(calls.search, /^name\.ilike\.%cat name OR status eq archived%,species\.ilike\.%cat name OR status eq archived%/);
  assert.match(calls.search, /breed\.ilike\.|description\.ilike\.|address\.ilike\.|city\.ilike\.|province\.ilike\./);
  assert.doesNotMatch(calls.search, /status\.eq|% OR status\.eq/);

  const allStatuses = makeClient({ listings: [], count: 0 });
  const empty = await loadAdminListings(allStatuses.client, { status: '' });
  assert.equal(empty.state, 'empty');
  assert.deepEqual(allStatuses.calls.filters, []);
  assert.deepEqual(allStatuses.calls.rpc.map(({ name }) => name), ['has_role']);
});

test('caps page size, normalizes offset, and rejects unsupported status filters', async () => {
  const { client, calls } = makeClient({ listers: [{ user_id: 'lister-1', full_name: 'Jordan', total_count: 1 }] });
  const result = await loadAdminListings(client, { limit: 500, offset: -20 });
  assert.equal(result.limit, LISTING_MAX_PAGE_SIZE);
  assert.equal(LISTING_PAGE_SIZE, 20);
  assert.deepEqual(calls.range, [0, 99]);

  const invalidClient = makeClient();
  const invalid = await loadAdminListings(invalidClient.client, { status: 'Under review' });
  assert.equal(invalid.state, 'error');
  assert.equal(invalidClient.calls.auth, 0);
  assert.equal(invalidClient.calls.from.length, 0);
});

test('fails closed before reading listings when no user or Admin role is verified', async () => {
  const noUser = makeClient({ hasUser: false });
  assert.equal((await loadAdminListings(noUser.client)).state, 'error');
  assert.equal(noUser.calls.from.length, 0);

  const noAdmin = makeClient({ hasAdmin: false });
  const denied = await loadAdminListings(noAdmin.client);
  assert.equal(denied.state, 'error');
  assert.match(denied.message, /Only an authenticated Admin/);
  assert.deepEqual(noAdmin.calls.rpc, [{ name: 'has_role', params: { _role: 'admin' } }]);
  assert.equal(noAdmin.calls.from.length, 0);
});

test('returns retryable errors for listing-query and authorized lister-directory failures', async () => {
  const listingFailure = makeClient({ listingError: { code: '42501', status: 403 } });
  const denied = await loadAdminListings(listingFailure.client);
  assert.equal(denied.state, 'error');
  assert.match(denied.message, /denied access/);

  const listerFailure = makeClient({ listerError: { status: 403 } });
  const listerDenied = await loadAdminListings(listerFailure.client);
  assert.equal(listerDenied.state, 'error');
  assert.match(listerDenied.message, /denied access/);
});

test('renders loading, empty, error, pagination, statuses, and neutral unavailable-photo states', () => {
  const loading = renderListingsQueue({ state: 'loading', totalCount: null }, {});
  assert.match(loading, /role="status"/);
  assert.match(loading, /Loading pet listings/);
  assert.match(renderListingsQueue({ state: 'empty', totalCount: 0 }, {}), /No pet listings are available/);
  assert.match(renderListingsQueue({ state: 'empty', totalCount: 0 }, { search: 'milo', status: 'pending' }), /No pet listings match/);
  assert.match(renderListingsQueue({ state: 'error', message: 'Denied.' }, {}), /role="alert"/);
  assert.match(renderListingsQueue({ state: 'error', message: 'Denied.' }, {}), /data-listings-retry/);

  const success = renderListingsQueue({ state: 'success', listings: [listingRow], totalCount: 25 }, { limit: 20, offset: 0 });
  assert.match(success, /data-listings-page="next"/);
  assert.match(success, /pending/);
  assert.match(success, /No uploaded photos available/);
  assert.doesNotMatch(success, /<img\b|src=/i);
  assert.deepEqual(listingQueueStatus({ state: 'success' }), { state: 'success', label: 'Live' });
  assert.deepEqual(listingQueueStatus({ state: 'error' }), { state: 'error', label: 'Error' });
});

test('listing route refreshes on revisit and remains read-only with no image or mutation query', async () => {
  const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const dataSource = await readFile(new URL('../src/listings-data.js', import.meta.url), 'utf8');
  assert.match(appSource, /if \(next === 'listings'\) void refreshListings/);
  assert.match(appSource, /if \(event\.target\.id === 'listings-status'\)/);
  assert.match(appSource, /data-listings-page/);
  assert.doesNotMatch(dataSource, /\.from\(['"]profiles['"]\)/);
  assert.doesNotMatch(dataSource, /\.update\(|\.insert\(|\.delete\(|storage\.from|\.upload\(/i);
  assert.doesNotMatch(dataSource, /image_url|object_path|signedUrl/i);
});
