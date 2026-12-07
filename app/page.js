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

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [guilds, setGuilds] = useState([]);
  const [eventLabels, setEventLabels] = useState({});
  const [selectedGuildId, setSelectedGuildId] = useState('');
  const [guildMenuOpen, setGuildMenuOpen] = useState(false);
  const [hoveredGuildId, setHoveredGuildId] = useState(null);
  const [guildSearch, setGuildSearch] = useState('');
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

    (async () => {
      const cfgRes = await fetch(`/api/logs/${selectedGuildId}`);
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
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedGuildId]);

  const selectedGuild = useMemo(
    () => guilds.find(g => g.id === selectedGuildId) || null,
    [guilds, selectedGuildId]
  );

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

    const res = await fetch(`/api/logs/${selectedGuildId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: config.channelId || null,
        events: config.events,
        channelOverrides: config.channelOverrides || {},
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

        <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <div ref={dropdownRef} style={{ position: 'relative', minWidth: 280, flex: '1 1 320px' }}>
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
        </div>

        {config && (
          <>
            <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16 }}>
              <div style={{ marginBottom: 12 }}>
                <h3 style={{ margin: 0 }}>이벤트 ON/OFF</h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: '#b5bac1' }}>
                  체크박스로 기록할 로그 이벤트를 켜고 끌 수 있습니다.
                </p>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                {Object.entries(eventLabels).map(([key, label]) => {
                  const enabled = Boolean(config.events?.[key]);
                  return (
                    <label
                      key={key}
                      style={{
                        background: '#2b2d31',
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: enabled ? '1px solid #3f4147' : '1px solid #2b2d31',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        cursor: 'pointer',
                        fontSize: 14
                      }}
                    >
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