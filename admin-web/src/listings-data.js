export const LISTING_STATUSES = ['pending', 'approved', 'rejected', 'adopted', 'archived'];
export const LISTING_PAGE_SIZE = 20;
export const LISTING_MAX_PAGE_SIZE = 100;
const LISTER_DIRECTORY_PAGE_SIZE = 100;

function queryErrorMessage(error) {
  if (error?.code === '42501' || error?.status === 403 || error?.code === 'PGRST301') {
    return 'Supabase denied access to the listing queue. Confirm this session has Admin access.';
  }
  if (error?.name === 'AuthSessionMissingError' || error?.status === 401) {
    return 'Your Admin session has expired. Sign in again to view listings.';
  }
  if (error?.name === 'TypeError' || error?.status === 0) {
    return 'Could not reach Supabase. Check your connection and retry.';
  }
  return 'Could not load pet listings. Retry in a moment.';
}

function safeSearch(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

function safeLimit(value) {
  const parsed = Math.trunc(Number(value));
  return Number.isFinite(parsed) && parsed > 0
    ? Math.min(parsed, LISTING_MAX_PAGE_SIZE)
    : LISTING_PAGE_SIZE;
}

function safeOffset(value) {
  const parsed = Math.trunc(Number(value));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

async function verifyAdmin(client) {
  try {
    const { data: userData, error: userError } = await client.auth.getUser();
    if (userError || !userData?.user?.id) {
      return { error: 'Your Admin session could not be verified. Sign in again to view listings.' };
    }
    const { data: hasAdminRole, error: roleError } = await client.rpc('has_role', { _role: 'admin' });
    if (roleError) return { error: queryErrorMessage(roleError) };
    if (hasAdminRole !== true) return { error: 'Access denied. Only an authenticated Admin can view this listing queue.' };
    return { verified: true };
  } catch (error) {
    return { error: queryErrorMessage(error) };
  }
}

function parseTotalCount(value) {
  const count = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
}

async function loadListerDirectory(client, listerIds) {
  const listers = new Map();
  if (!listerIds.size) return { listers, error: null };

  let offset = 0;
  let totalCount = null;
  try {
    while (listers.size < listerIds.size && (totalCount === null || offset < totalCount)) {
      const { data, error } = await client.rpc('admin_list_users', {
        p_search: null,
        p_role: 'pet_lister',
        p_limit: LISTER_DIRECTORY_PAGE_SIZE,
        p_offset: offset,
      });
      if (error) return { listers, error: queryErrorMessage(error) };
      if (!Array.isArray(data)) return { listers, error: 'Supabase returned an unexpected Admin lister directory response.' };
      if (!data.length) break;

      for (const user of data) {
        if (listerIds.has(user.user_id)) {
          listers.set(user.user_id, {
            user_id: user.user_id,
            full_name: user.full_name || null,
            email: user.email || null,
          });
        }
      }

      const pageTotal = parseTotalCount(data[0]?.total_count);
      if (pageTotal !== null) totalCount = pageTotal;
      offset += data.length;
      if (data.length < LISTER_DIRECTORY_PAGE_SIZE && totalCount === null) break;
    }
  } catch (error) {
    return { listers, error: queryErrorMessage(error) };
  }
  return { listers, error: null };
}

export async function loadAdminListings(client, { search = '', status = '', limit = LISTING_PAGE_SIZE, offset = 0 } = {}) {
  const safeStatus = String(status ?? '').trim();
  if (safeStatus && !LISTING_STATUSES.includes(safeStatus)) {
    return { state: 'error', message: 'The selected listing status is invalid.', listings: [], totalCount: null };
  }

  const safeTerm = safeSearch(search);
  const safePageSize = safeLimit(limit);
  const safePageOffset = safeOffset(offset);
  const auth = await verifyAdmin(client);
  if (auth.error) return { state: 'error', message: auth.error, listings: [], totalCount: null };

  let response;
  try {
    let query = client
      .from('pet_listings')
      .select('id,lister_id,name,species,breed,age_months,gender,city,province,status,created_at', { count: 'exact' });
    if (safeStatus) query = query.eq('status', safeStatus);
    if (safeTerm) {
      const searchFields = ['name', 'species', 'breed', 'description', 'address', 'city', 'province'];
      const filters = searchFields.map((field) => `${field}.ilike.%${safeTerm}%`).join(',');
      query = query.or(filters);
    }
    response = await query
      .order('created_at', { ascending: false })
      .range(safePageOffset, safePageOffset + safePageSize - 1);
  } catch (error) {
    return { state: 'error', message: queryErrorMessage(error), listings: [], totalCount: null };
  }

  if (response.error) return { state: 'error', message: queryErrorMessage(response.error), listings: [], totalCount: null };
  if (!Array.isArray(response.data)) {
    return { state: 'error', message: 'Supabase returned an unexpected listing response.', listings: [], totalCount: null };
  }
  const totalCount = parseTotalCount(response.count);
  if (totalCount === null) return { state: 'error', message: 'Supabase did not return a valid listing count.', listings: [], totalCount: null };
  if (!response.data.length) {
    return { state: 'empty', listings: [], totalCount: 0, limit: safePageSize, offset: safePageOffset };
  }

  const listerIds = new Set(response.data.map((listing) => listing.lister_id).filter(Boolean));
  const { listers, error: listerError } = await loadListerDirectory(client, listerIds);
  if (listerError) return { state: 'error', message: listerError, listings: [], totalCount: null };

  const listings = response.data.map((listing) => ({
    ...listing,
    lister: { full_name: listers.get(listing.lister_id)?.full_name || 'Lister information unavailable' },
  }));
  return { state: 'success', listings, totalCount, limit: safePageSize, offset: safePageOffset };
}

const LISTING_ID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const LISTING_DETAIL_COLUMNS = 'id,lister_id,name,species,breed,age_months,gender,description,health_status,vaccination_status,address,city,province,latitude,longitude,status,reviewed_by,reviewed_at,created_at,updated_at';

export async function loadAdminListingDetail(client, listingId) {
  const id = String(listingId ?? '').trim();
  if (!LISTING_ID_PATTERN.test(id)) {
    return { state: 'missing', message: 'This listing could not be found.' };
  }

  const auth = await verifyAdmin(client);
  if (auth.error) return { state: 'error', message: auth.error };

  let result;
  try {
    result = await client
      .from('pet_listings')
      .select(LISTING_DETAIL_COLUMNS)
      .eq('id', id)
      .maybeSingle();
  } catch (error) {
    return { state: 'error', message: queryErrorMessage(error) };
  }
  if (result.error) return { state: 'error', message: queryErrorMessage(result.error) };
  if (!result.data) return { state: 'missing', message: 'This listing could not be found or is not available to this Admin session.' };

  const { listers, error: listerError } = await loadListerDirectory(client, new Set([result.data.lister_id].filter(Boolean)));
  return {
    state: 'success',
    listing: {
      ...result.data,
      lister: listers.get(result.data.lister_id) || null,
    },
    listerError,
  };
}
