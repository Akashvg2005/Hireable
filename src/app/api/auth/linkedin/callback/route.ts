import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

/**
 * Handles official LinkedIn OAuth 2.0 callback strictly on the server.
 * Exchanges code for token server-side (never exposes access tokens to the browser)
 * and redirects back to /settings with non-secret profile metadata only.
 */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const code = req.nextUrl.searchParams.get('code');
  const state = req.nextUrl.searchParams.get('state');
  const error = req.nextUrl.searchParams.get('error');
  const savedState = req.cookies.get('hireable_li_state')?.value;

  const fail = (message: string) => {
    const res = NextResponse.redirect(
      `${origin}/settings?linkedin_error=${encodeURIComponent(message)}`
    );
    res.cookies.delete('hireable_li_state');
    return res;
  };

  if (error) return fail('LinkedIn authorization was cancelled.');
  if (!code || !state || !savedState || state !== savedState) {
    return fail('Invalid LinkedIn verification state. Please try again.');
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return fail('LinkedIn app credentials are missing on the server.');
  }

  try {
    const redirectUri = `${origin}/api/auth/linkedin/callback`;
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenRes.ok) {
      return fail('LinkedIn rejected the authorization code. Please retry.');
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return fail('LinkedIn did not return an access token.');
    }

    const userRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!userRes.ok) {
      return fail('Could not read your LinkedIn profile info.');
    }

    const profile = (await userRes.json()) as {
      name?: string;
      email?: string;
      sub?: string;
    };

    const dest = new URL(`${origin}/settings`);
    dest.searchParams.set('linkedin', 'connected');
    if (profile.name) dest.searchParams.set('name', profile.name.slice(0, 120));
    if (profile.email) dest.searchParams.set('email', profile.email.slice(0, 160));
    if (profile.sub) dest.searchParams.set('sub', profile.sub.slice(0, 80));

    const res = NextResponse.redirect(dest.toString());
    res.cookies.delete('hireable_li_state');
    return res;
  } catch {
    return fail('Network error while connecting LinkedIn.');
  }
}
