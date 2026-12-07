'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

function GuildBadge({ guild }) {
  if (guild.icon) {
    const ext = guild.icon.startsWith('a_') ? 'gif' : 'png';
    return (
      <img
        src={`https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${ext}?size=64`}
        alt={guild.name}
        style={{ width: 28, height: 28, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
      />
    );
  }
  const initials = (guild.name || '?')
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();

  return (
    <div
      style={{
        width: 28,
        height: 28,
        borderRadius: 8,
        background: '#383a40',
        color: '#f2f3f5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 11,
        fontWeight: 700,
        flexShrink: 0
      }}
    >
      {initials}
    </div>
  );
}

function UserAvatar({ user }) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedUserId = user?.userId || user?.id || '';
  const resolvedAvatar = user?.avatar || '';

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedUserId, resolvedAvatar]);

  const fallbackUrl = useMemo(() => {
    if (!resolvedUserId) return 'https://cdn.discordapp.com/embed/avatars/0.png';
    try {
      const idx = Number((BigInt(resolvedUserId) >> BigInt(22)) % BigInt(6));
      return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
    } catch {
      return 'https://cdn.discordapp.com/embed/avatars/0.png';
    }
  }, [resolvedUserId]);

  const avatarUrl = useMemo(() => {
    if (imgFailed || !resolvedUserId || !resolvedAvatar) return fallbackUrl;
    const ext = resolvedAvatar.startsWith('a_') ? 'gif' : 'png';
    return `https://cdn.discordapp.com/avatars/${resolvedUserId}/${resolvedAvatar}.${ext}?size=64`;
  }, [imgFailed, resolvedUserId, resolvedAvatar, fallbackUrl]);

  return (
    <img
      src={avatarUrl}
      alt={user?.username || '프로필'}
      onError={() => setImgFailed(true)}
      style={{
        width: 32,
        height: 32,
        borderRadius: '50%',
        objectFit: 'cover',
        border: '1px solid #3f4147',
        background: '#2b2d31',
        display: 'block',
        flexShrink: 0
      }}
    />
  );
}

function ChannelSelector({
  channels,
  value,
  onChange,
  placeholder = '채널 선택',
  allowClear = false,
  clearLabel = '기본 로그 채널 사용 (지정 안 함)',
  compact = false,
  loadingChannels = false
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [hoveredId, setHoveredId] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selectedChannel = useMemo(
    () => channels.find(c => c.id === value) || null,
    [channels, value]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return channels;
    return channels.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        (c.category && c.category.toLowerCase().includes(q)) ||
        c.id.includes(q)
    );
  }, [channels, search]);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => {
          setOpen(prev => {
            const next = !prev;
            if (next) {
              setSearch('');
              setHoveredId(value || (allowClear ? '__CLEAR__' : channels[0]?.id || null));
            }
            return next;
          });
        }}
        style={{
          width: '100%',
          padding: compact ? '6px 9px' : '9px 12px',
          borderRadius: compact ? 6 : 8,
          background: '#1e1f22',
          color: '#f2f3f5',
          border: '1px solid #3f4147',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          cursor: 'pointer',
          fontSize: compact ? 12 : 14
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
          {loadingChannels ? (
            <span style={{ color: '#949ba4' }}>채널 불러오는 중...</span>
          ) : selectedChannel ? (
            <>
              <span style={{ color: '#949ba4', fontWeight: 700 }}>#</span>
              <span style={{ fontWeight: 600 }}>{selectedChannel.name}</span>
              {!compact && selectedChannel.category && (
                <span style={{ color: '#949ba4', fontSize: 12 }}>({selectedChannel.category})</span>
              )}
            </>
          ) : value ? (
            <span>ID: {value}</span>
          ) : (
            <span style={{ color: '#949ba4' }}>{placeholder}</span>
          )}
        </span>
        <span style={{ color: '#949ba4', fontSize: 11, flexShrink: 0 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            right: 0,
            minWidth: 230,
            background: '#2b2d31',
            border: '1px solid #404249',
            borderRadius: 10,
            boxShadow: '0 10px 28px rgba(0,0,0,0.48)',
            zIndex: 40,
            padding: 8
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="채널 이름 검색..."
            autoFocus
            style={{
              width: '100%',
              padding: '7px 9px',
              borderRadius: 6,
              background: '#1e1f22',
              color: '#f2f3f5',
              border: '1px solid #3f4147',
              boxSizing: 'border-box',
              marginBottom: 6,
              fontSize: 13
            }}
          />
          <div style={{ maxHeight: 240, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
            {allowClear && (
              <button
                type="button"
                onMouseEnter={() => setHoveredId('__CLEAR__')}
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  padding: '7px 9px',
                  borderRadius: 6,
                  border: 'none',
                  background:
                    hoveredId === '__CLEAR__'
                      ? '#4752c4'
                      : !value
                      ? '#35373c'
                      : 'transparent',
                  color: '#f2f3f5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  fontSize: 12,
                  textAlign: 'left',
                  transition: 'background 0.1s ease'
                }}
              >
                <span>{clearLabel}</span>
                {!value && <span style={{ fontSize: 11, color: '#b5bac1' }}>현재</span>}
              </button>
            )}

            {loadingChannels ? (
              <div style={{ padding: 10, color: '#949ba4', fontSize: 12, textAlign: 'center' }}>
                채널 목록 조회 중...
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: 10, color: '#949ba4', fontSize: 12, textAlign: 'center' }}>
                선택 가능한 채널이 없습니다.
              </div>
            ) : (
              filtered.map(ch => {
                const isSelected = ch.id === value;
                const isHighlighted = hoveredId === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onMouseEnter={() => setHoveredId(ch.id)}
                    onClick={() => {
                      onChange(ch.id);
                      setOpen(false);
                    }}
                    style={{
                      width: '100%',
                      padding: '7px 9px',
                      borderRadius: 6,
                      border: 'none',
                      background: isHighlighted
                        ? '#5865f2'
                        : isSelected
                        ? '#35373c'
                        : 'transparent',
                      color: '#f2f3f5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background 0.1s ease'
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                      <span style={{ color: isHighlighted ? '#fff' : '#949ba4', fontWeight: 700 }}>#</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 13 }}>
                        {ch.name}
                      </span>
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {ch.category && (
                        <span style={{ fontSize: 11, color: isHighlighted ? '#e0e3ff' : '#949ba4' }}>
                          {ch.category}
                        </span>
                      )}
                      {isSelected && <span style={{ fontSize: 11, fontWeight: 700 }}>✓</span>}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [guilds, setGuilds] = useState([]);
  const [eventLabels, setEventLabels] = useState({});
  const [selectedGuildId, setSelectedGuildId] = useState('');
  const [guildMenuOpen, setGuildMenuOpen] = useState(false);
  const [hoveredGuildId, setHoveredGuildId] = useState(null);
  const [guildSearch, setGuildSearch] = useState('');
  const [channels, setChannels] = useState([]);
  const [botInGuild, setBotInGuild] = useState(true);
  const [botClientId, setBotClientId] = useState('');
  const [loadingChannels, setLoadingChannels] = useState(false);
  const [channelNotice, setChannelNotice] = useState('');
  const [config, setConfig] = useState(null);
  const [ignoredChannelsText, setIgnoredChannelsText] = useState('');
  const [ignoredRolesText, setIgnoredRolesText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const dropdownRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/guilds');
        if (res.status === 401) {
          setUser(null);
          setLoading(false);
          return;
        }
        const data = await res.json();
        setUser(data.user);
        setGuilds(data.guilds || []);
        setEventLabels(data.eventLabels || {});
        if (data.guilds?.length > 0) {
          setSelectedGuildId(data.guilds[0].id);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const onDocClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setGuildMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!selectedGuildId) return;
    let cancelled = false;

    setStatusMsg('');
    setChannelNotice('');
    setChannels([]);
    setBotInGuild(true);
    setLoadingChannels(true);

    (async () => {
      try {
        const [cfgRes, chRes] = await Promise.all([
          fetch(`/api/logs/${selectedGuildId}`),
          fetch(`/api/guilds/${selectedGuildId}/channels`)
        ]);

        if (cancelled) return;

        if (cfgRes.ok) {
          const cfg = await cfgRes.json();
          if (cancelled) return;
          setConfig({
            ...cfg,
            channelOverrides: cfg.channelOverrides || {}
          });
          setIgnoredChannelsText((cfg.ignoredChannels || []).join(', '));
          setIgnoredRolesText((cfg.ignoredRoles || []).join(', '));
        }

        if (chRes.ok) {
          const chData = await chRes.json();
          if (cancelled) return;
          setChannels(chData.channels || []);
          setBotInGuild(chData.botInGuild !== false);
          if (chData.clientId) {
            setBotClientId(chData.clientId);
          }
          if (chData.error) {
            setChannelNotice(chData.error);
          }
        }
      } finally {
        if (!cancelled) {
          setLoadingChannels(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedGuildId]);

  const selectedGuild = useMemo(
    () => guilds.find(g => g.id === selectedGuildId) || null,
    [guilds, selectedGuildId]
  );

  const botInviteUrl = useMemo(() => {
    if (!botClientId || !selectedGuildId) return '';
    const params = new URLSearchParams({
      client_id: botClientId,
      scope: 'bot applications.commands',
      permissions: '8',
      guild_id: selectedGuildId,
      disable_guild_select: 'true'
    });
    return `https://discord.com/oauth2/authorize?${params.toString()}`;
  }, [botClientId, selectedGuildId]);

  const filteredGuilds = useMemo(() => {
    const q = guildSearch.trim().toLowerCase();
    if (!q) return guilds;
    return guilds.filter(g => g.name.toLowerCase().includes(q) || g.id.includes(q));
  }, [guilds, guildSearch]);

  const toggleEvent = (key) => {
    setConfig(prev => ({
      ...prev,
      events: { ...prev.events, [key]: !prev.events?.[key] }
    }));
  };

  const setOverrideChannel = (key, value) => {
    setConfig(prev => ({
      ...prev,
      channelOverrides: {
        ...(prev.channelOverrides || {}),
        [key]: value
      }
    }));
  };

  const handleSave = async () => {
    if (!selectedGuildId || !config) return;
    setStatusMsg('저장 중...');

    const ignoredChannels = ignoredChannelsText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const ignoredRoles = ignoredRolesText
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    const cleanedOverrides = {};
    for (const [key, chId] of Object.entries(config.channelOverrides || {})) {
      if (typeof chId === 'string' && chId.trim()) {
        cleanedOverrides[key] = chId.trim();
      }
    }

    const res = await fetch(`/api/logs/${selectedGuildId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: config.channelId?.trim() || null,
        events: config.events,
        channelOverrides: cleanedOverrides,
        ignoredChannels,
        ignoredRoles
      })
    });

    if (res.ok) {
      const saved = await res.json();
      if (saved.config) {
        setConfig({
          ...saved.config,
          channelOverrides: saved.config.channelOverrides || {}
        });
      }
      setStatusMsg('✅ Supabase에 저장되었습니다!');
      setTimeout(() => setStatusMsg(''), 2500);
    } else {
      const errData = await res.json().catch(() => ({}));
      setStatusMsg(`❌ 저장 실패 (${res.status}): ${errData.error || '알 수 없는 오류'}`);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setGuilds([]);
    setConfig(null);
  };

  if (loading) {
    return (
      <main style={{ padding: 24, color: '#f2f3f5', background: '#18191c', minHeight: '100vh', boxSizing: 'border-box', fontFamily: 'sans-serif' }}>
        불러오는 중...
      </main>
    );
  }

  if (!user) {
    return (
      <main style={{ padding: 24, color: '#f2f3f5', background: '#18191c', minHeight: '100vh', boxSizing: 'border-box', fontFamily: 'sans-serif' }}>
        <div style={{ maxWidth: 520, margin: '60px auto', background: '#232428', padding: 32, borderRadius: 12 }}>
          <h1 style={{ marginTop: 0 }}>📜 서버 로그 대시보드</h1>
          <p style={{ color: '#b5bac1' }}>디스코드 계정으로 로그인해 관리 중인 서버의 로그 이벤트를 설정하세요.</p>
          <a
            href="/api/auth/login"
            style={{
              display: 'inline-block',
              marginTop: 12,
              padding: '12px 20px',
              background: '#5865f2',
              color: '#fff',
              borderRadius: 8,
              textDecoration: 'none',
              fontWeight: 'bold'
            }}
          >
            Discord로 로그인
          </a>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: 24, color: '#f2f3f5', background: '#18191c', minHeight: '100vh', boxSizing: 'border-box', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: 1020, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <h1 style={{ margin: 0 }}>📜 서버 로그 설정</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
            <UserAvatar user={user} />
            <span style={{ fontWeight: 600 }}>{user.username}</span>
            <button onClick={handleLogout} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#3f4147', color: '#fff', cursor: 'pointer' }}>
              로그아웃
            </button>
          </div>
        </div>

        <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
          <div ref={dropdownRef} style={{ position: 'relative', minWidth: 280, flex: '1 1 280px' }}>
            <div style={{ fontSize: 13, color: '#b5bac1', marginBottom: 6 }}>서버 선택</div>
            <button
              type="button"
              onClick={() => {
                setGuildMenuOpen(prev => {
                  const next = !prev;
                  if (next) {
                    setGuildSearch('');
                    setHoveredGuildId(selectedGuildId);
                  }
                  return next;
                });
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: 8,
                background: '#1e1f22',
                color: '#f2f3f5',
                border: '1px solid #3f4147',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                cursor: 'pointer'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {selectedGuild ? (
                  <>
                    <GuildBadge guild={selectedGuild} />
                    <span style={{ fontWeight: 600 }}>{selectedGuild.name}</span>
                  </>
                ) : (
                  <span>서버를 선택하세요</span>
                )}
              </span>
              <span style={{ color: '#949ba4', fontSize: 12 }}>{guildMenuOpen ? '▲' : '▼'}</span>
            </button>

            {guildMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  right: 0,
                  background: '#2b2d31',
                  border: '1px solid #404249',
                  borderRadius: 10,
                  boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
                  zIndex: 40,
                  padding: 8
                }}
              >
                <input
                  type="text"
                  value={guildSearch}
                  onChange={(e) => setGuildSearch(e.target.value)}
                  placeholder="서버 이름 또는 ID 검색..."
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: '#1e1f22',
                    color: '#f2f3f5',
                    border: '1px solid #3f4147',
                    boxSizing: 'border-box',
                    marginBottom: 8
                  }}
                />
                <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {filteredGuilds.length === 0 ? (
                    <div style={{ padding: 12, color: '#949ba4', fontSize: 13, textAlign: 'center' }}>
                      검색 결과가 없습니다.
                    </div>
                  ) : (
                    filteredGuilds.map(g => {
                      const active = g.id === selectedGuildId;
                      const highlighted = hoveredGuildId === g.id;
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onMouseEnter={() => setHoveredGuildId(g.id)}
                          onClick={() => {
                            setSelectedGuildId(g.id);
                            setGuildMenuOpen(false);
                          }}
                          style={{
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: 6,
                            border: 'none',
                            background: highlighted ? '#5865f2' : active ? '#35373c' : 'transparent',
                            color: '#f2f3f5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.1s ease'
                          }}
                        >
                          <span style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <GuildBadge guild={g} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 }}>
                              {g.name}
                            </span>
                          </span>
                          {active && <span style={{ fontSize: 12, fontWeight: 700 }}>✓</span>}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={{ minWidth: 260, flex: '1 1 260px' }}>
            <div style={{ fontSize: 13, color: '#b5bac1', marginBottom: 6 }}>
              기본 로그 채널
            </div>
            <ChannelSelector
              channels={channels}
              value={config?.channelId || ''}
              onChange={(chId) => setConfig(prev => ({ ...prev, channelId: chId }))}
              placeholder="기본 로그 채널을 선택하세요"
              allowClear
              clearLabel="선택 해제"
              loadingChannels={loadingChannels}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 1 }}>
            <button
              type="button"
              onClick={handleSave}
              style={{ padding: '9px 18px', borderRadius: 8, border: 'none', background: '#5865f2', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
            >
              설정 저장
            </button>
            <span style={{ color: statusMsg.startsWith('❌') ? '#ed4245' : '#57f287', fontSize: 14 }}>
              {statusMsg}
            </span>
          </div>

          {!loadingChannels && !botInGuild && (
            <div
              style={{
                width: '100%',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                fontSize: 13,
                color: '#f2f3f5',
                background: '#2b2d31',
                border: '1px solid #404249',
                padding: '10px 14px',
                borderRadius: 8
              }}
            >
              <span>
                ⚠️ <strong>{selectedGuild?.name || '선택한 서버'}</strong>에 로그 봇이 아직 없습니다. 채널 목록을 불러오려면 봇을 서버에 초대해 주세요.
              </span>
              {botInviteUrl ? (
                <a
                  href={botInviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    padding: '7px 14px',
                    borderRadius: 6,
                    background: '#57f287',
                    color: '#18191c',
                    fontWeight: 700,
                    fontSize: 13,
                    textDecoration: 'none',
                    whiteSpace: 'nowrap'
                  }}
                >
                  + 봇을 서버에 초대하기
                </a>
              ) : (
                <span style={{ fontSize: 12, color: '#fee75c' }}>
                  {channelNotice || 'DISCORD_CLIENT_ID 환경변수를 확인해 주세요.'}
                </span>
              )}
            </div>
          )}

          {botInGuild && channelNotice && (
            <div style={{ width: '100%', fontSize: 12, color: '#fee75c', background: '#2b2d31', padding: '8px 12px', borderRadius: 6 }}>
              ⚠️ {channelNotice}
            </div>
          )}
        </div>

        {config && (
          <>
            <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16 }}>
              <div style={{ marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>이벤트 ON/OFF 및 별도 로그 채널 지정</h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#b5bac1' }}>
                  체크박스로 로그를 켜고 끌 수 있으며, 별도 채널을 고르면 해당 이벤트만 그 채널로 보냅니다.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: 10 }}>
                {Object.entries(eventLabels).map(([key, label]) => {
                  const enabled = Boolean(config.events?.[key]);
                  const overrideVal = config.channelOverrides?.[key] || '';
                  return (
                    <div
                      key={key}
                      style={{
                        background: '#2b2d31',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: enabled ? '1px solid #3f4147' : '1px solid #2b2d31',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, cursor: 'pointer', fontSize: 14 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="checkbox"
                            checked={enabled}
                            onChange={() => toggleEvent(key)}
                          />
                          <span style={{ fontWeight: enabled ? 600 : 400, color: enabled ? '#f2f3f5' : '#949ba4' }}>
                            {label}
                          </span>
                        </span>
                        <span style={{ fontSize: 11, color: enabled ? '#57f287' : '#949ba4' }}>
                          {enabled ? 'ON' : 'OFF'}
                        </span>
                      </label>

                      <ChannelSelector
                        channels={channels}
                        value={overrideVal}
                        onChange={(chId) => setOverrideChannel(key, chId)}
                        placeholder="기본 로그 채널 사용"
                        allowClear
                        clearLabel="기본 로그 채널 사용"
                        compact
                        loadingChannels={loadingChannels}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ background: '#232428', padding: 18, borderRadius: 10 }}>
              <h3 style={{ marginTop: 0 }}>무시 채널 / 무시 역할 (쉼표로 ID 구분)</h3>
              <div style={{ marginBottom: 10 }}>
                <label style={{ display: 'block', marginBottom: 4 }}>무시 채널 ID</label>
                <input
                  value={ignoredChannelsText}
                  onChange={(e) => setIgnoredChannelsText(e.target.value)}
                  placeholder="예: 123456789012345678, 987654321098765432"
                  style={{ width: '100%', padding: 8, borderRadius: 6, background: '#1e1f22', color: '#fff', border: '1px solid #3f4147', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4 }}>무시 역할 ID</label>
                <input
                  value={ignoredRolesText}
                  onChange={(e) => setIgnoredRolesText(e.target.value)}
                  placeholder="예: 111222333444555666"
                  style={{ width: '100%', padding: 8, borderRadius: 6, background: '#1e1f22', color: '#fff', border: '1px solid #3f4147', boxSizing: 'border-box' }}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}