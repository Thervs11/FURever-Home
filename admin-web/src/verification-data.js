const DIRECTORY_PAGE_SIZE = 100;

function queryErrorMessage(error) {
  if (error?.code === '42501' || error?.status === 403) {
    return 'Supabase denied access to verification requests. Confirm this session has Admin access.';
  }
  if (error?.name === 'AuthSessionMissingError' || error?.status === 401) {
    return 'Your Admin session has expired. Sign in again to view verification requests.';
  }
  if (error?.name === 'TypeError' || error?.status === 0) {
    return 'Could not reach Supabase. Check your connection and retry.';
  }
  return 'Could not load pending verification requests. Retry in a moment.';
}

function parseDirectoryCount(value) {
  const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

async function loadApplicantDirectory(client, userIds) {
  const applicants = new Map();
  let offset = 0;
  let totalCount = null;

  try {
    while (applicants.size < userIds.size && (totalCount === null || offset < totalCount)) {
      const { data, error } = await client.rpc('admin_list_users', {
        p_search: null,
        p_role: null,
        p_limit: DIRECTORY_PAGE_SIZE,
        p_offset: offset,
      });
      if (error) return { applicants, error: queryErrorMessage(error) };
      if (!Array.isArray(data)) {
        return { applicants, error: 'Supabase returned an unexpected Admin directory response.' };
      }
      if (data.length === 0) break;

      for (const user of data) {
        if (userIds.has(user.user_id)) {
          applicants.set(user.user_id, {
            full_name: user.full_name,
            email: user.email,
          });
        }
      }

      const pageTotal = parseDirectoryCount(data[0]?.total_count);
      if (pageTotal !== null) totalCount = pageTotal;
      offset += data.length;
      if (data.length < DIRECTORY_PAGE_SIZE && totalCount === null) break;
    }
  } catch (error) {
    return { applicants, error: queryErrorMessage(error) };
  }

  return { applicants, error: null };
}

export async function loadPendingVerifications(client) {
  try {
    const { data, error } = await client
      .from('verification_requests')
      .select('id,user_id,status,created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) return { state: 'error', message: queryErrorMessage(error), requests: [] };
    if (!Array.isArray(data)) {
      return { state: 'error', message: 'Supabase returned an unexpected verification request response.', requests: [] };
    }
    if (data.length === 0) return { state: 'empty', requests: [], applicantError: null };

    const userIds = new Set(data.map(({ user_id: userId }) => userId).filter(Boolean));
    const { applicants, error: applicantError } = await loadApplicantDirectory(client, userIds);
    const requests = data.map((request) => ({
      id: request.id,
      status: request.status,
      created_at: request.created_at,
      applicant: applicants.get(request.user_id) || null,
    }));

    return { state: 'success', requests, applicantError };
  } catch (error) {
    return { state: 'error', message: queryErrorMessage(error), requests: [] };
  }
}
