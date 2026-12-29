/* 부산 설렘 랜딩 페이지 인터랙션 */

function getLandingSessions() {
  return SeollemStore.getSessions().map((s) => {
    const c = SeollemStore.getSessionCounts(s.id);
    const cap = Number(s.capacityPerGender) || 3;
    const remM = Math.max(0, cap - c.maleConfirmed);
    const remF = Math.max(0, cap - c.femaleConfirmed);
    return {
      ...s,
      scale: `남 ${cap} : 여 ${cap}`,
      status: !s.open
        ? '모집 마감'
        : remM === 0 && remF === 0
          ? '대기 접수'
          : `남 ${remM} · 여 ${remF} 남음`,
      price: Number(s.price).toLocaleString(),
    };
  });
}

const TEASER_TOPICS = [
  {
    category: '부산 토크',
    text: '부산에서 제일 좋아하는 나만의 최애 데이트 코스는 어디예요? (광안리·전포·해운대 등)',
  },
  {
    category: '밸런스게임',
    text: '기장 바다 드라이브 vs 광안리 노을 산책, 오늘 당장 가고 싶은 쪽은 어디예요?',
  },
  {
    category: '부산 토크',
    text: '전포나 서면에서 친구한테 꼭 데려가고 싶은 찐 카페·맛집 하나만 추천해 주세요!',
  },
  {
    category: '연애관',
    text: '첫 데이트로 제일 설레는 코스는 어떤 느낌이에요? 같이 상상해 볼까요?',
  },
  {
    category: '밸런스게임',
    text: '부산 소울푸드 토크: 돼지국밥 정구지 듬뿍 vs 밀면은 역시 비빔밀면?',
  },
  {
    category: '가볍게',
    text: '이번 주말에 딱 하루 자유시간이 생기면, 부산 어디서 뭐 하고 싶으세요?',
  },
];

let activeFilter = '전체';
let teaserIdx = 0;
let selectedTags = new Set();

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

/* ---------- Header Scroll ---------- */

function initHeaderScroll() {
  const header = document.getElementById('siteHeader');
  if (!header) return;
  const onScroll = () => {
    header.classList.toggle('scrolled', window.scrollY > 18);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

/* ---------- Scroll Reveal ---------- */

function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('visible'));
    return;
  }
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => obs.observe(el));
}

/* ---------- Icebreaker Teaser ---------- */

function initTeaser() {
  const btn = document.getElementById('drawTeaserBtn');
  const card = document.getElementById('teaserCard');
  const tag = document.getElementById('teaserTag');
  const text = document.getElementById('teaserText');
  const idxEl = document.getElementById('teaserIndex');
  if (!btn || !card) return;

  btn.addEventListener('click', () => {
    teaserIdx = (teaserIdx + 1) % TEASER_TOPICS.length;
    const item = TEASER_TOPICS[teaserIdx];
    tag.textContent = item.category;
    text.textContent = item.text;
    idxEl.textContent = `${String(teaserIdx + 1).padStart(2, '0')} / ${String(TEASER_TOPICS.length).padStart(2, '0')}`;
    card.classList.remove('flip');
    void card.offsetWidth;
    card.classList.add('flip');
  });
}

/* ---------- Sessions Grid & Filter ---------- */

function renderSessions() {
  const grid = document.getElementById('sessionsGrid');
  if (!grid) return;

  const sessions = getLandingSessions();
  const list = activeFilter === '전체'
    ? sessions
    : sessions.filter((s) => s.areaGroup === activeFilter);

  grid.innerHTML = list
    .map(
      (s) => `
      <article class="session-card">
        <div class="session-top-row">
          <span class="session-area">📍 ${escapeHtml(s.areaGroup)}</span>
          <span class="session-status">${escapeHtml(s.status)}</span>
        </div>
        <h3>${escapeHtml(s.title)}</h3>
        <div class="session-meta-list">
          <span>🗓 ${escapeHtml(s.dateLabel)}</span>
          <span>☕ ${escapeHtml(s.venue)}</span>
          <span>👥 ${escapeHtml(s.scale)} · ${escapeHtml(s.ageRange)}</span>
        </div>
        <div class="session-tags">
          ${s.tags.map((t) => `<span class="session-tag">${escapeHtml(t)}</span>`).join('')}
        </div>
        <div class="session-cost-box">
          <div class="session-cost-row"><span class="cost-pill inc">포함</span><span>${escapeHtml(s.included)}</span></div>
          <div class="session-cost-row"><span class="cost-pill exc">별도</span><span>${escapeHtml(s.excluded)}</span></div>
        </div>
        <div class="session-foot">
          <div class="session-price">${escapeHtml(s.price)}원 <span>/ 음료 포함</span></div>
          <button type="button" class="primary-btn small-btn" data-select-session="${s.id}">
            신청하기
          </button>
        </div>
      </article>
    `
    )
    .join('');

  grid.querySelectorAll('[data-select-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const select = document.getElementById('applySession');
      if (select) select.value = btn.dataset.selectSession;
      showApplicationForm();
      document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' });
      const chosen = getLandingSessions().find((s) => s.id === btn.dataset.selectSession);
      if (chosen) showToast(`'${chosen.title}' 일정이 선택됐어요!`);
    });
  });
}

function initSessionFilters() {
  const select = document.getElementById('applySession');
  if (select) {
    select.innerHTML = getLandingSessions().map(
      (s) => `<option value="${s.id}">${escapeHtml(s.title)} (${escapeHtml(s.dateLabel)})</option>`
    ).join('');
  }

  document.querySelectorAll('[data-area-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.areaFilter;
      document.querySelectorAll('[data-area-filter]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
      renderSessions();
    });
  });

  renderSessions();
}

/* ---------- Applications Storage ---------- */

function loadApplications() {
  return SeollemStore.getApplications();
}

function saveApplications(list) {
  SeollemStore.saveApplications(list);
}

function renderSavedApplications() {
  const box = document.getElementById('savedAppsBox');
  const countEl = document.getElementById('savedAppsCount');
  const listEl = document.getElementById('savedAppsList');
  if (!box || !countEl || !listEl) return;

  const apps = loadApplications();
  box.classList.toggle('hidden', apps.length === 0);
  countEl.textContent = apps.length;

  listEl.innerHTML = apps
    .slice(0, 5)
    .map((app) => {
      const session = getLandingSessions().find((s) => s.id === app.sessionId);
      const st = SeollemStore.getStatusMeta(app.status);
      return `
        <li class="saved-app-item">
          <div>
            <strong>${escapeHtml(app.name)}</strong> (${escapeHtml(app.gender)} · ${escapeHtml(app.age)}세 · ${escapeHtml(app.area)})
            <div style="color:var(--ink-muted);font-size:0.76rem;">${escapeHtml(session?.title || '소규모 모임')} · ${st.label}</div>
          </div>
          <button type="button" class="mini-text-btn" data-remove-app="${escapeHtml(app.id)}">취소</button>
        </li>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-remove-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = loadApplications().filter((a) => a.id !== btn.dataset.removeApp);
      saveApplications(next);
      renderSavedApplications();
      showToast('신청 내역을 취소했어요.');
    });
  });
}

function showApplicationForm() {
  document.getElementById('applyForm')?.classList.remove('hidden');
  document.getElementById('applySuccess')?.classList.add('hidden');
}

function initApplyForm() {
  document.querySelectorAll('.interest-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const tag = chip.dataset.tag;
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        chip.classList.remove('active');
      } else {
        if (selectedTags.size >= 3) {
          showToast('관심사는 최대 3개까지 고를 수 있어요!');
          return;
        }
        selectedTags.add(tag);
        chip.classList.add('active');
      }
    });
  });

  document.getElementById('applyForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const sessionId = document.getElementById('applySession').value;
    const name = document.getElementById('applyName').value.trim();
    const gender = document.getElementById('applyGender').value;
    const age = Number(document.getElementById('applyAge').value);
    const area = document.getElementById('applyArea').value.trim();
    const job = document.getElementById('applyJob').value.trim();
    const contact = document.getElementById('applyContact').value.trim();
    const bio = document.getElementById('applyBio').value.trim();

    if (!name || !area || !contact) return;

    const app = SeollemStore.addApplication({
      sessionId,
      name,
      gender,
      age,
      area,
      job,
      contact,
      tags: [...selectedTags],
      bio,
    });
    renderSavedApplications();

    const session = getLandingSessions().find((s) => s.id === sessionId);
    const desc = document.getElementById('applySuccessDesc');
    if (desc) {
      desc.textContent = `${name}님(${area})의 '${session?.title || '소규모 모임'}' 신청이 저장됐어요. 신청자 페이지나 관리자 페이지에서 바로 확인할 수 있어요!`;
    }

    document.getElementById('applyForm').classList.add('hidden');
    document.getElementById('applySuccess').classList.remove('hidden');
    showToast(`${name}님, 설레는 자리 신청이 완료됐어요 ♡`);
  });

  document.getElementById('applyAgainBtn')?.addEventListener('click', () => {
    document.getElementById('applyForm')?.reset();
    selectedTags.clear();
    document.querySelectorAll('.interest-chip').forEach((c) => c.classList.remove('active'));
    showApplicationForm();
  });

  document.getElementById('clearAppsBtn')?.addEventListener('click', () => {
    if (!window.confirm('저장된 데모 신청 내역을 모두 비울까요?')) return;
    saveApplications([]);
    renderSavedApplications();
    showToast('신청 내역을 비웠어요.');
  });

  renderSavedApplications();
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initReveal();
  initTeaser();
  initSessionFilters();
  initApplyForm();
});
