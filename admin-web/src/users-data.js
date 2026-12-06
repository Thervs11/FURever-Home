export const USER_PAGE_SIZE = 50;
export const USER_MAX_PAGE_SIZE = 100;

function errorMessage(error) {
  if (error?.code === '42501' || error?.status === 403) {
    return 'Supabase denied access to the Admin user directory. Confirm this session has Admin access.';
  }
  if (error?.name === 'AuthSessionMissingError' || error?.status === 401) {
    return 'Your Admin session has expired. Sign in again to view users.';
  }
  if (error?.name === 'TypeError' || error?.status === 0) {
    return 'Could not reach Supabase. Check your connection and retry.';
  }
  return 'Could not load the Admin user directory. Retry in a moment.';
}

export async function loadAdminUsers(client, { search = '', role = '', limit = USER_PAGE_SIZE, offset = 0 } = {}) {
  const safeLimit = Math.min(USER_MAX_PAGE_SIZE, Math.max(1, Math.trunc(Number(limit) || USER_PAGE_SIZE)));
  const safeOffset = Math.max(0, Math.trunc(Number(offset) || 0));
  const params = {
    p_search: String(search).trim() || null,
    p_role: String(role).trim() || null,
    p_limit: safeLimit,
    p_offset: safeOffset,
  };

  try {
    const { data, error } = await client.rpc('admin_list_users', params);
    if (error) return { state: 'error', message: errorMessage(error) };
    if (!Array.isArray(data)) return { state: 'error', message: 'Supabase returned an unexpected response for the user directory.' };

    const parsedTotal = data.length ? Number(data[0].total_count) : 0;
    if (!Number.isSafeInteger(parsedTotal) || parsedTotal < 0) {
      return { state: 'error', message: 'Supabase returned an invalid user directory count.' };
    }
    return {
      state: data.length ? 'success' : 'empty',
      users: data,
      totalCount: parsedTotal,
      limit: safeLimit,
      offset: safeOffset,
    };
  } catch (error) {
    return { state: 'error', message: errorMessage(error) };
  }
}
