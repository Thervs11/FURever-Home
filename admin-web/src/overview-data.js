function queryErrorState(error) {
  const status = error?.status ?? error?.statusCode;
  if (status === 401 || status === 403 || error?.code === '42501' || error?.code === 'PGRST301') {
    return { state: 'error', message: 'Access denied by the existing Supabase policies.' };
  }
  if (error?.name === 'AuthRetryableFetchError' || status === 0 || !status) {
    return { state: 'error', message: 'Could not reach Supabase. Check your connection and retry.' };
  }
  return { state: 'error', message: 'Could not load this Overview section. Retry in a moment.' };
}

async function countRows(client, table, column, status = null) {
  try {
    let query = client.from(table).select(column, { count: 'exact', head: true });
    if (status) query = query.eq('status', status);

    const { count, error } = await query;
    if (error) return queryErrorState(error);
    if (!Number.isInteger(count) || count < 0) {
      return { state: 'error', message: 'Supabase did not return an exact count.' };
    }
    return { state: 'success', count };
  } catch (error) {
    return queryErrorState(error);
  }
}

async function recentAudit(client) {
  try {
    const { data, error } = await client
      .from('audit_logs')
      .select('action,target_type,created_at')
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) return queryErrorState(error);
    if (!Array.isArray(data)) {
      return { state: 'error', message: 'Supabase returned an invalid activity response.' };
    }
    if (data.length === 0) return { state: 'empty', items: [] };
    return { state: 'success', items: data };
  } catch (error) {
    return queryErrorState(error);
  }
}

async function totalUsers(client) {
  try {
    const { data, error } = await client.rpc('admin_count_users');
    if (error) return queryErrorState(error);

    const isIntegerNumber = typeof data === 'number' && Number.isSafeInteger(data) && data >= 0;
    const isIntegerString = typeof data === 'string' && /^(0|[1-9]\d*)$/.test(data);
    if (!isIntegerNumber && !isIntegerString) {
      return { state: 'error', message: 'Supabase returned an invalid user count.' };
    }

    const count = isIntegerString && Number.isSafeInteger(Number(data)) ? Number(data) : data;
    return { state: 'success', count };
  } catch (error) {
    return queryErrorState(error);
  }
}

export async function loadOverviewData(client) {
  const [pendingVerifications, pendingListings, approvedListings, totalReports, recentActivity, totalUsersCount] = await Promise.all([
    countRows(client, 'verification_requests', 'id', 'pending'),
    countRows(client, 'pet_listings', 'id', 'pending'),
    countRows(client, 'pet_listings', 'id', 'approved'),
    countRows(client, 'reports', 'id'),
    recentAudit(client),
    totalUsers(client),
  ]);

  return {
    pendingVerifications,
    pendingListings,
    approvedListings,
    totalReports,
    recentActivity,
    totalUsers: totalUsersCount,
  };
}
