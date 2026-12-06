import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadPendingVerificationRequest, loadPendingVerifications, loadVerificationDocuments, reviewVerificationRequest } from '../src/verification-data.js';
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

function makeDocumentClient({ metadata, metadataError = null, metadataOverride, signedUrlErrors = {}, request = { id: 'request-1', user_id: 'user-1', status: 'pending' } } = {}) {
  const calls = { from: [], requestFilters: [], metadataFilters: [], signedUrls: [] };
  const client = {
    from(table) {
      calls.from.push(table);
      const filters = [];
      const query = {
        select(fields) { calls.select = fields; return this; },
        eq(column, value) { filters.push([column, value]); return this; },
        async maybeSingle() {
          if (table === 'verification_requests') {
            calls.requestFilters = filters;
            return { data: request, error: null };
          }
          calls.metadataFilters = filters;
          return { data: metadataOverride ?? metadata, error: metadataError };
        },
      };
      return query;
    },
    storage: {
      from(bucket) {
        return {
          async createSignedUrl(path, expiresIn) {
            calls.signedUrls.push({ bucket, path, expiresIn });
            const error = signedUrlErrors[path];
            return error ? { data: null, error } : { data: { signedUrl: `https://signed.example/${path}?token=secret` }, error: null };
          },
        };
      },
    },
  };
  return { client, calls };
}

const matchingDocuments = {
  verification_request_id: 'request-1',
  user_id: 'user-1',
  front_object_path: 'private/front.jpg',
  back_object_path: 'private/back.jpg',
  selfie_object_path: 'private/selfie.jpg',
};

function makeReviewClient({
  role = true,
  userId = 'admin-uuid-1',
  pendingId = 'request-1',
  updateError = null,
  updateId = 'request-1',
  authWait = null,
} = {}) {
  const calls = { user: 0, rpc: [], queries: [], updates: [] };
  const client = {
    auth: {
      async getUser() {
        calls.user += 1;
        if (authWait) await authWait;
        return { data: { user: { id: userId } }, error: null };
      },
    },
    async rpc(name, params) {
      calls.rpc.push({ name, params });
      return { data: role, error: null };
    },
    from(table) {
      const query = { table, filters: [], mode: 'select' };
      calls.queries.push(query);
      return {
        select(fields) { query.fields = fields; return this; },
        update(values) { query.mode = 'update'; query.values = values; calls.updates.push(query); return this; },
        eq(column, value) { query.filters.push([column, value]); return this; },
        async maybeSingle() {
          if (query.mode === 'select') {
            return { data: pendingId === query.filters.find(([column]) => column === 'id')?.[1] ? { id: pendingId } : null, error: null };
          }
          return { data: updateError || updateId !== query.filters.find(([column]) => column === 'id')?.[1] ? null : { id: updateId }, error: updateError };
        },
      };
    },
  };
  return { client, calls };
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
  assert.match(renderVerificationReview('request-uuid-123'), /role="status"/);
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

test('loads metadata for the selected request, verifies both IDs, and creates 60-second private previews', async () => {
  const { client, calls } = makeDocumentClient({ metadata: matchingDocuments });
  const requestResult = await loadPendingVerificationRequest(client, 'request-1');
  assert.equal(requestResult.state, 'success');
  assert.deepEqual(calls.requestFilters, [['id', 'request-1'], ['status', 'pending']]);

  const result = await loadVerificationDocuments(client, requestResult.request);
  assert.equal(result.state, 'success');
  assert.deepEqual(calls.metadataFilters, [['verification_request_id', 'request-1']]);
  assert.deepEqual(calls.signedUrls, [
    { bucket: 'verification-documents', path: 'private/front.jpg', expiresIn: 60 },
    { bucket: 'verification-documents', path: 'private/back.jpg', expiresIn: 60 },
    { bucket: 'verification-documents', path: 'private/selfie.jpg', expiresIn: 60 },
  ]);
  assert.equal(result.documents.front.url, 'https://signed.example/private/front.jpg?token=secret');
  assert.equal(Object.hasOwn(result, 'front_object_path'), false);
});

test('rejects metadata whose request ID or user ID does not match before signing any URL', async () => {
  const differentRequest = makeDocumentClient({ metadata: { ...matchingDocuments, verification_request_id: 'request-2' } });
  const requestResult = await loadPendingVerificationRequest(differentRequest.client, 'request-1');
  const wrongRequestResult = await loadVerificationDocuments(differentRequest.client, requestResult.request);
  assert.equal(wrongRequestResult.state, 'error');
  assert.match(wrongRequestResult.message, /does not match/);
  assert.deepEqual(differentRequest.calls.signedUrls, []);

  const differentUser = makeDocumentClient({ metadata: { ...matchingDocuments, user_id: 'user-2' } });
  const wrongUserResult = await loadVerificationDocuments(differentUser.client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  assert.equal(wrongUserResult.state, 'error');
  assert.match(wrongUserResult.message, /different user/);
  assert.deepEqual(differentUser.calls.signedUrls, []);
});

test('shows a useful error when document metadata is missing or access is denied', async () => {
  const missing = makeDocumentClient({ metadata: null });
  const missingResult = await loadVerificationDocuments(missing.client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  assert.equal(missingResult.state, 'error');
  assert.match(missingResult.message, /metadata is missing/);

  const denied = makeDocumentClient({ metadataError: { code: '42501' } });
  const deniedResult = await loadVerificationDocuments(denied.client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  assert.equal(deniedResult.state, 'error');
  assert.match(deniedResult.message, /denied access/);
});

test('reports partial signed URL failures without losing previews that succeeded', async () => {
  const { client } = makeDocumentClient({ metadata: matchingDocuments, signedUrlErrors: { 'private/back.jpg': { status: 403 } } });
  const result = await loadVerificationDocuments(client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  assert.equal(result.state, 'partial');
  assert.equal(result.documents.front.state, 'success');
  assert.equal(result.documents.back.state, 'error');
  assert.match(result.documents.back.message, /Access denied/);
  assert.equal(result.documents.selfie.state, 'success');
});

test('retry regenerates signed URLs and the review view exposes a retry control', async () => {
  const { client, calls } = makeDocumentClient({ metadata: matchingDocuments });
  await loadVerificationDocuments(client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  await loadVerificationDocuments(client, { id: 'request-1', user_id: 'user-1', status: 'pending' });
  assert.equal(calls.signedUrls.length, 6);
  assert.match(renderVerificationReview('request-1', { state: 'error', message: 'Failed.' }), /data-document-retry/);
  assert.match(renderVerificationReview('request-1', { state: 'partial', documents: {} }), /data-document-retry/);
  const review = renderVerificationReview('request-1', {
    state: 'success',
    documents: {
      front: { state: 'success', url: 'https://signed.example/front' },
      back: { state: 'success', url: 'https://signed.example/back' },
      selfie: { state: 'success', url: 'https://signed.example/selfie' },
    },
  });
  assert.match(review, /Front ID/);
  assert.match(review, /Back ID/);
  assert.match(review, /Selfie holding ID/);
  assert.match(review, /referrerpolicy="no-referrer"/);
});

test('the general queue does not retrieve document metadata, paths, or signed URLs', async () => {
  const { client, calls } = makeClient({ requests: [{ id: 'request-1', user_id: 'user-1', status: 'pending', created_at: null }] });
  await loadPendingVerifications(client);
  assert.equal(calls.query.table, 'verification_requests');
  assert.equal(calls.query.fields, 'id,user_id,status,created_at');
  assert.deepEqual(calls.rpc.map(({ name }) => name), ['admin_list_users']);
  const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const verificationSource = await readFile(new URL('../src/verification-data.js', import.meta.url), 'utf8');
  assert.match(appSource, /if \(page !== 'verification-review' \|\| !selectedVerificationId\) return/);
  assert.match(verificationSource, /export async function loadPendingVerifications/);
  assert.doesNotMatch(renderVerificationQueue({ state: 'success', requests: [{ id: 'request-1', user_id: 'user-1', status: 'pending' }] }), /object_path|signed\.example/);
});

test('approves a pending request with the authenticated Admin ID, timestamp, and pending-only filter', async () => {
  const { client, calls } = makeReviewClient();
  const reviewedAt = '2026-12-07T08:30:00.000Z';
  const result = await reviewVerificationRequest(client, {
    requestId: 'request-1', decision: 'approved', now: () => new Date(reviewedAt),
  });
  assert.deepEqual(result, { state: 'success', requestId: 'request-1', decision: 'approved' });
  assert.deepEqual(calls.updates[0].values, {
    status: 'approved', reviewed_by: 'admin-uuid-1', reviewed_at: reviewedAt, rejection_reason: null,
  });
  assert.deepEqual(calls.updates[0].filters, [['id', 'request-1'], ['status', 'pending']]);
  assert.deepEqual(calls.rpc, [{ name: 'has_role', params: { _role: 'admin' } }]);
});

test('rejects a pending request with a trimmed non-empty reason and the authenticated Admin ID', async () => {
  const { client, calls } = makeReviewClient({ userId: 'admin-uuid-7' });
  const result = await reviewVerificationRequest(client, {
    requestId: 'request-1', decision: 'rejected', rejectionReason: '  Photo is unclear  ',
    now: () => new Date('2026-12-07T08:31:00.000Z'),
  });
  assert.equal(result.state, 'success');
  assert.deepEqual(calls.updates[0].values, {
    status: 'rejected', reviewed_by: 'admin-uuid-7', reviewed_at: '2026-12-07T08:31:00.000Z', rejection_reason: 'Photo is unclear',
  });
});

test('requires a trimmed rejection reason before making any Supabase calls', async () => {
  for (const rejectionReason of ['', ' \t  \n']) {
    const { client, calls } = makeReviewClient();
    const result = await reviewVerificationRequest(client, { requestId: 'request-1', decision: 'rejected', rejectionReason });
    assert.equal(result.state, 'error');
    assert.equal(result.code, 'reason_required');
    assert.equal(calls.user, 0);
    assert.equal(calls.updates.length, 0);
  }
});

test('fails closed for non-Admins and never trusts a client role value', async () => {
  const { client, calls } = makeReviewClient({ role: false, userId: 'manager-uuid' });
  const result = await reviewVerificationRequest(client, { requestId: 'request-1', decision: 'approved', role: 'admin' });
  assert.equal(result.state, 'error');
  assert.equal(result.code, 'authorization');
  assert.deepEqual(calls.rpc, [{ name: 'has_role', params: { _role: 'admin' } }]);
  assert.equal(calls.updates.length, 0);
});

test('reports update failures and requests that are missing or already reviewed as failures', async () => {
  const failedUpdate = makeReviewClient({ updateError: { code: '42501' } });
  const failed = await reviewVerificationRequest(failedUpdate.client, { requestId: 'request-1', decision: 'approved' });
  assert.equal(failed.state, 'error');
  assert.equal(failed.code, 'database');

  const noLongerPending = makeReviewClient({ pendingId: null });
  const missing = await reviewVerificationRequest(noLongerPending.client, { requestId: 'request-1', decision: 'approved' });
  assert.equal(missing.state, 'error');
  assert.equal(missing.code, 'not_pending');
  assert.equal(noLongerPending.calls.updates.length, 0);

  const reviewedBetweenCheckAndUpdate = makeReviewClient({ updateId: null });
  const concurrentReview = await reviewVerificationRequest(reviewedBetweenCheckAndUpdate.client, { requestId: 'request-1', decision: 'approved' });
  assert.equal(concurrentReview.state, 'error');
  assert.equal(concurrentReview.code, 'not_pending');
});

test('prevents repeated submissions while a review is processing', async () => {
  let releaseAuth;
  const authWait = new Promise((resolve) => { releaseAuth = resolve; });
  const { client, calls } = makeReviewClient({ authWait });
  const firstSubmission = reviewVerificationRequest(client, { requestId: 'request-1', decision: 'approved' });
  const repeatedSubmission = await reviewVerificationRequest(client, { requestId: 'request-1', decision: 'approved' });
  assert.equal(repeatedSubmission.state, 'busy');
  assert.equal(calls.user, 1);
  releaseAuth();
  assert.equal((await firstSubmission).state, 'success');
});

test('review screen exposes labeled actions, confirmation, and processing states; success refreshes queue and Overview', async () => {
  const view = renderVerificationReview('request-1', {
    state: 'success', documents: { front: {}, back: {}, selfie: {} },
  }, { state: 'processing' });
  assert.match(view, /data-review-action="approved" disabled/);
  assert.match(view, /data-review-action="rejected" disabled/);
  assert.match(view, /data-rejection-reason/);
  assert.match(view, /Saving review decision/);
  const staleView = renderVerificationReview('request-1', {
    state: 'success', documents: { front: {}, back: {}, selfie: {} },
  }, { state: 'stale', message: 'This request is no longer pending.' });
  assert.match(staleView, /Return to queue/);
  assert.doesNotMatch(staleView, /data-review-action=/);

  const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const dataSource = await readFile(new URL('../src/overview-data.js', import.meta.url), 'utf8');
  assert.match(appSource, /window\.confirm\('Reject this verification request/);
  assert.match(appSource, /if \(next === 'verification'\) void refreshVerifications\(\)/);
  assert.match(appSource, /refreshOverview\(\{ force: true, background: true \}\)/);
  assert.match(appSource, /result\.code === 'not_pending'/);
  assert.match(dataSource, /countRows\(client, 'verification_requests', 'id', 'pending'\)/);
});

test('does not attempt audit writes without an established insert permission', async () => {
  const overviewSource = await readFile(new URL('../src/overview-data.js', import.meta.url), 'utf8');
  const appSource = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  assert.match(overviewSource, /\.from\('audit_logs'\)\s*\.select\('action,target_type,created_at'\)/);
  assert.doesNotMatch(overviewSource, /\.from\(['"]audit_logs['"]\)\s*\.insert\(/);
  assert.doesNotMatch(appSource, /\.from\(['"]audit_logs['"]\)\s*\.insert\(/);
});
