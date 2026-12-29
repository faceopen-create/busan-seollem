/* 부산 설렘 — 신청자 포털 로직 */

const { escapeHtml, showToast, getSessions, getApplications, addApplication, updateApplication, getSessionCounts, getStatusMeta } = SeollemStore;

let selectedSessionId = null;
let selectedTags = new Set();
let lastLookupQuery = '';

function switchTab(tabName) {
  document.querySelectorAll('.seg-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });
  document.getElementById('tab-new')?.classList.toggle('hidden', tabName !== 'new');
  document.getElementById('tab-lookup')?.classList.toggle('hidden', tabName !== 'lookup');
  if (tabName === 'lookup') {
    renderLookupResults(lastLookupQuery);
  } else {
    renderSessionPicker();
  }
}

function renderSessionPicker() {
  const listEl = document.getElementById('pickSessionList');
  const banner = document.getElementById('selectedSessionBanner');
  const hiddenId = document.getElementById('apSessionId');
  if (!listEl) return;

  const sessions = getSessions();
  if (!sessions.length) {
    listEl.innerHTML = `<div class="empty-state">현재 열려 있는 모임이 없어요.</div>`;
    return;
  }

  if (!selectedSessionId || !sessions.some((s) => s.id === selectedSessionId)) {
    const firstOpen = sessions.find((s) => s.open);
    selectedSessionId = (firstOpen || sessions[0]).id;
  }

  listEl.innerHTML = sessions
    .map((s) => {
      const c = getSessionCounts(s.id);
      const cap = Number(s.capacityPerGender) || 3;
      const malePct = Math.min(100, Math.round((c.maleConfirmed / cap) * 100));
      const femalePct = Math.min(100, Math.round((c.femaleConfirmed / cap) * 100));
      const isSelected = s.id === selectedSessionId;
      return `
        <button type="button" class="pick-session-card ${isSelected ? 'selected' : ''} ${s.open ? '' : 'closed'}" data-pick-session="${s.id}">
          <div class="psc-top">
            <span class="area-chip">📍 ${escapeHtml(s.areaGroup)}</span>
            <span class="status-badge ${s.open ? 'confirmed' : 'canceled'}">${s.open ? '모집 중' : '마감'}</span>
          </div>
          <h3 class="psc-title">${escapeHtml(s.title)}</h3>
          <div class="psc-meta">🗓 ${escapeHtml(s.dateLabel)} · ${escapeHtml(s.ageRange)}</div>
          <div class="psc-meta">☕ ${escapeHtml(s.venue)} · ${Number(s.price).toLocaleString()}원</div>
          <div class="cost-breakdown">
            <div class="cost-row"><span class="cost-label inc">포함</span><span>${escapeHtml(s.included)}</span></div>
            <div class="cost-row"><span class="cost-label exc">별도</span><span>${escapeHtml(s.excluded)}</span></div>
          </div>
          <div class="seat-bars">
            <div class="seat-mini">
              <div class="seat-mini-top"><span>남자 확정</span><span>${c.maleConfirmed}/${cap}</span></div>
              <div class="mini-track"><div class="mini-fill" style="width:${malePct}%"></div></div>
            </div>
            <div class="seat-mini">
              <div class="seat-mini-top"><span>여자 확정</span><span>${c.femaleConfirmed}/${cap}</span></div>
              <div class="mini-track"><div class="mini-fill female" style="width:${femalePct}%"></div></div>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-pick-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedSessionId = btn.dataset.pickSession;
      renderSessionPicker();
    });
  });

  const current = sessions.find((s) => s.id === selectedSessionId);
  if (current && hiddenId && banner) {
    hiddenId.value = current.id;
    banner.innerHTML = current.open
      ? `선택한 모임: <strong>${escapeHtml(current.title)}</strong> (${escapeHtml(current.dateLabel)})
         <div class="banner-cost-meta">
           <span><strong>포함:</strong> ${escapeHtml(current.included)}</span>
           <span><strong>별도:</strong> ${escapeHtml(current.excluded)}</span>
         </div>`
      : `<strong>${escapeHtml(current.title)}</strong>은(는) 현재 마감된 회차예요. 대기 접수로 신청됩니다.`;
  }
}

function renderLookupResults(query = '') {
  const wrap = document.getElementById('lookupResults');
  if (!wrap) return;

  const q = query.trim().toLowerCase();
  const sessions = getSessions();
  const allApps = getApplications();
  const matches = q
    ? allApps.filter(
        (a) =>
          (a.name || '').toLowerCase().includes(q) ||
          (a.contact || '').toLowerCase().includes(q) ||
          (a.area || '').toLowerCase().includes(q)
      )
    : allApps;

  if (!matches.length) {
    wrap.innerHTML = `<div class="empty-state">조건에 맞는 신청 내역을 찾지 못했어요. 이름이나 연락처를 다시 확인해 주세요!</div>`;
    return;
  }

  wrap.innerHTML = matches
    .map((app) => {
      const session = sessions.find((s) => s.id === app.sessionId);
      const st = getStatusMeta(app.status);
      const isConfirmed = app.status === 'confirmed';
      const isCanceled = app.status === 'canceled';

      const step1 = isCanceled ? 'cancel' : 'done';
      const step2 = isConfirmed ? 'done' : isCanceled ? 'cancel' : 'current';
      const step3 = isConfirmed ? 'done' : '';

      return `
        <article class="ticket-card">
          <div class="ticket-top ${isConfirmed ? 'confirmed' : ''}">
            <div class="ticket-top-row">
              <span class="status-badge ${st.cls}">${st.label}</span>
              <span style="font-size:0.75rem;color:var(--ink-muted);font-weight:600;">${escapeHtml(app.area)} · ${escapeHtml(app.age)}세</span>
            </div>
            <h3 class="ticket-title">${escapeHtml(session?.title || '소규모 로테이션 모임')}</h3>
            <div class="ticket-meta">🗓 ${escapeHtml(session?.dateLabel || '일정 안내 예정')} · ${escapeHtml(session?.venue || '부산 라운지')}</div>
          </div>

          <div class="ticket-body">
            <div class="timeline" aria-label="진행 단계">
              <div class="tl-step ${step1}">1. 신청 접수</div>
              <div class="tl-step ${step2}">${isCanceled ? '보류/취소' : '2. 운영진 검토'}</div>
              <div class="tl-step ${step3}">3. 참가 확정</div>
            </div>

            <div class="ticket-info-box">
              <div><strong>${escapeHtml(app.name)}</strong> (${escapeHtml(app.gender)}${app.job ? ` · ${escapeHtml(app.job)}` : ''})</div>
              <div style="color:var(--ink-secondary)">연락처: ${escapeHtml(app.contact)}</div>
              ${app.tags?.length ? `<div style="color:var(--accent);font-weight:600;">${app.tags.map((t) => `#${escapeHtml(t.replace(/^#/, ''))}`).join(' ')}</div>` : ''}
              ${app.bio ? `<div style="color:var(--ink-secondary);margin-top:2px;">“${escapeHtml(app.bio)}”</div>` : ''}
            </div>

            ${
              session
                ? `<div class="cost-breakdown">
                    <div class="cost-row"><span class="cost-label inc">포함</span><span>${escapeHtml(session.included)}</span></div>
                    <div class="cost-row"><span class="cost-label exc">별도</span><span>${escapeHtml(session.excluded)}</span></div>
                  </div>`
                : ''
            }

            ${
              isConfirmed
                ? `<div class="ticket-note">
                    🎫 <strong>참가 확정 티켓 안내</strong><br />
                    시작 10분 전까지 <strong>${escapeHtml(session?.venue || '장소')}</strong>으로 편하게 와주세요! 당일 진행 앱으로 1:1 매칭이 진행됩니다.
                  </div>`
                : app.adminNote
                  ? `<div class="ticket-note">운영진 메모: ${escapeHtml(app.adminNote)}</div>`
                  : ''
            }

            <div class="ticket-actions">
              ${
                !isCanceled
                  ? `<button type="button" class="secondary-btn xs-btn" data-edit-app="${app.id}">정보 수정</button>
                     <button type="button" class="danger-btn xs-btn" data-cancel-app="${app.id}">신청 취소</button>`
                  : `<button type="button" class="secondary-btn xs-btn" data-restore-app="${app.id}">다시 신청하기</button>`
              }
              ${
                isConfirmed
                  ? `<a href="index.html" class="primary-btn xs-btn">진행 앱 열기</a>`
                  : ''
              }
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  wrap.querySelectorAll('[data-edit-app]').forEach((btn) => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.editApp));
  });

  wrap.querySelectorAll('[data-cancel-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!window.confirm('이 모임 신청을 취소 상태로 바꿀까요?')) return;
      updateApplication(btn.dataset.cancelApp, { status: 'canceled' });
      renderLookupResults(lastLookupQuery);
      renderSessionPicker();
      showToast('신청이 취소 상태로 변경됐어요.');
    });
  });

  wrap.querySelectorAll('[data-restore-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateApplication(btn.dataset.restoreApp, { status: 'pending' });
      renderLookupResults(lastLookupQuery);
      showToast('다시 검토 대기 상태로 접수했어요!');
    });
  });
}

function openEditModal(id) {
  const app = getApplications().find((a) => a.id === id);
  if (!app) return;
  document.getElementById('editAppId').value = app.id;
  document.getElementById('editAppName').value = app.name || '';
  document.getElementById('editAppArea').value = app.area || '';
  document.getElementById('editAppJob').value = app.job || '';
  document.getElementById('editAppContact').value = app.contact || '';
  document.getElementById('editAppBio').value = app.bio || '';
  document.getElementById('editAppModal').classList.remove('hidden');
}

function initEvents() {
  document.querySelectorAll('.seg-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('#apTagChips .toggle-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const tag = chip.dataset.tag;
      if (selectedTags.has(tag)) {
        selectedTags.delete(tag);
        chip.classList.remove('active');
      } else {
        if (selectedTags.size >= 3) {
          showToast('관심사는 최대 3개까지 선택할 수 있어요.');
          return;
        }
        selectedTags.add(tag);
        chip.classList.add('active');
      }
    });
  });

  document.getElementById('portalApplyForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const record = addApplication({
      sessionId: document.getElementById('apSessionId').value,
      name: document.getElementById('apName').value.trim(),
      gender: document.getElementById('apGender').value,
      age: Number(document.getElementById('apAge').value),
      area: document.getElementById('apArea').value.trim(),
      job: document.getElementById('apJob').value.trim(),
      contact: document.getElementById('apContact').value.trim(),
      tags: [...selectedTags],
      bio: document.getElementById('apBio').value.trim(),
    });

    e.target.reset();
    selectedTags.clear();
    document.querySelectorAll('#apTagChips .toggle-chip').forEach((c) => c.classList.remove('active'));
    lastLookupQuery = record.name;
    const input = document.getElementById('lookupQuery');
    if (input) input.value = record.name;
    showToast(`${record.name}님의 신청이 접수됐어요! 바로 상태를 확인해 보세요.`);
    switchTab('lookup');
  });

  document.getElementById('lookupForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    lastLookupQuery = document.getElementById('lookupQuery').value.trim();
    renderLookupResults(lastLookupQuery);
  });

  document.getElementById('showAllMineBtn')?.addEventListener('click', () => {
    lastLookupQuery = '';
    document.getElementById('lookupQuery').value = '';
    renderLookupResults('');
  });

  document.querySelectorAll('[data-quick-lookup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      lastLookupQuery = btn.dataset.quickLookup;
      document.getElementById('lookupQuery').value = lastLookupQuery;
      renderLookupResults(lastLookupQuery);
    });
  });

  document.getElementById('editAppForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('editAppId').value;
    updateApplication(id, {
      name: document.getElementById('editAppName').value.trim(),
      area: document.getElementById('editAppArea').value.trim(),
      job: document.getElementById('editAppJob').value.trim(),
      contact: document.getElementById('editAppContact').value.trim(),
      bio: document.getElementById('editAppBio').value.trim(),
    });
    document.getElementById('editAppModal').classList.add('hidden');
    renderLookupResults(lastLookupQuery);
    showToast('신청 정보를 수정했어요!');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.dataset.closeModal)?.classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal-backdrop').forEach((bd) => {
    bd.addEventListener('click', (e) => {
      if (e.target === bd) bd.classList.add('hidden');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initEvents();
  renderSessionPicker();
  if (window.location.hash === '#lookup') {
    switchTab('lookup');
  }
});
