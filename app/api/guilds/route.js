import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { DEFAULT_EVENTS, EVENT_LABELS } from '@/lib/supabase';

const ADMINISTRATOR = BigInt(0x8);
const MANAGE_GUILD = BigInt(0x20);

export async function GET() {
  const session = await getSessionUser();
  if (!session?.accessToken) {
    return NextResponse.json({
    clientId: process.env.DISCORD_CLIENT_ID || process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID || '', error: 'Unauthorized' }, { status: 401 });
  }

  const guildsRes = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${session.accessToken}` }
  });

  if (!guildsRes.ok) {
    return NextResponse.json({ error: 'Failed to load guilds' }, { status: 500 });
  }

  const allGuilds = await guildsRes.json();
  const manageable = allGuilds
    .filter(g => {
      const perms = BigInt(g.permissions || '0');
      return g.owner || (perms & ADMINISTRATOR) === ADMINISTRATOR || (perms & MANAGE_GUILD) === MANAGE_GUILD;
    })
    .map(g => ({
      id: g.id,
      name: g.name,
      icon: g.icon
    }));

  return NextResponse.json({
    user: {
      id: session.userId,
      username: session.username,
      avatar: session.avatar
    },
    guilds: manageable,
    defaultEvents: DEFAULT_EVENTS,
    eventLabels: EVENT_LABELS
  });
}
