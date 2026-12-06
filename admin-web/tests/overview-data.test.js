import assert from 'node:assert/strict';
import test from 'node:test';
import { loadOverviewData } from '../src/overview-data.js';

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
  assert.equal(result.recentActivity.state, 'success');
  assert.ok(calls.filter((call) => call.table !== 'audit_logs').every((call) => call.options?.count === 'exact' && call.options?.head === true));
  assert.ok(calls.filter((call) => call.table !== 'audit_logs').every((call) => call.columns === 'id'));
  assert.equal(calls.some((call) => call.table === 'profiles'), false);
  assert.equal(calls.some((call) => String(call.columns).includes('document_url')), false);
  const auditCall = calls.find((call) => call.table === 'audit_logs');
  assert.equal(auditCall.columns, 'action,target_type,created_at');
  assert.deepEqual(auditCall.order, { column: 'created_at', ascending: false });
  assert.equal(auditCall.limit, 5);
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
