import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * Initiates official LinkedIn OAuth 2.0 (OpenID Connect) directly — works on the
 * free Firebase Spark plan without requiring Identity Platform / Blaze.
 */
export async function GET(req: NextRequest) {
  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  const origin = req.nextUrl.origin;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      `${origin}/settings?linkedin_error=${encodeURIComponent(
        'LinkedIn app credentials are not configured yet. Connect your LinkedIn URL or upload your official data export below.'
      )}`
    );
  }

  const state = crypto.randomBytes(24).toString('hex');
  const redirectUri = `${origin}/api/auth/linkedin/callback`;
  const authUrl = new URL('https://www.linkedin.com/oauth/v2/authorization');
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('scope', 'openid profile email');

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set('hireable_li_state', state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return res;
}
