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
      user_id: request.user_id,
      status: request.status,
      created_at: request.created_at,
      applicant: applicants.get(request.user_id) || null,
    }));

    return { state: 'success', requests, applicantError };
  } catch (error) {
    return { state: 'error', message: queryErrorMessage(error), requests: [] };
  }
}

function reviewErrorMessage(error) {
  if (error?.code === '42501' || error?.status === 403) {
    return 'Supabase denied access to this verification data. Confirm this session has Admin access.';
  }
  if (error?.name === 'AuthSessionMissingError' || error?.status === 401) {
    return 'Your Admin session has expired. Sign in again to view verification documents.';
  }
  if (error?.name === 'TypeError' || error?.status === 0) {
    return 'Could not reach Supabase. Check your connection and retry.';
  }
  return 'Could not load verification documents. Retry in a moment.';
}

export async function loadPendingVerificationRequest(client, requestId) {
  if (!requestId) return { state: 'error', message: 'No verification request is selected.' };
  try {
    const { data, error } = await client
      .from('verification_requests')
      .select('id,user_id,status,created_at')
      .eq('id', requestId)
      .eq('status', 'pending')
      .maybeSingle();

    if (error) return { state: 'error', message: reviewErrorMessage(error) };
    if (!data) return { state: 'error', message: 'This pending verification request could not be found.' };
    if (data.id !== requestId || !data.user_id || data.status !== 'pending') {
      return { state: 'error', message: 'The selected pending verification request is invalid.' };
    }
    return { state: 'success', request: data };
  } catch (error) {
    return { state: 'error', message: reviewErrorMessage(error) };
  }
}

const DOCUMENT_BUCKET = 'verification-documents';
const SIGNED_URL_TTL_SECONDS = 60;
const DOCUMENT_PATH_FIELDS = [
  ['front', 'front_object_path'],
  ['back', 'back_object_path'],
  ['selfie', 'selfie_object_path'],
];

function documentFailure(error) {
  if (error?.code === '42501' || error?.status === 403) {
    return 'Access denied while generating this document preview.';
  }
  if (error?.name === 'AuthSessionMissingError' || error?.status === 401) {
    return 'Your Admin session has expired. Sign in again to view this document.';
  }
  return 'Could not generate a secure preview. Retry to generate a fresh link.';
}

export async function loadVerificationDocuments(client, request) {
  if (!request?.id || !request?.user_id || request.status !== 'pending') {
    return { state: 'error', message: 'The selected pending verification request is invalid.' };
  }

  let metadata;
  try {
    const result = await client
      .from('verification_documents')
      .select('verification_request_id,user_id,front_object_path,back_object_path,selfie_object_path')
      .eq('verification_request_id', request.id)
      .maybeSingle();
    if (result.error) return { state: 'error', message: reviewErrorMessage(result.error) };
    metadata = result.data;
  } catch (error) {
    return { state: 'error', message: reviewErrorMessage(error) };
  }

  if (!metadata) return { state: 'error', message: 'Document metadata is missing for this verification request.' };
  if (metadata.verification_request_id !== request.id) {
    return { state: 'error', message: 'Document metadata does not match the selected verification request.' };
  }
  if (metadata.user_id !== request.user_id) {
    return { state: 'error', message: 'Document metadata belongs to a different user. Previews were blocked.' };
  }

  const documents = {};
  await Promise.all(DOCUMENT_PATH_FIELDS.map(async ([key, pathField]) => {
    const path = metadata[pathField];
    if (typeof path !== 'string' || !path.trim()) {
      documents[key] = { state: 'error', message: 'This document is not available.' };
      return;
    }
    try {
      const { data, error } = await client.storage.from(DOCUMENT_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
      if (error || !data?.signedUrl) {
        documents[key] = { state: 'error', message: documentFailure(error) };
        return;
      }
      documents[key] = { state: 'success', url: data.signedUrl };
    } catch (error) {
      documents[key] = { state: 'error', message: documentFailure(error) };
    }
  }));

  const succeeded = Object.values(documents).filter((document) => document.state === 'success').length;
  return { state: succeeded === Object.keys(documents).length ? 'success' : 'partial', documents };
}
