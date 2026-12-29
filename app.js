/* 부산 설렘 — 20대 소규모 로테이션 소개팅 메인 로직 */

let state = loadState();
let timerInterval = null;
let selectedAvatarColor = AVATAR_COLORS[0];

const RING_RADIUS = 96;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/* ---------- State Persistence ---------- */

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.participants) || !parsed.event) {
      return createDefaultState();
    }
    parsed.timer = {
      phase: parsed.timer?.phase || 'talk',
      remainingSec: Number.isFinite(parsed.timer?.remainingSec)
        ? parsed.timer.remainingSec
        : parsed.event.roundMinutes * 60,
      running: false,
    };
    if (!Array.isArray(parsed.schedule) || parsed.schedule.length === 0) {
      parsed.schedule = generateRotationSchedule(parsed.participants);
    }
    if (!Array.isArray(parsed.topics) || parsed.topics.length === 0) {
      parsed.topics = DEFAULT_TOPICS.map((t) => ({ ...t }));
    }
    return parsed;
  } catch {
    return createDefaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 저장 공간 부족 시 무시
  }
}

/* ---------- Utilities ---------- */

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatTime(sec) {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getPerson(id) {
  return state.participants.find((p) => p.id === id) || null;
}

function getInitial(name) {
  const trimmed = (name || '').trim();
  return trimmed ? trimmed.slice(0, 1) : '?';
}

function getPhaseDurationSec(phase) {
  if (phase === 'break') return Math.max(0, state.event.breakMinutes) * 60;
  return Math.max(1, state.event.roundMinutes) * 60;
}

function getSharedTags(a, b) {
  if (!a?.tags || !b?.tags) return [];
  const setB = new Set(b.tags.map((t) => t.trim().toLowerCase()));
  return a.tags.filter((t) => setB.has(t.trim().toLowerCase()));
}

function isSameArea(a, b) {
  if (!a?.area || !b?.area) return false;
  return a.area.trim() === b.area.trim();
}

function getScaleLabel() {
  const countA = state.participants.filter((p) => p.group === 'A').length;
  const countB = state.participants.filter((p) => p.group === 'B').length;
  return `${countA}:${countB} 소규모`;
}

function getMeetingRound(viewerId, partnerId) {
  for (const r of state.schedule) {
    for (const pair of r.pairs) {
      if (
        (pair.aId === viewerId && pair.bId === partnerId) ||
        (pair.bId === viewerId && pair.aId === partnerId)
      ) {
        return r.round;
      }
    }
  }
  return null;
}

function getNote(viewerId, partnerId) {
  const raw = state.notes?.[viewerId]?.[partnerId];
  return {
    rating: raw?.rating || 0,
    vibes: Array.isArray(raw?.vibes) ? raw.vibes : [],
    memo: raw?.memo || '',
  };
}

function setNote(viewerId, partnerId, patch) {
  if (!state.notes) state.notes = {};
  if (!state.notes[viewerId]) state.notes[viewerId] = {};
  const prev = getNote(viewerId, partnerId);
  state.notes[viewerId][partnerId] = { ...prev, ...patch };
  saveState();
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2400);
}

/* ---------- Confetti Canvas ---------- */

function launchConfetti() {
  const canvas = document.getElementById('confettiCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const colors = ['#F06A5B', '#FFAB8C', '#4A90B8', '#89C4E1', '#3D8E7A', '#F7C8D0'];
  const pieces = Array.from({ length: 100 }, () => ({
    x: width * 0.5 + (Math.random() - 0.5) * width * 0.42,
    y: height * 0.28 + (Math.random() - 0.5) * 60,
    vx: (Math.random() - 0.5) * 10,
    vy: -Math.random() * 10 - 4,
    size: Math.random() * 8 + 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rotation: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.22,
    alpha: 1,
    shape: Math.random() > 0.35 ? 'rect' : 'circle',
  }));

  let frame = 0;
  function tick() {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.23;
      p.vx *= 0.99;
      p.rotation += p.vr;
      if (frame > 72) p.alpha = Math.max(0, p.alpha - 0.02);
      if (p.alpha <= 0.01 || p.y > height + 40) continue;
      alive++;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.44, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    frame++;
    if (alive > 0 && frame < 190) {
      requestAnimationFrame(tick);
    } else {
      ctx.clearRect(0, 0, width, height);
    }
  }
  requestAnimationFrame(tick);
}

/* ---------- Timer Engine ---------- */

function stopTimerInterval() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  if (state.schedule.length === 0) {
    showToast('먼저 모임 설정에서 참가자를 등록해 주세요!');
    return;
  }
  if (state.timer.phase === 'done') {
    state.currentRound = 0;
    state.timer.phase = 'talk';
    state.timer.remainingSec = getPhaseDurationSec('talk');
  }
  state.timer.running = true;
  SoundFX.playRoundBell(state.soundEnabled);
  saveState();
  stopTimerInterval();
  timerInterval = setInterval(timerTick, 1000);
  updateHeader();
  updateTimerDom();
}

function pauseTimer() {
  state.timer.running = false;
  stopTimerInterval();
  saveState();
  updateTimerDom();
}

function toggleTimer() {
  if (state.timer.running) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function resetTimer() {
  pauseTimer();
  if (state.timer.phase === 'done') {
    state.timer.phase = 'talk';
  }
  state.timer.remainingSec = getPhaseDurationSec(state.timer.phase);
  saveState();
  updateTimerDom();
}

function addMinute() {
  state.timer.remainingSec += 60;
  saveState();
  updateTimerDom();
  showToast('+1분 여유 시간을 더했어요!');
}

function advancePhase(autoStarted = false) {
  const totalRounds = state.schedule.length;
  if (totalRounds === 0) return;

  if (state.timer.phase === 'talk') {
    if (state.currentRound < totalRounds - 1) {
      if (state.event.breakMinutes > 0) {
        state.timer.phase = 'break';
        state.timer.remainingSec = getPhaseDurationSec('break');
        SoundFX.playBreakBell(state.soundEnabled);
        showToast('대화 끝! 잠깐 숨 돌리며 자리를 옮겨볼까요?');
      } else {
        state.currentRound++;
        state.timer.phase = 'talk';
        state.timer.remainingSec = getPhaseDurationSec('talk');
        SoundFX.playRoundBell(state.soundEnabled);
        showToast(`${state.currentRound + 1}라운드가 시작돼요!`);
      }
    } else {
      state.timer.phase = 'done';
      state.timer.remainingSec = 0;
      pauseTimer();
      SoundFX.playMatchFanfare(state.soundEnabled);
      showToast('모든 라운드 완료! 설렘 수첩에서 마음을 선택해 주세요 ♡');
    }
  } else if (state.timer.phase === 'break') {
    if (state.currentRound < totalRounds - 1) {
      state.currentRound++;
      state.timer.phase = 'talk';
      state.timer.remainingSec = getPhaseDurationSec('talk');
      SoundFX.playRoundBell(state.soundEnabled);
      showToast(`${state.currentRound + 1}라운드 대화를 반갑게 시작해 주세요!`);
    } else {
      state.timer.phase = 'done';
      state.timer.remainingSec = 0;
      pauseTimer();
    }
  } else {
    state.currentRound = 0;
    state.timer.phase = 'talk';
    state.timer.remainingSec = getPhaseDurationSec('talk');
  }

  if (!autoStarted && state.timer.phase === 'done') {
    stopTimerInterval();
    state.timer.running = false;
  }

  saveState();
  render();
}

function timerTick() {
  if (!state.timer.running) return;
  if (state.timer.remainingSec > 1) {
    state.timer.remainingSec -= 1;
    if (state.timer.phase === 'talk' && state.timer.remainingSec === 60) {
      SoundFX.playWarning(state.soundEnabled);
      showToast('대화 종료 1분 전이에요! 마무리 인사를 나눠보세요.');
    }
    saveState();
    updateTimerDom();
  } else {
    state.timer.remainingSec = 0;
    advancePhase(true);
  }
}

function updateTimerDom() {
  const display = document.getElementById('timerDisplay');
  const progress = document.getElementById('timerProgress');
  const sub = document.getElementById('timerSub');
  const badge = document.getElementById('phaseBadge');
  const badgeText = document.getElementById('phaseBadgeText');
  const toggleBtn = document.getElementById('timerToggleBtn');
  if (!display || !progress) return;

  const total = Math.max(1, getPhaseDurationSec(state.timer.phase));
  const ratio = state.timer.phase === 'done'
    ? 0
    : Math.max(0, Math.min(1, state.timer.remainingSec / total));
  const offset = RING_CIRCUMFERENCE * (1 - ratio);

  display.textContent = formatTime(state.timer.remainingSec);
  progress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
  progress.style.strokeDashoffset = `${offset}`;
  progress.classList.toggle('break', state.timer.phase === 'break');
  progress.classList.toggle(
    'warning',
    state.timer.phase === 'talk' && state.timer.remainingSec > 0 && state.timer.remainingSec <= 60
  );

  if (sub) {
    sub.textContent =
      state.timer.phase === 'done'
        ? '두근두근 선택 시간'
        : `총 ${Math.round(total / 60)}분 대화`;
  }

  if (badge && badgeText) {
    badge.className = 'phase-badge';
    if (state.timer.phase === 'break') badge.classList.add('break');
    if (state.timer.phase === 'done') badge.classList.add('done');
    if (state.timer.running) badge.classList.add('running');
    badgeText.textContent =
      state.timer.phase === 'talk'
        ? state.timer.running
          ? `${state.currentRound + 1}라운드 설레는 대화 중`
          : `${state.currentRound + 1}라운드 대화 대기`
        : state.timer.phase === 'break'
          ? '자리 이동 · 잠시 쉬어가기'
          : '모든 라운드가 끝났어요!';
  }

  if (toggleBtn) {
    toggleBtn.textContent = state.timer.running
      ? '일시정지'
      : state.timer.phase === 'done'
        ? '1라운드부터 다시'
        : '대화 시작하기';
  }
}

/* ---------- Header & Global Chrome ---------- */

function updateHeader() {
  const titleEl = document.getElementById('headerEventTitle');
  const statusEl = document.getElementById('headerEventStatus');
  if (titleEl) titleEl.textContent = state.event.title;
  if (statusEl) {
    const total = state.schedule.length;
    statusEl.textContent = total
      ? `${state.currentRound + 1} / ${total} 라운드`
      : '참가자 대기';
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === state.activeView);
  });

  const soundOn = document.getElementById('soundOnIcon');
  const soundOff = document.getElementById('soundOffIcon');
  const soundBtn = document.getElementById('soundToggleBtn');
  if (soundOn && soundOff && soundBtn) {
    soundOn.classList.toggle('hidden', !state.soundEnabled);
    soundOff.classList.toggle('hidden', state.soundEnabled);
    soundBtn.classList.toggle('muted', !state.soundEnabled);
  }

  const footerSummary = document.getElementById('footerSummary');
  if (footerSummary) {
    const countA = state.participants.filter((p) => p.group === 'A').length;
    const countB = state.participants.filter((p) => p.group === 'B').length;
    footerSummary.textContent = `부산 20대 ${countA}:${countB} (총 ${state.participants.length}명) · ${state.schedule.length}라운드 · 자동 저장`;
  }
}

/* ---------- View Switching ---------- */

function setView(viewName) {
  state.activeView = viewName;
  saveState();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- Render Router ---------- */

function render() {
  updateHeader();
  const root = document.getElementById('mainContent');
  if (!root) return;

  switch (state.activeView) {
    case 'stage':
      root.innerHTML = renderStageView();
      bindStageEvents();
      updateTimerDom();
      break;
    case 'notebook':
      root.innerHTML = renderNotebookView();
      bindNotebookEvents();
      break;
    case 'results':
      root.innerHTML = renderResultsView();
      bindResultsEvents();
      break;
    case 'setup':
      root.innerHTML = renderSetupView();
      bindSetupEvents();
      break;
    default:
      state.activeView = 'stage';
      root.innerHTML = renderStageView();
      bindStageEvents();
      updateTimerDom();
  }
}

/* ---------- View 1: Live Stage ---------- */

function getFilteredTopics() {
  if (state.topicCategory === '전체') return state.topics;
  return state.topics.filter((t) => t.category === state.topicCategory);
}

function getCurrentTopic() {
  const pool = getFilteredTopics();
  const found = pool.find((t) => t.id === state.currentTopicId);
  return found || pool[0] || state.topics[0] || null;
}

function renderStageView() {
  const totalRounds = state.schedule.length;
  const roundData = state.schedule[state.currentRound] || null;
  const topic = getCurrentTopic();

  const roundChipsHtml = state.schedule
    .map((r, idx) => {
      const cls =
        idx === state.currentRound
          ? 'active'
          : idx < state.currentRound || state.timer.phase === 'done'
            ? 'completed'
            : '';
      return `<button type="button" class="round-chip ${cls}" data-round-idx="${idx}">${r.round}라운드</button>`;
    })
    .join('');

  const tablesHtml = roundData
    ? [
        ...roundData.pairs.map((pair) => {
          const a = getPerson(pair.aId);
          const b = getPerson(pair.bId);
          if (!a || !b) return '';
          const shared = getSharedTags(a, b);
          const sameArea = isSameArea(a, b);
          return `
            <article class="table-card">
              <div class="table-badge-row">
                <span class="table-num">TABLE ${String(pair.table).padStart(2, '0')}</span>
                <span class="round-badge">1:1 대화</span>
              </div>
              <div class="table-pair">
                <div class="person-mini">
                  <div class="avatar" style="background:${escapeHtml(a.color)}">${escapeHtml(getInitial(a.name))}</div>
                  <div class="person-mini-name">${escapeHtml(a.name)}</div>
                  <div class="person-mini-sub">${a.age ? `${a.age}세` : ''}${a.job ? ` · ${escapeHtml(a.job)}` : ''}</div>
                  ${a.area ? `<span class="area-chip">📍 ${escapeHtml(a.area)}</span>` : ''}
                </div>
                <div class="pair-connector" aria-hidden="true">♡</div>
                <div class="person-mini">
                  <div class="avatar" style="background:${escapeHtml(b.color)}">${escapeHtml(getInitial(b.name))}</div>
                  <div class="person-mini-name">${escapeHtml(b.name)}</div>
                  <div class="person-mini-sub">${b.age ? `${b.age}세` : ''}${b.job ? ` · ${escapeHtml(b.job)}` : ''}</div>
                  ${b.area ? `<span class="area-chip">📍 ${escapeHtml(b.area)}</span>` : ''}
                </div>
              </div>
              ${
                sameArea || shared.length > 0
                  ? `<div class="shared-tags-row">
                      <span>공통점</span>
                      ${sameArea ? `<span class="shared-chip area-match">같은 동네 · ${escapeHtml(a.area)}</span>` : ''}
                      ${shared.map((t) => `<span class="shared-chip">#${escapeHtml(t)}</span>`).join('')}
                    </div>`
                  : `<div class="shared-tags-row"><span>가볍게 인사와 오늘 기분부터 나눠봐요</span></div>`
              }
            </article>
          `;
        }),
        ...roundData.resting.map((restId) => {
          const p = getPerson(restId);
          if (!p) return '';
          return `
            <article class="table-card resting">
              <div class="table-badge-row">
                <span class="table-num">LOUNGE</span>
                <span class="round-badge">잠깐 쉬어가기</span>
              </div>
              <div class="person-mini" style="padding: 8px 0;">
                <div class="avatar" style="background:${escapeHtml(p.color)}">${escapeHtml(getInitial(p.name))}</div>
                <div class="person-mini-name">${escapeHtml(p.name)}</div>
                ${p.area ? `<span class="area-chip">📍 ${escapeHtml(p.area)}</span>` : ''}
                <div class="person-mini-sub">이번 라운드는 음료 마시며 편하게 쉬어가요!</div>
              </div>
            </article>
          `;
        }),
      ].join('')
    : `<div class="empty-state" style="grid-column:1/-1">남자·여자 그룹에 각각 1명 이상 등록하면 로테이션 테이블이 자동으로 만들어져요!</div>`;

  return `
    <div class="view-header">
      <div>
        <div class="view-eyebrow-row">
          <span class="view-eyebrow sea">🌊 부산 거주 20대</span>
          <span class="view-eyebrow">☕ ${getScaleLabel()} 모임</span>
        </div>
        <h1 class="view-title">${escapeHtml(state.event.title)}</h1>
        <p class="view-subtitle">${escapeHtml(state.event.location)} · 대화 ${state.event.roundMinutes}분 / 이동 ${state.event.breakMinutes}분 — 조금 어색해도 괜찮아요, 편하게 웃으며 시작해요!</p>
      </div>
      <div class="round-stepper" aria-label="라운드 선택">
        ${roundChipsHtml}
      </div>
    </div>

    <div class="stage-grid">
      <div class="stage-left">
        <!-- Timer Card -->
        <section class="card timer-card" aria-label="라운드 타이머">
          <div class="phase-badge" id="phaseBadge">
            <span class="phase-dot"></span>
            <span id="phaseBadgeText">${state.currentRound + 1}라운드 대화 대기</span>
          </div>

          <div class="timer-ring-wrap">
            <svg class="timer-svg" viewBox="0 0 220 220" aria-hidden="true">
              <defs>
                <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#F06A5B"></stop>
                  <stop offset="100%" stop-color="#6BA7CC"></stop>
                </linearGradient>
              </defs>
              <circle class="timer-track" cx="110" cy="110" r="${RING_RADIUS}"></circle>
              <circle class="timer-progress" id="timerProgress" cx="110" cy="110" r="${RING_RADIUS}"></circle>
            </svg>
            <div class="timer-center">
              <div class="timer-display" id="timerDisplay">${formatTime(state.timer.remainingSec)}</div>
              <div class="timer-sub" id="timerSub">총 ${state.event.roundMinutes}분 대화</div>
            </div>
          </div>

          <div class="timer-controls">
            <button type="button" class="secondary-btn small-btn" id="timerResetBtn">리셋</button>
            <button type="button" class="primary-btn timer-main-btn" id="timerToggleBtn">대화 시작하기</button>
            <button type="button" class="secondary-btn small-btn" id="timerNextBtn">다음 →</button>
          </div>

          <div class="timer-quick-actions">
            <button type="button" class="chip-btn" id="timerPlusOneBtn">+1분 더 얘기하기</button>
            <button type="button" class="chip-btn" id="stageScheduleBtn">전체 시간표</button>
            <button type="button" class="chip-btn" id="testChimeBtn">🔔 벨 테스트</button>
          </div>
        </section>

        <!-- Icebreaker Deck -->
        <section class="card icebreaker-card" aria-label="대화 주제 카드">
          <div class="icebreaker-top">
            <h3 class="section-label">💬 어색함 녹이는 대화 카드</h3>
            <span class="round-badge">${getFilteredTopics().length}개</span>
          </div>

          <div class="category-pills">
            ${TOPIC_CATEGORIES.map(
              (cat) => `
                <button type="button" class="cat-pill ${state.topicCategory === cat ? 'active' : ''}" data-topic-cat="${cat}">
                  ${cat}
                </button>
              `
            ).join('')}
          </div>

          <div class="topic-deck" id="topicDeck">
            <span class="topic-tag">${escapeHtml(topic?.category || '질문')}</span>
            <p class="topic-text">${escapeHtml(topic?.text || '질문을 추가해 보세요.')}</p>
          </div>

          <div class="icebreaker-actions">
            <span style="font-size:0.79rem;color:var(--ink-muted)">대화가 잠깐 멈출 때 뽑아봐요</span>
            <button type="button" class="secondary-btn small-btn" id="nextTopicBtn">다른 질문 뽑기</button>
          </div>

          <form class="custom-topic-row" id="customTopicForm">
            <input type="text" id="customTopicInput" maxlength="80" placeholder="우리 모임만의 질문 추가하기..." />
            <button type="submit" class="chip-btn">추가</button>
          </form>
        </section>
      </div>

      <!-- Tables Panel -->
      <section class="tables-panel" aria-label="현재 라운드 테이블 배정">
        <div class="card">
          <div class="tables-header" style="margin-bottom:18px;">
            <div>
              <h2>${totalRounds ? `${state.currentRound + 1}라운드 자리 배정` : '자리 배정'}</h2>
              <div class="tables-meta">
                ${roundData ? `${roundData.pairs.length}개 테이블이 연결됐어요${roundData.resting.length ? ` · 쉬는 타임 ${roundData.resting.length}명` : ''}` : '모임 설정에서 참가자를 추가해 주세요'}
              </div>
            </div>
            <div class="flex-row-gap">
              <button type="button" class="secondary-btn small-btn" id="prevRoundBtn" ${state.currentRound <= 0 ? 'disabled' : ''}>← 이전</button>
              <button type="button" class="secondary-btn small-btn" id="nextRoundBtn" ${state.currentRound >= totalRounds - 1 ? 'disabled' : ''}>다음 →</button>
            </div>
          </div>

          <div class="tables-grid">
            ${tablesHtml}
          </div>

          <div class="stage-tip-box">
            <div class="stage-bottom-info">
              대화가 끝나면 잊기 전에 <strong>설렘 수첩</strong>에 기분 좋은 기억과 호감 체크를 남겨두세요!
            </div>
            <div class="flex-row-gap">
              <button type="button" class="secondary-btn small-btn" data-go-view="notebook">설렘 수첩 열기</button>
              ${
                state.timer.phase === 'done'
                  ? `<button type="button" class="primary-btn small-btn" data-go-view="results">매칭 결과 보러가기</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      </section>
    </div>
  `;
}

function bindStageEvents() {
  document.getElementById('timerToggleBtn')?.addEventListener('click', toggleTimer);
  document.getElementById('timerResetBtn')?.addEventListener('click', resetTimer);
  document.getElementById('timerNextBtn')?.addEventListener('click', () => advancePhase(false));
  document.getElementById('timerPlusOneBtn')?.addEventListener('click', addMinute);
  document.getElementById('stageScheduleBtn')?.addEventListener('click', openScheduleModal);
  document.getElementById('testChimeBtn')?.addEventListener('click', () => {
    SoundFX.playRoundBell(true);
    showToast('기분 좋은 알림음을 재생했어요!');
  });

  document.querySelectorAll('[data-round-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pauseTimer();
      state.currentRound = Number(btn.dataset.roundIdx);
      state.timer.phase = 'talk';
      state.timer.remainingSec = getPhaseDurationSec('talk');
      saveState();
      render();
    });
  });

  document.getElementById('prevRoundBtn')?.addEventListener('click', () => {
    if (state.currentRound <= 0) return;
    pauseTimer();
    state.currentRound -= 1;
    state.timer.phase = 'talk';
    state.timer.remainingSec = getPhaseDurationSec('talk');
    saveState();
    render();
  });

  document.getElementById('nextRoundBtn')?.addEventListener('click', () => {
    if (state.currentRound >= state.schedule.length - 1) return;
    pauseTimer();
    state.currentRound += 1;
    state.timer.phase = 'talk';
    state.timer.remainingSec = getPhaseDurationSec('talk');
    saveState();
    render();
  });

  document.querySelectorAll('[data-topic-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.topicCategory = btn.dataset.topicCat;
      const pool = getFilteredTopics();
      if (pool.length && !pool.some((t) => t.id === state.currentTopicId)) {
        state.currentTopicId = pool[Math.floor(Math.random() * pool.length)].id;
      }
      saveState();
      render();
    });
  });

  document.getElementById('nextTopicBtn')?.addEventListener('click', () => {
    const pool = getFilteredTopics();
    if (pool.length === 0) return;
    const candidates = pool.filter((t) => t.id !== state.currentTopicId);
    const list = candidates.length ? candidates : pool;
    const chosen = list[Math.floor(Math.random() * list.length)];
    state.currentTopicId = chosen.id;
    saveState();
    render();
    const deck = document.getElementById('topicDeck');
    if (deck) {
      deck.classList.remove('flip');
      void deck.offsetWidth;
      deck.classList.add('flip');
    }
  });

  document.getElementById('customTopicForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('customTopicInput');
    const text = input?.value.trim();
    if (!text) return;
    const category = state.topicCategory === '전체' ? '부산 토크' : state.topicCategory;
    const newTopic = { id: `t_${Date.now()}`, category, text };
    state.topics.unshift(newTopic);
    state.currentTopicId = newTopic.id;
    saveState();
    render();
    showToast('새 대화 질문을 카드 덱에 추가했어요!');
  });

  document.querySelectorAll('[data-go-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.goView));
  });
}

/* ---------- View 2: Notebook & Final Picks ---------- */

function renderNotebookView() {
  if (state.participants.length === 0) {
    return `<div class="empty-state">등록된 참가자가 없어요. 모임 설정에서 먼저 추가해 주세요!</div>`;
  }

  let viewer = getPerson(state.selectedViewerId);
  if (!viewer) {
    viewer = state.participants[0];
    state.selectedViewerId = viewer.id;
  }

  const groupA = state.participants.filter((p) => p.group === 'A');
  const groupB = state.participants.filter((p) => p.group === 'B');
  const opposites = state.participants
    .filter((p) => p.group !== viewer.group)
    .sort((x, y) => (getMeetingRound(viewer.id, x.id) ?? 99) - (getMeetingRound(viewer.id, y.id) ?? 99));

  const myPicks = state.picks?.[viewer.id] || [];
  const isSubmitted = Boolean(state.submitted?.[viewer.id]);
  const maxPicks = state.event.maxPicks;
  const submittedCount = state.participants.filter((p) => state.submitted?.[p.id]).length;
  const submittedPct = Math.round((submittedCount / state.participants.length) * 100);

  const renderPickerGroup = (list, label, cls = '') => `
    <span class="picker-group-label ${cls}">${label}</span>
    ${list
      .map((p) => {
        const active = p.id === viewer.id;
        const done = Boolean(state.submitted?.[p.id]);
        return `
          <button type="button" class="picker-pill ${active ? 'active' : ''}" data-viewer-id="${p.id}">
            <span class="picker-dot" style="background:${escapeHtml(p.color)}">${escapeHtml(getInitial(p.name))}</span>
            <span>${escapeHtml(p.name)}</span>
            ${done ? `<span class="picker-done-mark" title="제출 완료">✓</span>` : ''}
          </button>
        `;
      })
      .join('')}
  `;

  const partnerCardsHtml = opposites.length
    ? opposites
        .map((partner) => {
          const note = getNote(viewer.id, partner.id);
          const roundNum = getMeetingRound(viewer.id, partner.id);
          const pickIdx = myPicks.indexOf(partner.id);
          const pickedRank = pickIdx !== -1 ? pickIdx + 1 : 0;

          const rankButtons = Array.from({ length: maxPicks }, (_, i) => {
            const rank = i + 1;
            const activeCls = pickedRank === rank ? `active-${rank}` : '';
            return `
              <button type="button" class="pick-rank-btn ${activeCls}" data-pick-partner="${partner.id}" data-pick-rank="${rank}">
                ${rank}지망${pickedRank === rank ? ' ♡' : ''}
              </button>
            `;
          }).join('');

          return `
            <article class="card partner-card ${pickedRank ? `picked-${pickedRank}` : ''}">
              <div class="partner-head">
                <div class="avatar" style="background:${escapeHtml(partner.color)}">${escapeHtml(getInitial(partner.name))}</div>
                <div class="partner-info">
                  <div class="partner-name-row">
                    <span class="partner-name">${escapeHtml(partner.name)}</span>
                    ${partner.area ? `<span class="area-chip">📍 ${escapeHtml(partner.area)}</span>` : ''}
                    ${roundNum ? `<span class="round-badge">R${roundNum}</span>` : ''}
                  </div>
                  <div class="partner-job">${partner.age ? `${partner.age}세` : ''}${partner.job ? ` · ${escapeHtml(partner.job)}` : ''}</div>
                </div>
              </div>

              ${partner.bio ? `<p class="partner-bio">${escapeHtml(partner.bio)}</p>` : ''}

              ${
                partner.tags?.length
                  ? `<div class="tag-row">${partner.tags.map((t) => `<span class="tag">#${escapeHtml(t)}</span>`).join('')}</div>`
                  : ''
              }

              <div class="heart-row">
                <span class="heart-label">설렘 지수</span>
                <div class="heart-stars" role="group" aria-label="${escapeHtml(partner.name)} 설렘 지수">
                  ${[1, 2, 3, 4, 5]
                    .map(
                      (val) => `
                      <button type="button" class="heart-btn ${val <= note.rating ? 'active' : ''}" data-rate-partner="${partner.id}" data-rate-val="${val}" aria-label="${val}점">♥</button>
                    `
                    )
                    .join('')}
                </div>
              </div>

              <div class="vibe-chips">
                ${VIBE_OPTIONS.map((v) => {
                  const active = note.vibes.includes(v);
                  return `<button type="button" class="vibe-chip ${active ? 'active' : ''}" data-vibe-partner="${partner.id}" data-vibe-text="${escapeHtml(v)}">${escapeHtml(v)}</button>`;
                }).join('')}
              </div>

              <textarea
                class="memo-input"
                data-memo-partner="${partner.id}"
                placeholder="기억에 남는 이야기나 공통점을 살짝 적어둘까요?"
              >${escapeHtml(note.memo)}</textarea>

              <div class="pick-row">
                ${rankButtons}
              </div>
            </article>
          `;
        })
        .join('')
    : `<div class="empty-state" style="grid-column:1/-1">상대 그룹에 등록된 참가자가 없어요.</div>`;

  const slotsHtml = Array.from({ length: maxPicks }, (_, i) => {
    const rank = i + 1;
    const p = myPicks[i] ? getPerson(myPicks[i]) : null;
    return `
      <div class="pick-slot">
        <span class="pick-slot-rank rank-${rank}">${rank}지망</span>
        ${
          p
            ? `<span class="pick-slot-name">${escapeHtml(p.name)}${p.area ? ` <span style="font-size:0.75rem;color:var(--ink-muted);font-weight:600;">(${escapeHtml(p.area)})</span>` : ''}</span>`
            : `<span class="pick-slot-empty">아직 고민 중이에요</span>`
        }
      </div>
    `;
  }).join('');

  return `
    <div class="view-header">
      <div>
        <div class="view-eyebrow-row">
          <span class="view-eyebrow">📝 비밀 메모 & 최종 선택</span>
        </div>
        <h1 class="view-title">설렘 수첩</h1>
        <p class="view-subtitle">아래에서 내 이름을 골라 대화 메모를 남기고, 마음이 갔던 분을 최대 ${maxPicks}지망까지 선택해 보세요.</p>
      </div>
      <div class="flex-row-gap">
        <button type="button" class="secondary-btn small-btn" id="autoFillDemoPicksBtn">미제출자 랜덤 채우기 (체험용)</button>
      </div>
    </div>

    <div class="card notebook-selector-bar">
      <div class="participant-picker">
        ${renderPickerGroup(groupA, '남자')}
      </div>
      <div class="participant-picker">
        ${renderPickerGroup(groupB, '여자', 'pink')}
      </div>
    </div>

    <div class="notebook-layout">
      <div class="partner-cards">
        ${partnerCardsHtml}
      </div>

      <aside class="card vote-summary-card">
        <div>
          <h3 class="section-label">💌 ${escapeHtml(viewer.name)}님의 마음 선택</h3>
          <p style="font-size:0.8rem;color:var(--ink-muted);margin:4px 0 0;">서로 선택한 경우에만 매칭으로 공개돼요.</p>
        </div>

        <div class="form-stack" style="gap:8px;">
          ${slotsHtml}
        </div>

        <button type="button" class="${isSubmitted ? 'mint-btn' : 'primary-btn'}" id="toggleSubmitBtn">
          ${isSubmitted ? '제출 완료! (언제든 수정 가능)' : '마음 선택 제출하기'}
        </button>

        <div class="divider-line"></div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.81rem;margin-bottom:6px;">
            <span style="color:var(--ink-secondary);font-weight:600;">전체 제출 현황</span>
            <span style="font-weight:700;font-variant-numeric:tabular-nums;">${submittedCount} / ${state.participants.length}명</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${submittedPct}%"></div>
          </div>
        </div>

        <button type="button" class="secondary-btn small-btn" data-go-view="results">매칭 결과 확인하기 →</button>
      </aside>
    </div>
  `;
}

function bindNotebookEvents() {
  document.querySelectorAll('[data-viewer-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedViewerId = btn.dataset.viewerId;
      saveState();
      render();
    });
  });

  document.querySelectorAll('[data-rate-partner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const partnerId = btn.dataset.ratePartner;
      const val = Number(btn.dataset.rateVal);
      const current = getNote(state.selectedViewerId, partnerId).rating;
      setNote(state.selectedViewerId, partnerId, { rating: current === val ? 0 : val });
      render();
    });
  });

  document.querySelectorAll('[data-vibe-partner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const partnerId = btn.dataset.vibePartner;
      const vibe = btn.dataset.vibeText;
      const note = getNote(state.selectedViewerId, partnerId);
      const vibes = note.vibes.includes(vibe)
        ? note.vibes.filter((x) => x !== vibe)
        : [...note.vibes, vibe];
      setNote(state.selectedViewerId, partnerId, { vibes });
      render();
    });
  });

  document.querySelectorAll('[data-memo-partner]').forEach((ta) => {
    ta.addEventListener('input', () => {
      setNote(state.selectedViewerId, ta.dataset.memoPartner, { memo: ta.value });
    });
  });

  document.querySelectorAll('[data-pick-partner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const viewerId = state.selectedViewerId;
      const partnerId = btn.dataset.pickPartner;
      const rank = Number(btn.dataset.pickRank);
      const maxPicks = state.event.maxPicks;

      const current = Array.from({ length: maxPicks }, (_, i) => state.picks?.[viewerId]?.[i] || null);
      const existingIdx = current.indexOf(partnerId);

      if (existingIdx === rank - 1) {
        current[rank - 1] = null;
      } else {
        if (existingIdx !== -1) current[existingIdx] = null;
        current[rank - 1] = partnerId;
      }

      if (!state.picks) state.picks = {};
      state.picks[viewerId] = current.filter(Boolean);
      state.submitted[viewerId] = false;
      saveState();
      render();
    });
  });

  document.getElementById('toggleSubmitBtn')?.addEventListener('click', () => {
    const viewerId = state.selectedViewerId;
    const viewer = getPerson(viewerId);
    const next = !state.submitted?.[viewerId];
    if (!state.submitted) state.submitted = {};
    state.submitted[viewerId] = next;
    saveState();
    render();
    showToast(
      next
        ? `${viewer?.name || '참가자'}님의 선택을 소중히 받았어요 ♡`
        : '제출을 풀었어요. 편하게 다시 골라보세요!'
    );
  });

  document.getElementById('autoFillDemoPicksBtn')?.addEventListener('click', autoFillDemoPicks);

  document.querySelectorAll('[data-go-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.goView));
  });
}

function autoFillDemoPicks() {
  if (!state.picks) state.picks = {};
  if (!state.submitted) state.submitted = {};
  const maxPicks = state.event.maxPicks;
  let filled = 0;

  for (const p of state.participants) {
    if (state.submitted[p.id]) continue;
    const opposites = state.participants.filter((o) => o.group !== p.group);
    if (opposites.length === 0) continue;

    const scored = opposites.map((o) => {
      const note = getNote(p.id, o.id);
      const shared = getSharedTags(p, o).length;
      const areaBonus = isSameArea(p, o) ? 1.2 : 0;
      return { id: o.id, score: note.rating * 2 + shared + areaBonus + Math.random() * 2.2 };
    });
    scored.sort((x, y) => y.score - x.score);

    state.picks[p.id] = scored.slice(0, Math.min(maxPicks, scored.length)).map((s) => s.id);
    state.submitted[p.id] = true;
    filled++;
  }

  saveState();
  render();
  showToast(filled > 0 ? `${filled}명의 선택을 자연스럽게 채워봤어요!` : '모든 분이 이미 제출을 마쳤어요.');
}

/* ---------- View 3: Results & Reveal ---------- */

function renderResultsView() {
  const totalParticipants = state.participants.length;
  const submittedCount = state.participants.filter((p) => state.submitted?.[p.id]).length;
  const matches = calculateMatches(state.participants, state.picks || {});
  const destinyCount = matches.filter((m) => m.isDestiny).length;

  const hostMatrixRows = state.participants
    .map((p) => {
      const myPicks = state.picks?.[p.id] || [];
      const pickDisplay = myPicks.length
        ? myPicks
            .map((targetId, idx) => {
              const target = getPerson(targetId);
              if (!target) return '';
              const mutual = (state.picks?.[targetId] || []).includes(p.id);
              return `<span class="${mutual ? 'match-pill-inline' : 'oneway-pill-inline'}">${idx + 1}지망 ${escapeHtml(target.name)}${mutual ? ' ♥' : ''}</span>`;
            })
            .join(' ')
        : `<span style="color:var(--ink-muted)">선택 없음</span>`;

      return `
        <tr>
          <td>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="picker-dot" style="background:${escapeHtml(p.color)}">${escapeHtml(getInitial(p.name))}</span>
              <strong>${escapeHtml(p.name)}</strong>
              ${p.area ? `<span class="area-chip">📍 ${escapeHtml(p.area)}</span>` : ''}
            </div>
          </td>
          <td>${state.submitted?.[p.id] ? '<span style="color:var(--mint);font-weight:700;">제출 완료</span>' : '<span style="color:var(--ink-muted)">대기 중</span>'}</td>
          <td><div class="flex-row-gap">${pickDisplay}</div></td>
        </tr>
      `;
    })
    .join('');

  if (!state.resultsRevealed) {
    return `
      <div class="view-header">
        <div>
          <div class="view-eyebrow-row">
            <span class="view-eyebrow">💌 두근두근 매칭 타임</span>
          </div>
          <h1 class="view-title">오늘, 서로 통했을까요?</h1>
          <p class="view-subtitle">모두의 제출이 끝났다면 아래 버튼을 눌러 오늘의 설레는 인연을 확인해 보세요.</p>
        </div>
      </div>

      <section class="card results-hero">
        <div class="results-hero-icon" aria-hidden="true">♡</div>
        <h2>부산의 오늘 저녁, 어떤 인연이 기다릴까요?</h2>
        <p>서로 같은 마음을 고른 커플만 예쁘게 공개돼요. 아직 미제출자가 있다면 랜덤 채우기로 바로 테스트해 볼 수 있어요!</p>

        <div class="results-stats-row">
          <div class="stat-pill">
            <div class="stat-num">${totalParticipants}</div>
            <div class="stat-label">함께한 친구</div>
          </div>
          <div class="stat-pill">
            <div class="stat-num">${submittedCount}</div>
            <div class="stat-label">제출 완료</div>
          </div>
          <div class="stat-pill">
            <div class="stat-num">?</div>
            <div class="stat-label">탄생 커플</div>
          </div>
        </div>

        <div class="flex-row-gap" style="justify-content:center;margin-top:8px;">
          ${
            submittedCount < totalParticipants
              ? `<button type="button" class="secondary-btn" id="resultsAutoFillBtn">미제출자 랜덤 채우기</button>`
              : ''
          }
          <button type="button" class="primary-btn" id="revealResultsBtn">매칭 결과 열어보기 ✨</button>
        </div>
      </section>
    `;
  }

  const coupleCardsHtml = matches.length
    ? matches
        .map((m) => {
          const shared = getSharedTags(m.a, m.b);
          const sameArea = isSameArea(m.a, m.b);
          const badgeText = m.isDestiny
            ? '서로 1지망 · 운명 매칭 ✨'
            : `통했어요! (${m.rankA}지망 ↔ ${m.rankB}지망)`;
          return `
            <article class="card couple-card">
              <span class="couple-badge ${m.isDestiny ? 'destiny' : ''}">${badgeText}</span>
              <div class="couple-pair-row">
                <div class="couple-person">
                  <div class="avatar avatar-lg" style="background:${escapeHtml(m.a.color)}">${escapeHtml(getInitial(m.a.name))}</div>
                  <div class="couple-name">${escapeHtml(m.a.name)}</div>
                  <div class="couple-meta">${m.a.age ? `${m.a.age}세` : ''}${m.a.area ? ` · ${escapeHtml(m.a.area)}` : ''}</div>
                </div>
                <div class="couple-heart" aria-hidden="true">♥</div>
                <div class="couple-person">
                  <div class="avatar avatar-lg" style="background:${escapeHtml(m.b.color)}">${escapeHtml(getInitial(m.b.name))}</div>
                  <div class="couple-name">${escapeHtml(m.b.name)}</div>
                  <div class="couple-meta">${m.b.age ? `${m.b.age}세` : ''}${m.b.area ? ` · ${escapeHtml(m.b.area)}` : ''}</div>
                </div>
              </div>
              <div class="couple-note">
                ${
                  sameArea
                    ? `같은 동네(${escapeHtml(m.a.area)})에 살아요! ${shared.length ? `· #${shared.map(escapeHtml).join(' #')}` : '가볍게 커피 한 잔 어때요?'}`
                    : shared.length
                      ? `공통 관심사: ${shared.map((t) => `#${escapeHtml(t)}`).join(' ')} — 애프터 데이트 응원해요!`
                      : '오늘의 기분 좋은 인연이 예쁘게 이어지길 응원해요!'
                }
              </div>
            </article>
          `;
        })
        .join('')
    : `<div class="empty-state" style="grid-column:1/-1">이번에는 서로 엇갈렸네요. 설렘 수첩에서 선택을 바꿔보거나 랜덤 채우기로 다시 확인해 보세요!</div>`;

  return `
    <div class="view-header">
      <div>
        <div class="view-eyebrow-row">
          <span class="view-eyebrow">🎉 매칭 발표</span>
        </div>
        <h1 class="view-title">총 ${matches.length}커플이 서로 통했어요!</h1>
        <p class="view-subtitle">${destinyCount > 0 ? `그중 ${destinyCount}커플은 서로 1지망으로 고른 운명 같은 인연이에요 ♡` : '따뜻한 애프터 인연이 이어지길 바라요!'}</p>
      </div>
      <div class="flex-row-gap">
        <a href="after.html" class="mint-btn small-btn" style="text-decoration:none;">💌 애프터 매칭 · 후기 열기</a>
        <button type="button" class="secondary-btn small-btn" id="copySummaryBtn">결과 복사하기</button>
        <button type="button" class="secondary-btn small-btn" id="hideResultsBtn">다시 가리기</button>
        <button type="button" class="primary-btn small-btn" id="replayConfettiBtn">축하 꽃가루 다시 ✨</button>
      </div>
    </div>

    <div class="couple-grid">
      ${coupleCardsHtml}
    </div>

    <section class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div>
          <h3 class="section-label">🔒 진행자 전용 · 전체 선택 현황</h3>
          <p style="margin:4px 0 0;font-size:0.82rem;color:var(--ink-muted);">참가자들과 화면을 같이 볼 때는 닫아두면 좋아요.</p>
        </div>
        <button type="button" class="secondary-btn small-btn" id="toggleHostMatrixBtn">
          ${state.showHostMatrix ? '현황 숨기기' : '전체 현황 보기'}
        </button>
      </div>
      ${
        state.showHostMatrix
          ? `<div class="schedule-scroll" style="margin-top:16px;">
              <table class="host-matrix-table">
                <thead>
                  <tr>
                    <th>참가자</th>
                    <th>제출 여부</th>
                    <th>마음 선택</th>
                  </tr>
                </thead>
                <tbody>${hostMatrixRows}</tbody>
              </table>
            </div>`
          : ''
      }
    </section>
  `;
}

function bindResultsEvents() {
  document.getElementById('resultsAutoFillBtn')?.addEventListener('click', autoFillDemoPicks);

  document.getElementById('revealResultsBtn')?.addEventListener('click', () => {
    state.resultsRevealed = true;
    saveState();
    render();
    const matches = calculateMatches(state.participants, state.picks || {});
    SoundFX.playMatchFanfare(state.soundEnabled);
    if (matches.length > 0) launchConfetti();
  });

  document.getElementById('hideResultsBtn')?.addEventListener('click', () => {
    state.resultsRevealed = false;
    state.showHostMatrix = false;
    saveState();
    render();
  });

  document.getElementById('replayConfettiBtn')?.addEventListener('click', () => {
    SoundFX.playMatchFanfare(state.soundEnabled);
    launchConfetti();
  });

  document.getElementById('toggleHostMatrixBtn')?.addEventListener('click', () => {
    state.showHostMatrix = !state.showHostMatrix;
    saveState();
    render();
  });

  document.getElementById('copySummaryBtn')?.addEventListener('click', () => {
    const matches = calculateMatches(state.participants, state.picks || {});
    const lines = [
      `[부산 설렘] ${state.event.title} 매칭 결과 💌`,
      `일시·장소: ${state.event.date} · ${state.event.location}`,
      '',
      ...(matches.length
        ? matches.map(
            (m, i) =>
              `${i + 1}. ${m.a.name}(${m.a.area || '부산'}) ♥ ${m.b.name}(${m.b.area || '부산'}) — ${
                m.isDestiny ? '서로 1지망 운명 매칭' : `${m.rankA}지망↔${m.rankB}지망`
              }`
          )
        : ['이번 모임에서는 상호 매칭된 커플이 없었어요.']),
    ];
    const text = lines.join('\n');
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast('결과를 복사했어요! 단톡방에 붙여넣어 보세요.'))
        .catch(() => showToast('복사 권한이 없어 실패했어요.'));
    } else {
      showToast('브라우저에서 클립보드 복사를 지원하지 않아요.');
    }
  });
}

/* ---------- View 4: Event Setup ---------- */

function renderSetupView() {
  const groupA = state.participants.filter((p) => p.group === 'A');
  const groupB = state.participants.filter((p) => p.group === 'B');
  const uneven = groupA.length !== groupB.length;

  const renderRosterItem = (p) => `
    <div class="roster-item">
      <div class="avatar avatar-sm" style="background:${escapeHtml(p.color)}">${escapeHtml(getInitial(p.name))}</div>
      <div class="roster-item-info">
        <div class="roster-item-name-row">
          <span class="roster-item-name">${escapeHtml(p.name)}</span>
          ${p.area ? `<span class="area-chip">📍 ${escapeHtml(p.area)}</span>` : ''}
        </div>
        <div class="roster-item-meta">${p.age ? `${p.age}세` : ''}${p.job ? ` · ${escapeHtml(p.job)}` : ''}${p.tags?.length ? ` · #${p.tags.map(escapeHtml).join(' #')}` : ''}</div>
      </div>
      <div class="roster-item-actions">
        <button type="button" class="chip-btn" data-edit-participant="${p.id}">수정</button>
        <button type="button" class="danger-ghost-btn" data-delete-participant="${p.id}">삭제</button>
      </div>
    </div>
  `;

  return `
    <div class="view-header">
      <div>
        <div class="view-eyebrow-row">
          <span class="view-eyebrow sea">⚙️ 소규모 모임 꾸미기</span>
        </div>
        <h1 class="view-title">모임 & 참가자 설정</h1>
        <p class="view-subtitle">모임 정보나 인원을 바꾸면 중복 없는 로테이션 배정표가 자동으로 새로 짜여요.</p>
      </div>
      <div class="flex-row-gap">
        <button type="button" class="secondary-btn small-btn" id="setupScheduleBtn">시간표 미리보기</button>
        <button type="button" class="primary-btn small-btn" id="regenerateScheduleBtn">순서 다시 섞기</button>
      </div>
    </div>

    <div class="setup-grid">
      <section class="card">
        <h3 class="section-label" style="margin-bottom:14px;">모임 기본 정보</h3>
        <form id="eventSettingsForm" class="form-stack">
          <label class="field">
            <span>모임 이름</span>
            <input type="text" id="evTitle" value="${escapeHtml(state.event.title)}" maxlength="40" required />
          </label>
          <label class="field">
            <span>날짜</span>
            <input type="date" id="evDate" value="${escapeHtml(state.event.date)}" />
          </label>
          <label class="field">
            <span>부산 모임 장소</span>
            <input type="text" id="evLocation" value="${escapeHtml(state.event.location)}" maxlength="40" placeholder="예: 전포 카페거리, 광안리 라운지" />
          </label>
          <div class="form-row-2">
            <label class="field">
              <span>대화 시간 (분)</span>
              <input type="number" id="evRoundMin" min="1" max="60" value="${state.event.roundMinutes}" />
            </label>
            <label class="field">
              <span>자리 이동 (분)</span>
              <input type="number" id="evBreakMin" min="0" max="20" value="${state.event.breakMinutes}" />
            </label>
          </div>
          <label class="field">
            <span>최종 선택 가능 수</span>
            <select id="evMaxPicks">
              <option value="1" ${state.event.maxPicks === 1 ? 'selected' : ''}>1지망만 선택</option>
              <option value="2" ${state.event.maxPicks === 2 ? 'selected' : ''}>최대 2지망까지 선택</option>
              <option value="3" ${state.event.maxPicks === 3 ? 'selected' : ''}>최대 3지망까지 선택</option>
            </select>
          </label>
          <button type="submit" class="primary-btn">설정 저장하기</button>
        </form>
        <div class="small-scale-note">
          💡 <strong>소규모 팁:</strong> 부담 없이 깊은 대화를 나누려면 <strong>3:3 ~ 5:5 (총 6~10명)</strong>, 라운드당 <strong>7~10분</strong> 구성을 추천해요!
        </div>
      </section>

      <section class="card">
        <div class="roster-columns">
          <div class="roster-col">
            <div class="roster-col-header">
              <h3 class="roster-col-title">남자 참가자 <span class="count-badge">${groupA.length}명</span></h3>
              <button type="button" class="secondary-btn small-btn" data-add-group="A">+ 추가</button>
            </div>
            ${groupA.length ? groupA.map(renderRosterItem).join('') : `<div class="empty-state">참가자를 추가해 주세요.</div>`}
          </div>

          <div class="roster-col">
            <div class="roster-col-header">
              <h3 class="roster-col-title">여자 참가자 <span class="count-badge pink">${groupB.length}명</span></h3>
              <button type="button" class="secondary-btn small-btn" data-add-group="B">+ 추가</button>
            </div>
            ${groupB.length ? groupB.map(renderRosterItem).join('') : `<div class="empty-state">참가자를 추가해 주세요.</div>`}
          </div>
        </div>

        ${
          uneven
            ? `<div class="setup-banner">지금은 남자(${groupA.length}명) · 여자(${groupB.length}명) 인원이 조금 달라요. 남는 인원은 매 라운드 <strong>잠깐 쉬어가기 라운지</strong>에 골고루 배정해 드려요!</div>`
            : `<div class="stage-tip-box">
                <span class="stage-bottom-info">현재 <strong>${groupA.length}:${groupB.length} 소규모 모임</strong> · 중복 없이 모두 만나는 <strong>${state.schedule.length}라운드</strong>가 준비돼 있어요!</span>
                <button type="button" class="primary-btn small-btn" data-go-view="stage">진행 무대로 가기</button>
              </div>`
        }
      </section>
    </div>
  `;
}

function bindSetupEvents() {
  document.getElementById('eventSettingsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.event.title = document.getElementById('evTitle').value.trim() || '부산 20대 소규모 소개팅';
    state.event.date = document.getElementById('evDate').value || state.event.date;
    state.event.location = document.getElementById('evLocation').value.trim() || '전포 카페거리 라운지';
    state.event.roundMinutes = Math.max(1, Math.min(60, Number(document.getElementById('evRoundMin').value) || 7));
    state.event.breakMinutes = Math.max(0, Math.min(20, Number(document.getElementById('evBreakMin').value) || 0));
    state.event.maxPicks = Math.max(1, Math.min(3, Number(document.getElementById('evMaxPicks').value) || 2));

    pauseTimer();
    state.timer.phase = 'talk';
    state.timer.remainingSec = getPhaseDurationSec('talk');
    saveState();
    render();
    showToast('모임 설정을 깔끔하게 저장했어요!');
  });

  document.querySelectorAll('[data-add-group]').forEach((btn) => {
    btn.addEventListener('click', () => openParticipantModal(null, btn.dataset.addGroup));
  });

  document.querySelectorAll('[data-edit-participant]').forEach((btn) => {
    btn.addEventListener('click', () => openParticipantModal(btn.dataset.editParticipant));
  });

  document.querySelectorAll('[data-delete-participant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteParticipant;
      const target = getPerson(id);
      if (!target) return;
      state.participants = state.participants.filter((p) => p.id !== id);
      delete state.picks?.[id];
      delete state.submitted?.[id];
      Object.keys(state.picks || {}).forEach((k) => {
        state.picks[k] = state.picks[k].filter((x) => x !== id);
      });
      rebuildSchedule(false);
      saveState();
      render();
      showToast(`${target.name}님을 명단에서 뺐어요.`);
    });
  });

  document.getElementById('regenerateScheduleBtn')?.addEventListener('click', () => {
    rebuildSchedule(true);
    saveState();
    render();
    showToast('참가자 순서를 섞어서 새 테이블을 배정했어요!');
  });

  document.getElementById('setupScheduleBtn')?.addEventListener('click', openScheduleModal);

  document.querySelectorAll('[data-go-view]').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.goView));
  });
}

function rebuildSchedule(shuffle = false) {
  if (shuffle) {
    const shuffleArr = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };
    const a = shuffleArr(state.participants.filter((p) => p.group === 'A'));
    const b = shuffleArr(state.participants.filter((p) => p.group === 'B'));
    state.participants = [...a, ...b];
  }
  state.schedule = generateRotationSchedule(state.participants);
  state.currentRound = 0;
  pauseTimer();
  state.timer.phase = 'talk';
  state.timer.remainingSec = getPhaseDurationSec('talk');
}

/* ---------- Modals ---------- */

function renderColorSwatches() {
  const wrap = document.getElementById('pColorSwatches');
  if (!wrap) return;
  wrap.innerHTML = AVATAR_COLORS.map(
    (c) => `
      <button type="button" class="color-swatch ${selectedAvatarColor === c ? 'selected' : ''}" data-color="${c}" style="background:${c}" aria-label="컬러 선택"></button>
    `
  ).join('');
  wrap.querySelectorAll('[data-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedAvatarColor = btn.dataset.color;
      renderColorSwatches();
    });
  });
}

function openParticipantModal(editId = null, defaultGroup = 'A') {
  const modal = document.getElementById('participantModal');
  const title = document.getElementById('participantModalTitle');
  const existing = editId ? getPerson(editId) : null;

  document.getElementById('editParticipantId').value = existing ? existing.id : '';
  document.getElementById('pName').value = existing ? existing.name : '';
  document.getElementById('pGroup').value = existing ? existing.group : defaultGroup;
  document.getElementById('pAge').value = existing?.age || '';
  document.getElementById('pArea').value = existing?.area || '';
  document.getElementById('pJob').value = existing?.job || '';
  document.getElementById('pBio').value = existing?.bio || '';
  document.getElementById('pTags').value = existing?.tags?.join(', ') || '';
  selectedAvatarColor = existing?.color || AVATAR_COLORS[state.participants.length % AVATAR_COLORS.length];

  title.textContent = existing ? '참가자 정보 수정' : '새 참가자 등록';
  renderColorSwatches();
  modal.classList.remove('hidden');
  setTimeout(() => document.getElementById('pName')?.focus(), 40);
}

function closeModal(modalId) {
  document.getElementById(modalId)?.classList.add('hidden');
}

function openScheduleModal() {
  const modal = document.getElementById('scheduleModal');
  const body = document.getElementById('scheduleModalBody');
  if (!modal || !body) return;

  if (state.schedule.length === 0) {
    body.innerHTML = `<div class="empty-state">표시할 로테이션 일정이 없어요. 남자·여자 그룹에 참가자를 등록해 주세요!</div>`;
  } else {
    const groupA = state.participants.filter((p) => p.group === 'A');
    const groupB = state.participants.filter((p) => p.group === 'B');
    const rowGroup = groupA.length >= groupB.length ? groupA : groupB;

    const headerCols = state.schedule
      .map(
        (r, idx) => `<th class="${idx === state.currentRound ? 'current-round-col' : ''}">${r.round}라운드</th>`
      )
      .join('');

    const rowsHtml = rowGroup
      .map((person) => {
        const cells = state.schedule
          .map((r, idx) => {
            const pair = r.pairs.find((pr) => pr.aId === person.id || pr.bId === person.id);
            const cls = idx === state.currentRound ? 'current-round-col' : '';
            if (!pair) {
              return `<td class="${cls}" style="color:var(--ink-muted)">쉬어가기</td>`;
            }
            const partnerId = pair.aId === person.id ? pair.bId : pair.aId;
            const partner = getPerson(partnerId);
            return `<td class="${cls}"><strong>${escapeHtml(partner?.name || '-')}</strong><div style="font-size:0.72rem;color:var(--ink-muted)">TABLE ${pair.table}</div></td>`;
          })
          .join('');
        return `<tr><td class="row-label">${escapeHtml(person.name)}${person.area ? ` · ${escapeHtml(person.area)}` : ''}</td>${cells}</tr>`;
      })
      .join('');

    body.innerHTML = `
      <div class="schedule-scroll">
        <table class="schedule-table">
          <thead>
            <tr>
              <th>참가자 \\ 라운드</th>
              ${headerCols}
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>
    `;
  }

  modal.classList.remove('hidden');
}

/* ---------- Bootstrap Global Events ---------- */

function initGlobalEvents() {
  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  document.getElementById('brandHomeBtn')?.addEventListener('click', () => setView('stage'));

  document.getElementById('soundToggleBtn')?.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    saveState();
    updateHeader();
    showToast(state.soundEnabled ? '알림음을 켰어요.' : '알림음을 껐어요.');
  });

  document.getElementById('resetDemoBtn')?.addEventListener('click', () => {
    if (!window.confirm('모든 참가자, 메모, 선택 내역을 초기 샘플 데이터로 되돌릴까요?')) return;
    pauseTimer();
    localStorage.removeItem(STORAGE_KEY);
    state = createDefaultState();
    saveState();
    render();
    showToast('부산 3:3 샘플 데이터로 초기화했어요!');
  });

  document.getElementById('openScheduleModalBtn')?.addEventListener('click', openScheduleModal);

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.classList.add('hidden'));
    }
  });

  document.getElementById('participantForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('editParticipantId').value;
    const name = document.getElementById('pName').value.trim();
    const group = document.getElementById('pGroup').value;
    const ageVal = Number(document.getElementById('pAge').value);
    const area = document.getElementById('pArea').value.trim();
    const job = document.getElementById('pJob').value.trim();
    const bio = document.getElementById('pBio').value.trim();
    const tags = document
      .getElementById('pTags')
      .value.split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 3);

    if (!name) return;

    if (editId) {
      const idx = state.participants.findIndex((p) => p.id === editId);
      if (idx !== -1) {
        const oldGroup = state.participants[idx].group;
        state.participants[idx] = {
          ...state.participants[idx],
          name,
          group,
          age: ageVal || null,
          area,
          job,
          bio,
          tags,
          color: selectedAvatarColor,
        };
        if (oldGroup !== group) {
          rebuildSchedule(false);
        }
        showToast(`${name}님 정보를 수정했어요.`);
      }
    } else {
      state.participants.push({
        id: `p_${Date.now()}`,
        group,
        name,
        age: ageVal || null,
        area,
        job,
        bio,
        tags,
        color: selectedAvatarColor,
      });
      rebuildSchedule(false);
      showToast(`${name}님을 모임에 초대했어요!`);
    }

    closeModal('participantModal');
    saveState();
    render();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initGlobalEvents();
  render();
});
