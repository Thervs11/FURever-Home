import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadPendingVerifications } from '../src/verification-data.js';
import { renderVerificationQueue, renderVerificationReview, verificationReviewHash, verificationStatus } from '../src/verification-view.js';

function makeClient({ requests = [], requestError = null, rpc = async () => ({ data: [], error: null }) } = {}) {
  const calls = { query: null, rpc: [] };
  const query = {
    select(fields) { calls.query.fields = fields; return this; },
    eq(column, value) { calls.query.filter = [column, value]; return this; },
    order(column, options) { calls.query.order = [column, options]; return Promise.resolve({ data: requests, error: requestError }); },
  };
  return {
    calls,
    client: {
      from(table) { calls.query = { table }; return query; },
      async rpc(name, params) { calls.rpc.push({ name, params }); return rpc(name, params); },
    },
  };
}

test('loads only pending verification metadata and resolves applicants through the Admin directory RPC', async () => {
  const requests = [{ id: 'request-1', user_id: 'user-101', status: 'pending', created_at: '2026-01-02T00:00:00Z' }];
  const directory = Array.from({ length: 101 }, (_, index) => ({
    user_id: `user-${index + 1}`,
    full_name: index === 100 ? 'Alex Applicant' : `Person ${index + 1}`,
    email: index === 100 ? 'alex@example.test' : `person${index + 1}@example.test`,
    total_count: 101,
  }));
  const { client, calls } = makeClient({
    requests,
    rpc: async (_name, params) => ({ data: directory.slice(params.p_offset, params.p_offset + params.p_limit), error: null }),
  });

  const result = await loadPendingVerifications(client);

  assert.deepEqual(calls.query, {
    table: 'verification_requests',
    fields: 'id,user_id,status,created_at',
    filter: ['status', 'pending'],
    order: ['created_at', { ascending: true }],
  });
  assert.deepEqual(calls.rpc.map(({ name, params }) => [name, params.p_search, params.p_role, params.p_limit, params.p_offset]), [
    ['admin_list_users', null, null, 100, 0],
    ['admin_list_users', null, null, 100, 100],
  ]);
  assert.equal(result.state, 'success');
  assert.deepEqual(result.requests[0].applicant, { full_name: 'Alex Applicant', email: 'alex@example.test' });
  assert.equal(Object.hasOwn(result.requests[0], 'document_url'), false);
});

test('returns an empty queue without making an Admin directory RPC call', async () => {
  const { client, calls } = makeClient();
  const result = await loadPendingVerifications(client);
  assert.deepEqual(result, { state: 'empty', requests: [], applicantError: null });
  assert.equal(calls.rpc.length, 0);
  assert.match(renderVerificationQueue(result), /No pending verification requests/);
});

test('shows request query failures with retry instead of an empty queue', async () => {
  const { client } = makeClient({ requestError: { code: '42501' } });
  const result = await loadPendingVerifications(client);
  assert.equal(result.state, 'error');
  const view = renderVerificationQueue(result);
  assert.match(view, /role="alert"/);
  assert.match(view, /data-verification-retry/);
  assert.doesNotMatch(view, /No pending verification requests/);
});

test('keeps request rows visible and reports missing applicant details when the directory RPC fails', async () => {
  const { client } = makeClient({
    requests: [{ id: 'request-1', user_id: 'user-1', status: 'pending', created_at: null }],
    rpc: async () => ({ data: null, error: { code: '42501' } }),
  });
  const result = await loadPendingVerifications(client);
  assert.equal(result.state, 'success');
  assert.equal(result.requests[0].applicant, null);
  assert.ok(result.applicantError);
  const view = renderVerificationQueue(result);
  assert.match(view, /Applicant information unavailable/);
  assert.match(view, /data-verification-retry/);
});

test('renders loading and pending queue fields with a request UUID route', () => {
  const loading = renderVerificationQueue({ state: 'loading', requests: [] });
  assert.match(loading, /role="status"/);
  assert.match(loading, /Loading pending verification requests/);

  const view = renderVerificationQueue({
    state: 'success',
    applicantError: null,
    requests: [{
      id: 'request-uuid-123',
      status: 'pending',
      created_at: '2026-04-05T00:00:00Z',
      applicant: { full_name: 'Alex Applicant', email: 'alex@example.test' },
    }],
  });
  assert.match(view, /Alex Applicant/);
  assert.match(view, /alex@example\.test/);
  assert.match(view, /pending/);
  assert.match(view, /data-verification-review="request-uuid-123"/);
  assert.equal(verificationReviewHash('request-uuid-123'), '#verification-review:request-uuid-123');
  assert.match(renderVerificationReview('request-uuid-123'), /request-uuid-123/);
});

test('maps the queue request lifecycle to Loading, Live, and Error header states', async () => {
  assert.deepEqual(verificationStatus({ state: 'loading' }), { state: 'loading', label: 'Loading' });
  assert.deepEqual(verificationStatus({ state: 'success', requests: [] }), { state: 'success', label: 'Live' });
  assert.deepEqual(verificationStatus({ state: 'empty', requests: [] }), { state: 'success', label: 'Live' });
  assert.deepEqual(verificationStatus({ state: 'error' }), { state: 'error', label: 'Error' });
  assert.deepEqual(verificationStatus({ state: 'success', applicantError: 'Directory unavailable' }), { state: 'error', label: 'Error' });

  const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const htmlSource = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(appSource, /const queueStatus = verificationStatus\(verificationData\)/);
  assert.match(appSource, /onVerificationQueue \? queueStatus\.label/);
  assert.match(appSource, /dataLabel\.dataset\.state = queueStatus\.state/);
  assert.match(htmlSource, /id="workspace-data-label"><i><\/i> Loading<\/span>/);
});

test('verification frontend does not query profiles or load document paths', async () => {
  const source = await Promise.all([
    readFile(new URL('../src/verification-data.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/verification-view.js', import.meta.url), 'utf8'),
  ]);
  for (const content of source) {
    assert.doesNotMatch(content, /\.from\(['"]profiles['"]\)/);
    assert.doesNotMatch(content, /document_url|front_path|back_path|selfie_path|createSignedUrl|download\(/i);
  }
});
