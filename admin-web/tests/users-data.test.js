import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { loadAdminUsers, USER_MAX_PAGE_SIZE, USER_PAGE_SIZE } from '../src/users-data.js';
import { renderUserDetails, renderUsersTable } from '../src/users-view.js';

function makeClient(result) {
  const calls = [];
  return {
    calls,
    client: {
      async rpc(name, params) {
        calls.push({ name, params });
        if (result instanceof Error) throw result;
        return result;
      },
    },
  };
}

const user = {
  user_id: 'user-123',
  full_name: 'Taylor Example',
  email: 'taylor@example.test',
  created_at: '2026-01-02T00:00:00Z',
  roles: ['Adopter', 'Pet Lister'],
  total_count: 1,
};

test('calls the Admin directory RPC with default search, role, page size, and offset', async () => {
  const { client, calls } = makeClient({ data: [user], error: null });
  const result = await loadAdminUsers(client);
  assert.deepEqual(calls, [{
    name: 'admin_list_users',
    params: { p_search: null, p_role: null, p_limit: USER_PAGE_SIZE, p_offset: 0 },
  }]);
  assert.equal(result.state, 'success');
  assert.equal(result.totalCount, 1);
});

test('passes trimmed search text through p_search', async () => {
  const { client, calls } = makeClient({ data: [], error: null });
  await loadAdminUsers(client, { search: '  taylor@site.test  ' });
  assert.equal(calls[0].params.p_search, 'taylor@site.test');
});

test('passes the lowercase Admin role value through p_role', async () => {
  const { client, calls } = makeClient({ data: [], error: null });
  await loadAdminUsers(client, { role: 'admin' });
  assert.equal(calls[0].params.p_role, 'admin');
});

test('keeps friendly role labels while rendering exact lowercase database values', () => {
  const view = renderUsersTable({ state: 'empty', users: [], totalCount: 0 });
  for (const [label, value] of [
    ['Adopter', 'adopter'],
    ['Pet Lister', 'pet_lister'],
    ['Manager', 'manager'],
    ['Admin', 'admin'],
  ]) {
    assert.match(view, new RegExp(`<option value="${value}"[^>]*>${label}</option>`));
  }
  assert.match(view, /<option value="" selected>All roles<\/option>/);
});

test('passes pagination arguments and caps requested pages at 100', async () => {
  const { client, calls } = makeClient({ data: [user], error: null });
  await loadAdminUsers(client, { limit: 75, offset: 150 });
  await loadAdminUsers(client, { limit: 500, offset: 200 });
  assert.deepEqual(calls.map(({ params }) => [params.p_limit, params.p_offset]), [[75, 150], [USER_MAX_PAGE_SIZE, 200]]);
});

test('represents an empty RPC result as an empty state with zero total', async () => {
  const { client } = makeClient({ data: [], error: null });
  const result = await loadAdminUsers(client);
  assert.deepEqual(result, { state: 'empty', users: [], totalCount: 0, limit: USER_PAGE_SIZE, offset: 0 });
  assert.match(renderUsersTable(result), /No user accounts were returned/);
  assert.match(renderUsersTable(result, { search: 'missing' }), /No users match the current search and role filter/);
});

test('keeps RPC errors visible and provides a retry action', async () => {
  const { client } = makeClient({ data: null, error: { code: '42501' } });
  const result = await loadAdminUsers(client);
  assert.equal(result.state, 'error');
  assert.match(renderUsersTable(result), /role="alert"/);
  assert.match(renderUsersTable(result), /data-users-retry/);
});

test('renders the loading state without presenting empty results', () => {
  const view = renderUsersTable({ state: 'loading', users: [], totalCount: null });
  assert.match(view, /role="status"/);
  assert.match(view, /Loading users from Supabase/);
  assert.doesNotMatch(view, /No user accounts were returned/);
});

test('renders every returned role and uses only returned directory details', () => {
  const view = renderUsersTable({ state: 'success', users: [user], totalCount: 1 }, { limit: 50, offset: 0 });
  assert.match(view, /Adopter/);
  assert.match(view, /Pet Lister/);
  const details = renderUserDetails(user);
  assert.match(details, /taylor@example\.test/);
  assert.match(details, /user-123/);
  assert.doesNotMatch(details, /phone|address|document/i);
});

test('production user modules contain no sample account records', async () => {
  const source = await Promise.all([
    readFile(new URL('../src/users-data.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/users-view.js', import.meta.url), 'utf8'),
    readFile(new URL('../app.js', import.meta.url), 'utf8'),
  ]);
  for (const content of source) {
    assert.doesNotMatch(content, /mock user|sample user|demo user|fake user|@example\.com/i);
  }
});
