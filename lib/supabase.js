import { createClient } from '@supabase/supabase-js';

export const DEFAULT_EVENTS = {
  messageDelete: true,
  messageUpdate: true,
  imageDelete: true,
  bulkMessageDelete: true,
  memberJoin: true,
  memberLeave: true,
  memberRoleAdd: true,
  memberRoleRemove: true,
  memberTimeout: true,
  nicknameChange: true,
  memberBan: true,
  memberUnban: true,
  roleCreate: true,
  roleDelete: true,
  roleUpdate: true,
  channelCreate: true,
  channelDelete: true,
  channelUpdate: true,
  emojiCreate: true,
  emojiDelete: true,
  emojiUpdate: true,
  voiceJoin: true,
  voiceLeave: true,
  voiceMove: true
};

export const EVENT_LABELS = {
  messageDelete: 'Message Delete (메시지 삭제)',
  messageUpdate: 'Message Edit (메시지 수정)',
  imageDelete: 'Image Delete (이미지 삭제)',
  bulkMessageDelete: 'Bulk Message Delete (메시지 대량 삭제)',
  memberJoin: 'Member Join (멤버 입장)',
  memberLeave: 'Member Leave (멤버 퇴장)',
  memberRoleAdd: 'Member Role Add (역할 지급)',
  memberRoleRemove: 'Member Role Remove (역할 회수)',
  memberTimeout: 'Member Timeout (타임아웃)',
  nicknameChange: 'Nickname Change (닉네임 변경)',
  memberBan: 'Member Ban (멤버 차단)',
  memberUnban: 'Member Unban (차단 해제)',
  roleCreate: 'Role Create (역할 생성)',
  roleDelete: 'Role Delete (역할 삭제)',
  roleUpdate: 'Role Update (역할 수정)',
  channelCreate: 'Channel Create (채널 생성)',
  channelDelete: 'Channel Delete (채널 삭제)',
  channelUpdate: 'Channel Update (채널 수정)',
  emojiCreate: 'Emoji Create (이모지 생성)',
  emojiDelete: 'Emoji Delete (이모지 삭제)',
  emojiUpdate: 'Emoji Update (이모지 이름 변경)',
  voiceJoin: 'Voice Channel Join (음성 채널 입장)',
  voiceLeave: 'Voice Channel Leave (음성 채널 퇴장)',
  voiceMove: 'Voice Channel Move (음성 채널 이동)'
};

export function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY 환경변수가 없습니다.');
  }
  return createClient(url, key, {
    auth: { persistSession: false }
  });
}

export function normalizeConfigRow(guildId, row = {}) {
  return {
    guildId,
    channelId: row.channel_id ?? null,
    webhookId: row.webhook_id ?? null,
    webhookToken: row.webhook_token ?? null,
    events: { ...DEFAULT_EVENTS, ...(row.events ?? {}) },
    ignoredChannels: Array.isArray(row.ignored_channels) ? row.ignored_channels : [],
    ignoredRoles: Array.isArray(row.ignored_roles) ? row.ignored_roles : []
  };
}
