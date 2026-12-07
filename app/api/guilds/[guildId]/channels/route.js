import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';

const ADMINISTRATOR = BigInt(0x8);
const MANAGE_GUILD = BigInt(0x20);

async function canManageGuild(accessToken, guildId) {
  const res = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (!res.ok) return false;
  const guilds = await res.json();
  const target = guilds.find(g => g.id === guildId);
  if (!target) return false;
  const perms = BigInt(target.permissions || '0');
  return Boolean(
    target.owner ||
    (perms & ADMINISTRATOR) === ADMINISTRATOR ||
    (perms & MANAGE_GUILD) === MANAGE_GUILD
  );
}

export async function GET(_request, context) {
  const session = await getSessionUser();
  if (!session?.accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { guildId } = await context.params;
  const allowed = await canManageGuild(session.accessToken, guildId);
  if (!allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const botToken = process.env.DISCORD_BOT_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID || process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID || '';

  if (!botToken) {
    return NextResponse.json(
      {
        channels: [],
        botInGuild: false,
        clientId,
        error: 'DISCORD_BOT_TOKEN 환경변수가 설정되지 않았습니다.'
      },
      { status: 200 }
    );
  }

  const chRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${botToken}` },
    cache: 'no-store'
  });

  if (!chRes.ok) {
    return NextResponse.json(
      {
        channels: [],
        botInGuild: false,
        clientId,
        error: '이 서버에 봇이 아직 참여하지 않았거나 채널 조회 권한이 없습니다.'
      },
      { status: 200 }
    );
  }

  const rawChannels = await chRes.json();
  const categories = new Map(
    rawChannels
      .filter(c => c.type === 4)
      .map(c => [c.id, c.name])
  );

  const textChannels = rawChannels
    .filter(c => c.type === 0 || c.type === 5)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(c => ({
      id: c.id,
      name: c.name,
      category: c.parent_id ? categories.get(c.parent_id) || null : null
    }));

  return NextResponse.json({ channels: textChannels, botInGuild: true, clientId });
}
