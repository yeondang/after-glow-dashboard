import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/session';
import { getSupabaseAdmin, normalizeConfigRow, DEFAULT_EVENTS } from '@/lib/supabase';

const ADMINISTRATOR = BigInt(0x8);
const MANAGE_GUILD = BigInt(0x20);

async function canManageGuild(session, guildId) {
  if (Array.isArray(session.manageableGuildIds) && session.manageableGuildIds.includes(guildId)) {
    return true;
  }

  const res = await fetch('https://discord.com/api/users/@me/guilds', {
    headers: { Authorization: `Bearer ${session.accessToken}` }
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
  try {
    const session = await getSessionUser();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { guildId } = await context.params;
    const allowed = await canManageGuild(session, guildId);
    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('guild_log_configs')
      .select('*')
      .eq('guild_id', guildId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: `Select error: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json(normalizeConfigRow(guildId, data ?? {}));
  } catch (err) {
    return NextResponse.json({ error: `GET exception: ${err?.message || String(err)}` }, { status: 500 });
  }
}

export async function POST(request, context) {
  try {
    const session = await getSessionUser();
    if (!session?.accessToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { guildId } = await context.params;
    const allowed = await canManageGuild(session, guildId);
    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const supabase = getSupabaseAdmin();

    const { data: existing, error: selectErr } = await supabase
      .from('guild_log_configs')
      .select('*')
      .eq('guild_id', guildId)
      .maybeSingle();

    if (selectErr) {
      return NextResponse.json({ error: `Select error: ${selectErr.message}` }, { status: 500 });
    }

    const current = normalizeConfigRow(guildId, existing ?? {});

    const mergedEvents = { ...current.events };
    if (body.events && typeof body.events === 'object') {
      for (const key of Object.keys(DEFAULT_EVENTS)) {
        if (typeof body.events[key] === 'boolean') {
          mergedEvents[key] = body.events[key];
        }
      }
    }

    const rawOverridesInput =
      body.channelOverrides !== undefined ? body.channelOverrides : current.channelOverrides;
    const cleanOverrides = {};
    if (rawOverridesInput && typeof rawOverridesInput === 'object') {
      for (const [k, v] of Object.entries(rawOverridesInput)) {
        if (typeof v === 'string' && v.trim()) {
          cleanOverrides[k] = v.trim();
        }
      }
    }

    const next = {
      guild_id: guildId,
      channel_id: body.channelId !== undefined ? (body.channelId?.trim() || null) : current.channelId,
      webhook_id: body.webhookId !== undefined ? (body.webhookId || null) : current.webhookId,
      webhook_token: body.webhookToken !== undefined ? (body.webhookToken || null) : current.webhookToken,
      events: {
        ...mergedEvents,
        _channelOverrides: cleanOverrides
      },
      ignored_channels: Array.isArray(body.ignoredChannels) ? body.ignoredChannels : current.ignoredChannels,
      ignored_roles: Array.isArray(body.ignoredRoles) ? body.ignoredRoles : current.ignoredRoles,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('guild_log_configs')
      .upsert(next, { onConflict: 'guild_id' });

    if (error) {
      return NextResponse.json({ error: `Upsert error: ${error.message}` }, { status: 500 });
    }

    return NextResponse.json({ ok: true, config: normalizeConfigRow(guildId, next) });
  } catch (err) {
    return NextResponse.json({ error: `POST exception: ${err?.message || String(err)}` }, { status: 500 });
  }
}
