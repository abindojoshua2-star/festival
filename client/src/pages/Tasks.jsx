import { useCallback, useEffect, useRef, useState } from 'react';
import { api, fmtTZS } from '../api.js';
import { Icon, Btn, Card, Alert, Pill, Modal, Loading, ProgressBar } from '../ui.jsx';

export default function Tasks({ me, refresh, go, t, lang }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busyId, setBusyId] = useState('');
  const [active, setActive] = useState(null);
  const activeRef = useRef(null);

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true);
    try {
      const d = await api('/tasks');
      setData(d);
      setErr('');
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const signSignal = async () => {
    setErr('');
    setMsg('');
    setBusyId('signal');
    try {
      await api('/signal', { method: 'POST', body: {} });
      setMsg(t('Daily signal signed. Tasks are now unlocked.', 'Signal ya tarehe imesainiwa. Kazi zimefunguka.'));
      await load(true);
      await refresh();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusyId('');
    }
  };

  const start = async (item) => {
    setErr('');
    setMsg('');
    setBusyId(item.clipId);
    try {
      const d = await api('/tasks/start', { method: 'POST', body: { clipId: item.clipId } });
      const session = {
        item,
        token: d.token,
        seconds: d.seconds,
        reward: d.reward,
        startedAt: Date.now(),
        left: d.seconds,
        status: 'playing',
        error: '',
        result: null,
      };
      activeRef.current = session;
      setActive(session);
    } catch (e) {
      setErr(e.message);
      if (e.code === 'SIGNAL_REQUIRED' || e.code === 'WEEKEND') await load(true);
    } finally {
      setBusyId('');
    }
  };

  // countdown
  useEffect(() => {
    if (!active || active.status !== 'playing') return undefined;
    const id = setInterval(() => {
      const cur = activeRef.current;
      if (!cur || cur.status !== 'playing') return;
      const elapsed = (Date.now() - cur.startedAt) / 1000;
      const left = Math.max(0, Math.ceil(cur.seconds - elapsed));
      if (left !== cur.left) {
        const next = { ...cur, left };
        activeRef.current = next;
        setActive(next);
      }
    }, 150);
    return () => clearInterval(id);
  }, [active]);

  const complete = useCallback(async () => {
    const cur = activeRef.current;
    if (!cur || cur.status !== 'playing') return;
    const claiming = { ...cur, status: 'claiming', error: '' };
    activeRef.current = claiming;
    setActive(claiming);
    // small buffer so the server sees at least the full clip duration
    await new Promise((r) => setTimeout(r, 250));
    try {
      const d = await api('/tasks/complete', { method: 'POST', body: { clipId: cur.item.clipId, token: cur.token } });
      const done = { ...claiming, status: 'done', result: d };
      activeRef.current = done;
      setActive(done);
      await load(true);
      await refresh();
    } catch (e) {
      const failed = { ...claiming, status: 'error', error: e.message };
      activeRef.current = failed;
      setActive(failed);
    }
  }, [load, refresh]);

  useEffect(() => {
    if (active && active.status === 'playing' && active.left <= 0) complete();
  }, [active, complete]);

  const closePlayer = () => {
    activeRef.current = null;
    setActive(null);
  };

  if (loading) return <Loading label={t('Loading tasks...', 'Inapakia kazi...')} />;
  if (err && !data) {
    return (
      <div className="page">
        <Alert kind="error">{err}</Alert>
        <Btn onClick={() => load()}>{t('Retry', 'Jaribu tena')}</Btn>
      </div>
    );
  }
  if (!data) return null;

  const tk = data.tasks;
  const items = tk.items || [];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>{t('Tasks & listening', 'Kazi na kusikiliza')}</h1>
          <p className="muted">
            {t('Level', 'Levo')} <b>VIP {tk.level}</b> · {tk.clipsToday} {t('clips per day', 'vipande kwa siku')} · {fmtTZS(tk.perClip)} / {t('clip', 'kipande')} · {tk.completedCount}/{tk.clipsToday} {t('done today', 'zimekamilika leo')}
          </p>
        </div>
        <div className="row">
          <span className="vip-badge">
            <Icon name="vip" size={16} /> VIP {tk.level}
          </span>
          <Btn variant="ghost" size="sm" onClick={() => load()}>
            {t('Refresh', 'Onyesha upya')}
          </Btn>
        </div>
      </div>

      <Card>
        <div className="row between wrap">
          <div>
            <h3 className="m0">{t('Today', 'Leo')}: {data.dayName}, {data.date}</h3>
            <p className="muted small m0">
              {t('Each clip is exactly 10 seconds. Reward is credited to your profit fund when the clip finishes.', 'Kila kipande ni sekunde 10. Malipo yanaingia kwenye mfuko wa faida baada ya kipande kumalizika.')}
            </p>
          </div>
          <div className="row">
            <span className="amount-plus">{fmtTZS(tk.earned)}</span>
            <span className="muted small">{t('earned today', 'imepatikana leo')}</span>
          </div>
        </div>
        <ProgressBar value={tk.completedCount} max={tk.clipsToday} label={t('Daily task progress', 'Maendeleo ya kazi za leo')} />
      </Card>

      {msg ? <Alert kind="success">{msg}</Alert> : null}
      {err ? <Alert kind="error">{err}</Alert> : null}

      {data.weekend ? (
        <Alert kind="error">
          {t(
            `Today is ${data.dayName} (weekend). No tasks and no withdrawals on Saturday and Sunday. Come back Monday.`,
            `Leo ni ${data.dayName} (wikendi). Jumamosi na Jumapili hakuna kazi wala uondoaji. Rudi Jumatatu.`
          )}
        </Alert>
      ) : !data.signal || !data.signal.signed ? (
        <Alert kind="warning">
          <div className="row between wrap">
            <span>
              {t(
                'You must sign the daily signal before starting any task. The signal stores today\'s date stamp on your account.',
                'Lazima usaini signal ya tarehe ya leo kabla ya kuanza kazi yoyote. Signal inahifadhi tarehe kwenye akaunti yako.'
              )}
            </span>
            <Btn variant="gold" size="sm" onClick={signSignal} loading={busyId === 'signal'}>
              <Icon name="check" size={16} /> {t('Sign signal', 'Saini signal')}
            </Btn>
          </div>
        </Alert>
      ) : null}

      <div className="grid three">
        {items.map((it) => {
          const locked = data.weekend || !data.signal || !data.signal.signed;
          return (
            <div className={`task-card ${it.done ? 'done' : ''}`} key={it.key}>
              <div className="task-media" style={it.poster ? { backgroundImage: `url(${it.poster})` } : undefined}>
                <span className="kind">{it.kind === 'video' ? t('VIDEO', 'VIDEO') : t('AUDIO', 'SAUTI')}</span>
                <span className="sec">10s</span>
                {it.done ? (
                  <span className="done-mark">
                    <Icon name="check" size={26} />
                  </span>
                ) : (
                  <span className="play-circle">
                    <Icon name="play" size={26} />
                  </span>
                )}
              </div>
              <div className="task-body">
                <span className="task-index">
                  {t('Task', 'Kazi')} {it.index} · VIP {it.vipLevel}
                </span>
                <h4>{it.artist}</h4>
                <p className="muted small m0">
                  {it.title} · {it.city}
                </p>
                <div className="row between mt-sm">
                  <span className="amount-plus">{fmtTZS(it.reward)}</span>
                  {it.done ? (
                    <Pill status="completed">{t('Completed', 'Imekamilika')}</Pill>
                  ) : (
                    <Btn
                      variant={locked ? 'ghost' : 'gold'}
                      size="sm"
                      onClick={() => start(it)}
                      loading={busyId === it.clipId}
                      disabled={locked}
                    >
                      <Icon name="play" size={14} /> {t('Start 10s', 'Anza sekunde 10')}
                    </Btn>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {tk.completedCount >= tk.clipsToday ? (
        <Alert kind="success">
          {t(
            'All clips for today are complete. Upgrade VIP to unlock more clips every day.',
            'Vipande vyote vya leo vimekamilika. Pandisha VIP upate vipande zaidi kila siku.'
          )}{' '}
          <a className="gold" href="#/vip">
            {t('Go to VIP', 'Nenda VIP')}
          </a>
        </Alert>
      ) : null}

      {active ? (
        <Modal
          title={`${active.item.artist} - ${active.item.title}`}
          onClose={closePlayer}
          wide
        >
          <div className="player">
            {active.item.kind === 'video' ? (
              <video
                key={active.token}
                src={active.item.src}
                poster={active.item.poster}
                autoPlay
                controls
                playsInline
                preload="auto"
              />
            ) : (
              <div className="audio-stage" style={active.item.poster ? { backgroundImage: `url(${active.item.poster})` } : undefined}>
                <audio key={active.token} src={active.item.src} autoPlay controls preload="auto" />
              </div>
            )}
            <div className="player-meta">
              <div className="row between wrap">
                <div>
                  <span className="muted small">
                    {active.item.kind === 'video' ? t('10 second video', 'Video ya sekunde 10') : t('10 second music', 'Muziki wa sekunde 10')} · VIP {active.item.vipLevel}
                  </span>
                  <div className="big-count">{active.status === 'done' ? t('Completed!', 'Imekamilika!') : `${active.left}s`}</div>
                </div>
                <div className="center">
                  <span className="muted small">{t('Reward', 'Malipo')}</span>
                  <div className="amount-plus big">{fmtTZS(active.reward)}</div>
                </div>
              </div>

              {active.status === 'playing' ? (
                <>
                  <div className="progress">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(100, Math.round(((active.seconds - active.left) / active.seconds) * 100))}%` }}
                    />
                  </div>
                  <p className="muted small">
                    {t(
                      'Keep this window open and listen until the counter reaches 0. Do not close before it finishes.',
                      'Weka ukurasa huu wazi na sikiliza mpaka hesabu ifikie 0. Usifunge kabla ya kumaliza.'
                    )}
                  </p>
                </>
              ) : null}

              {active.status === 'claiming' ? (
                <p className="muted small">{t('Crediting your reward...', 'Inaingiza malipo yako...')}</p>
              ) : null}

              {active.status === 'done' && active.result ? (
                <Alert kind="success">
                  {active.result.message ||
                    t(
                      `Reward TZS ${active.reward.toLocaleString()} added to your profit fund.`,
                      `Malipo TZS ${active.reward.toLocaleString()} yameongezwa kwenye mfuko wa faida.`
                    )}
                </Alert>
              ) : null}

              {active.status === 'error' ? (
                <Alert kind="error">
                  {active.error}
                  <div className="mt-sm">
                    <Btn variant="gold" size="sm" onClick={() => start(active.item)}>
                      {t('Try again', 'Jaribu tena')}
                    </Btn>
                  </div>
                </Alert>
              ) : null}

              {active.status === 'done' ? (
                <div className="row mt">
                  <Btn variant="gold" onClick={closePlayer}>
                    <Icon name="check" size={16} /> {t('Finish', 'Kamilisha')}
                  </Btn>
                  <Btn variant="ghost" onClick={() => go('/history')}>
                    {t('View history', 'Ona historia')}
                  </Btn>
                </div>
              ) : null}
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
