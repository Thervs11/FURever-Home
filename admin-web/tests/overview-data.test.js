import assert from 'node:assert/strict';
import test from 'node:test';
import { loadOverviewData } from '../src/overview-data.js';
import { renderOverviewMetric } from '../src/overview-view.js';

function makeClient(results) {
  const calls = [];
  const client = {
    from(table) {
      const call = { table };
      calls.push(call);
      const builder = {
        select(columns, options) { call.columns = columns; call.options = options; return builder; },
        eq(column, value) { call.filter = { column, value }; return builder; },
        order(column, options) { call.order = { column, ...options }; return builder; },
        limit(value) { call.limit = value; return builder; },
        then(resolve, reject) {
          const key = call.filter ? `${table}:${call.filter.value}` : table;
          const result = results[key];
          return (result instanceof Error ? Promise.reject(result) : Promise.resolve(result)).then(resolve, reject);
        },
      };
      return builder;
    },
      rpc(name) {
        calls.push({ rpc: name });
        const result = results[name];
        return result instanceof Error ? Promise.reject(result) : Promise.resolve(result);
      },
  };
  return { client, calls };
}

function successResults(overrides = {}) {
  return {
    'verification_requests:pending': { count: 2, error: null },
    'pet_listings:pending': { count: 3, error: null },
    'pet_listings:approved': { count: 7, error: null },
    reports: { count: 4, error: null },
    audit_logs: { data: [{ action: 'Listing approved', target_type: 'pet_listing', created_at: '2026-12-01T00:00:00Z' }], error: null },
    admin_count_users: { data: 42, error: null },
    ...overrides,
  };
}

test('loads only the requested exact-count fields and minimal audit columns', async () => {
  const { client, calls } = makeClient(successResults());
  const result = await loadOverviewData(client);

  assert.deepEqual(result.pendingVerifications, { state: 'success', count: 2 });
  assert.deepEqual(result.pendingListings, { state: 'success', count: 3 });
  assert.deepEqual(result.approvedListings, { state: 'success', count: 7 });
  assert.deepEqual(result.totalReports, { state: 'success', count: 4 });
  assert.deepEqual(result.totalUsers, { state: 'success', count: 42 });
  assert.equal(result.recentActivity.state, 'success');
  assert.deepEqual(calls.find((call) => call.rpc), { rpc: 'admin_count_users' });
  assert.ok(calls.filter((call) => call.table && call.table !== 'audit_logs').every((call) => call.options?.count === 'exact' && call.options?.head === true));
  assert.ok(calls.filter((call) => call.table && call.table !== 'audit_logs').every((call) => call.columns === 'id'));
  assert.equal(calls.some((call) => call.table === 'profiles'), false);
  assert.equal(calls.some((call) => String(call.columns).includes('document_url')), false);
  const auditCall = calls.find((call) => call.table === 'audit_logs');
  assert.equal(auditCall.columns, 'action,target_type,created_at');
  assert.deepEqual(auditCall.order, { column: 'created_at', ascending: false });
  assert.equal(auditCall.limit, 5);
});

test('renders a scalar Total Users count and a valid zero as zero', async () => {
  const positive = renderOverviewMetric('Total users', { state: 'success', count: 42 }, 'Current total', '♙', { retry: true });
  assert.match(positive, /class="metric-number">42<\/div>/);

  const { client } = makeClient(successResults({ admin_count_users: { data: 0, error: null } }));
  const result = await loadOverviewData(client);
  assert.deepEqual(result.totalUsers, { state: 'success', count: 0 });
  const zero = renderOverviewMetric('Total users', result.totalUsers, 'Current total', '♙', { retry: true });
  assert.match(zero, /class="metric-number">0<\/div>/);
});

test('keeps count RPC errors out of the success zero state and offers retry', async () => {
  const { client } = makeClient(successResults({ admin_count_users: { data: null, error: { code: '42501', status: 403 } } }));
  const result = await loadOverviewData(client);
  assert.deepEqual(result.totalUsers, {
    state: 'error',
    message: 'Access denied by the existing Supabase policies.',
  });
  const error = renderOverviewMetric('Total users', result.totalUsers, 'Current total', '♙', { retry: true });
  assert.match(error, /data-state="error" role="alert"/);
  assert.match(error, /data-retry-overview/);
  assert.doesNotMatch(error, /class="metric-number">0<\/div>/);
});

test('keeps a successful zero count distinct from loading and error states', async () => {
  const { client } = makeClient(successResults({
    'verification_requests:pending': { count: 0, error: null },
    'pet_listings:pending': { count: 0, error: null },
    'pet_listings:approved': { count: 0, error: null },
    reports: { count: 0, error: null },
  }));
  const result = await loadOverviewData(client);
  assert.deepEqual(result.pendingVerifications, { state: 'success', count: 0 });
  assert.deepEqual(result.pendingListings, { state: 'success', count: 0 });
  assert.deepEqual(result.approvedListings, { state: 'success', count: 0 });
  assert.deepEqual(result.totalReports, { state: 'success', count: 0 });
});

test('keeps policy-denied counts as errors instead of displaying zero', async () => {
  const { client } = makeClient(successResults({
    'verification_requests:pending': { count: null, error: { code: '42501', status: 403 } },
  }));
  const result = await loadOverviewData(client);
  assert.deepEqual(result.pendingVerifications, {
    state: 'error',
    message: 'Access denied by the existing Supabase policies.',
  });
});

test('keeps network failures separate from zero counts', async () => {
  const { client } = makeClient(successResults({ reports: new TypeError('Network request failed') }));
  const result = await loadOverviewData(client);
  assert.equal(result.totalReports.state, 'error');
  assert.match(result.totalReports.message, /Could not reach Supabase/);
});

test('shows an empty audit state when the permitted query returns no events', async () => {
  const { client } = makeClient(successResults({ audit_logs: { data: [], error: null } }));
  const result = await loadOverviewData(client);
  assert.deepEqual(result.recentActivity, { state: 'empty', items: [] });
});
