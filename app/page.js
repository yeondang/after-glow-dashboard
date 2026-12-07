'use client';

import { useEffect, useState } from 'react';

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [guilds, setGuilds] = useState([]);
  const [eventLabels, setEventLabels] = useState({});
  const [selectedGuildId, setSelectedGuildId] = useState('');
  const [config, setConfig] = useState(null);
  const [ignoredChannelsText, setIgnoredChannelsText] = useState('');
  const [ignoredRolesText, setIgnoredRolesText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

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
    if (!selectedGuildId) return;
    (async () => {
      setStatusMsg('');
      const res = await fetch(`/api/logs/${selectedGuildId}`);
      if (!res.ok) return;
      const cfg = await res.json();
      setConfig(cfg);
      setIgnoredChannelsText((cfg.ignoredChannels || []).join(', '));
      setIgnoredRolesText((cfg.ignoredRoles || []).join(', '));
    })();
  }, [selectedGuildId]);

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
        ignoredChannels,
        ignoredRoles
      })
    });

    if (res.ok) {
      setStatusMsg('✅ Supabase에 저장되었습니다!');
      setTimeout(() => setStatusMsg(''), 2500);
    } else {
      setStatusMsg('❌ 저장 실패');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setGuilds([]);
    setConfig(null);
  };

  if (loading) {
    return <main style={{ padding: 32, color: '#fff', background: '#18191c', minHeight: '100vh' }}>불러오는 중...</main>;
  }

  if (!user) {
    return (
      <main style={{ padding: 48, color: '#f2f3f5', background: '#18191c', minHeight: '100vh', fontFamily: 'sans-serif' }}>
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
    <main style={{ padding: 24, color: '#f2f3f5', background: '#18191c', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h1 style={{ margin: 0 }}>📜 서버 로그 설정</h1>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span>{user.username}</span>
            <button onClick={handleLogout} style={{ padding: '6px 12px', borderRadius: 6, border: 'none', background: '#3f4147', color: '#fff', cursor: 'pointer' }}>
              로그아웃
            </button>
          </div>
        </div>

        <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <label>
            서버 선택:{' '}
            <select
              value={selectedGuildId}
              onChange={(e) => setSelectedGuildId(e.target.value)}
              style={{ padding: 8, borderRadius: 6, background: '#1e1f22', color: '#fff', border: '1px solid #3f4147' }}
            >
              {guilds.map(g => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </label>

          <label>
            로그 채널 ID:{' '}
            <input
              value={config?.channelId || ''}
              onChange={(e) => setConfig(prev => ({ ...prev, channelId: e.target.value }))}
              placeholder="예: 123456789012345678"
              style={{ padding: 8, borderRadius: 6, background: '#1e1f22', color: '#fff', border: '1px solid #3f4147' }}
            />
          </label>

          <button
            onClick={handleSave}
            style={{ padding: '8px 16px', borderRadius: 6, border: 'none', background: '#5865f2', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}
          >
            설정 저장
          </button>
          <span style={{ color: '#57f287', fontSize: 14 }}>{statusMsg}</span>
        </div>

        {config && (
          <>
            <div style={{ background: '#232428', padding: 18, borderRadius: 10, marginBottom: 16 }}>
              <h3 style={{ marginTop: 0 }}>이벤트 항목</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 10 }}>
                {Object.entries(eventLabels).map(([key, label]) => (
                  <label
                    key={key}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#2b2d31', padding: '8px 10px', borderRadius: 6, fontSize: 14, cursor: 'pointer' }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(config.events?.[key])}
                      onChange={() => toggleEvent(key)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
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
