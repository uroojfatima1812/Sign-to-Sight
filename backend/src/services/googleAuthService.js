// Verifies a Google ID token ("Continue with Google") and checks audience, issuer and e-mail verification.
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { tr } from '../utils/i18n.js';

export async function verifyGoogleCredential(credential, ctx) {
  if (!env.googleClientId) throw new ApiError(503, tr(ctx, 'GOOGLE_NOT_CONFIGURED'));
  let info;
  try {
    const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, { signal: AbortSignal.timeout(8000) });
    info = await r.json();
    if (!r.ok) throw new Error('rejected');
  } catch {
    throw new ApiError(401, tr(ctx, 'GOOGLE_INVALID'));
  }
  const issuerOk = ['accounts.google.com', 'https://accounts.google.com'].includes(info.iss);
  if (info.aud !== env.googleClientId || !issuerOk || !info.sub || !info.email) throw new ApiError(401, tr(ctx, 'GOOGLE_INVALID'));
  if (String(info.email_verified) !== 'true') throw new ApiError(401, tr(ctx, 'GOOGLE_UNVERIFIED'));
  return info;
}
