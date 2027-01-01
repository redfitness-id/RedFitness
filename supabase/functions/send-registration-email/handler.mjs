const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const maxBodyBytes = 4096;
const tooLarge = Symbol('Body exceeds size limit');
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const emailAddress = /^[^\s@<>,;:"()[\]\\]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function reply(body, status, headers = {}) {
  return Response.json(body, { status, headers: { ...corsHeaders, 'Cache-Control': 'no-store', ...headers } });
}

async function readBody(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let body = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return tooLarge;
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

function field(value, max) {
  if (value == null || value === '') return null;
  if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/u.test(value)) throw new Error('Invalid field');
  const normalized = value.trim();
  if (normalized.length > max) throw new Error('Invalid field length');
  return normalized || null;
}

function registration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('Invalid registration');
  const firstName = field(body.first_name, 100);
  const lastName = field(body.last_name, 100);
  const email = field(body.email, 254)?.toLowerCase();
  const phone = field(body.phone, 32);
  const clubId = field(body.club_id, 36)?.toLowerCase() ?? null;
  const source = body.source ?? 'free_trial';
  if (!firstName || !email || !emailAddress.test(email) || (clubId && !uuid.test(clubId)) ||
      (phone && (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, '')))) ||
      !['free_trial', 'whatsapp'].includes(source)) {
    throw new Error('Invalid registration');
  }
  return {
    p_first_name: firstName,
    p_last_name: lastName,
    p_email: email,
    p_phone: phone?.replace(/[\s().-]/g, '') ?? null,
    p_club_id: clubId,
    p_source: source,
  };
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = value => value.replace(/[&<>"']/g, character => htmlEntities[character]);

export function registrationHandler({ record, notify, report }) {
  return async request => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      return reply({ error: 'Expected application/json' }, 415);
    }
    if (Number(request.headers.get('content-length')) > maxBodyBytes) {
      return reply({ error: 'Request too large' }, 413);
    }
    let submission;
    try {
      const body = await readBody(request);
      if (body === tooLarge) return reply({ error: 'Request too large' }, 413);
      submission = registration(body);
    } catch {
      return reply({ error: 'Invalid registration' }, 400);
    }
    let inserted;
    try {
      inserted = await record(submission);
    } catch (error) {
      if (error?.code === 'PT429') {
        return reply({ error: 'Registration rate limit reached' }, 429, {
          'Retry-After': '900',
          'Access-Control-Expose-Headers': 'Retry-After',
        });
      }
      if (error?.code === '23503') return reply({ error: 'Invalid club' }, 400);
      report('Registration persistence failed');
      return reply({ error: 'Registration could not be confirmed' }, 503);
    }
    if (inserted !== true && inserted !== false) {
      report('Unexpected registration acknowledgment');
      return reply({ error: 'Registration could not be confirmed' }, 503);
    }
    if (inserted && notify) {
      try {
        await notify(submission);
      } catch {
        report('Registration notification failed');
      }
    }
    return reply({ success: true }, 200);
  };
}
