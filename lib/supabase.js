import { createClient } from '@supabase/supabase-js';

export const DEFAULT_EVENTS = {
  messageDelete: true,
  messageEdit: true,
  messageBulkDelete: true,
  memberJoin: true,
  memberLeave: true,
  memberBan: true,
  memberUnban: true,
  memberRoleUpdate: true,
  memberNicknameUpdate: true,
  memberTimeout: true,
  voiceJoin: false,
  voiceLeave: false,
  voiceMove: false,
  channelCreate: true,
  channelDelete: true,
  channelUpdate: true,
  roleCreate: true,
  roleDelete: true,
  roleUpdate: true,
  inviteCreate: true,
  inviteDelete: true,
  threadCreate: false,
  threadDelete: false,
  emojiUpdate: false,
  stickerUpdate: false
};

export const EVENT_LABELS = {
  messageDelete: '메시지 삭제',
  messageEdit: '메시지 수정',
  messageBulkDelete: '메시지 대량 삭제',
  memberJoin: '멤버 입장',
  memberLeave: '멤버 퇴장',
  memberBan: '멤버 차단',
  memberUnban: '멤버 차단 해제',
  memberRoleUpdate: '멤버 역할 변경',
  memberNicknameUpdate: '멤버 닉네임 변경',
  memberTimeout: '멤버 타임아웃',
  voiceJoin: '음성 채널 입장',
  voiceLeave: '음성 채널 퇴장',
  voiceMove: '음성 채널 이동',
  channelCreate: '채널 생성',
  channelDelete: '채널 삭제',
  channelUpdate: '채널 수정',
  roleCreate: '역할 생성',
  roleDelete: '역할 삭제',
  roleUpdate: '역할 수정',
  inviteCreate: '초대 링크 생성',
  inviteDelete: '초대 링크 삭제',
  threadCreate: '스레드 생성',
  threadDelete: '스레드 삭제',
  emojiUpdate: '이모지 변경',
  stickerUpdate: '스티커 변경'
};

let cachedClient = null;

export function getSupabaseAdmin() {
  if (cachedClient) return cachedClient;

  const url = (process.env.SUPABASE_URL || "").trim().replace(/^["']|["']$/g, "");
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim().replace(/^["']|["']$/g, "");

  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is missing');
  }

  cachedClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  return cachedClient;
}

export function normalizeConfigRow(guildId, row = {}) {
  const rawEvents = row.events && typeof row.events === 'object' ? row.events : {};
  const rawOverrides =
    rawEvents._channelOverrides && typeof rawEvents._channelOverrides === 'object'
      ? rawEvents._channelOverrides
      : {};

  const events = { ...DEFAULT_EVENTS };
  for (const key of Object.keys(DEFAULT_EVENTS)) {
    if (typeof rawEvents[key] === 'boolean') {
      events[key] = rawEvents[key];
    }
  }

  const channelOverrides = {};
  for (const [eventKey, chId] of Object.entries(rawOverrides)) {
    if (typeof chId === 'string' && chId.trim()) {
      channelOverrides[eventKey] = chId.trim();
    }
  }

  return {
    guildId,
    channelId: row.channel_id ?? null,
    webhookId: row.webhook_id ?? null,
    webhookToken: row.webhook_token ?? null,
    events,
    channelOverrides,
    ignoredChannels: Array.isArray(row.ignored_channels) ? row.ignored_channels : [],
    ignoredRoles: Array.isArray(row.ignored_roles) ? row.ignored_roles : [],
    updatedAt: row.updated_at ?? null
  };
}
