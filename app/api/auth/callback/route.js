import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, signSession } from '@/lib/session';

const ADMINISTRATOR = BigInt(0x8);
const MANAGE_GUILD = BigInt(0x20);

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  const cookieStore = await cookies();
  const savedState = cookieStore.get('ag_oauth_state')?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(`${origin}/?error=invalid_state`);
  }

  const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: process.env.DISCORD_REDIRECT_URI
    })
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${origin}/?error=token_exchange_failed`);
  }

  const tokenData = await tokenRes.json();
  const [meRes, guildsRes] = await Promise.all([
    fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    }),
    fetch('https://discord.com/api/users/@me/guilds', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    })
  ]);

  if (!meRes.ok) {
    return NextResponse.redirect(`${origin}/?error=user_fetch_failed`);
  }

  const me = await meRes.json();
  let manageableGuildIds = [];
  if (guildsRes.ok) {
    const guilds = await guildsRes.json();
    manageableGuildIds = guilds
      .filter(g => {
        const perms = BigInt(g.permissions || '0');
        return Boolean(
          g.owner ||
          (perms & ADMINISTRATOR) === ADMINISTRATOR ||
          (perms & MANAGE_GUILD) === MANAGE_GUILD
        );
      })
      .map(g => g.id);
  }

  const sessionToken = signSession({
    userId: me.id,
    username: me.global_name || me.username,
    avatar: me.avatar,
    accessToken: tokenData.access_token,
    manageableGuildIds,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 3
  });

  const res = NextResponse.redirect(`${origin}/`);
  res.cookies.delete('ag_oauth_state');
  res.cookies.set(COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 3
  });
  return res;
}
