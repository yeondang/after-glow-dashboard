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
  return Boolean(target.owner || (perms & ADMINISTRATOR) === ADMINISTRATOR || (perms & MANAGE_GUILD) === MANAGE_GUILD);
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
  if (!botToken) {
    return NextResponse.json(
      { channels: [], botInGuild: false, error: 'DISCORD_BOT_TOKEN 환경변수가 설정되지 않았습니다.' },
      { status: 200 }
    );
  }

  const chRes = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${botToken}` },
    cache: 'no-store'
  });

  if (!chRes.ok) {
    return NextResponse.json(
      { channels: [], botInGuild: false, error: '봇이 이 서버에 초대되지 않았거나 채널 조회 권한이 없습니다.' },
      { status: 200 }
    );
  }

  const rawChannels = await chRes.json();
  const categories = new Map(
    rawChannels
      .filter(c => c.type === 4)
      .map(c => [c.id, c.name])
  );

  // 텍스트 채널(0), 공지 채널(5)만 필터링 후 카테고리/위치 순 정렬
  const textChannels = rawChannels
    .filter(c => c.type === 0 || c.type === 5)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(c => ({
      id: c.id,
      name: c.name,
      category: c.parent_id ? categories.get(c.parent_id) || null : null
    }));

  return NextResponse.json({ channels: textChannels, botInGuild: true });
}
