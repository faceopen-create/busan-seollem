/* 부산 설렘 — 관리자 대시보드 로직 */

const {
  escapeHtml,
  showToast,
  formatDateLabel,
  getSessions,
  saveSessions,
  getBizInfo,
  saveBizInfo,
  getApplications,
  updateApplication,
  deleteApplication,
  resetDemoData,
  getSessionCounts,
  getStatusMeta,
  exportSessionToRotationApp,
  getRotationSummary,
} = SeollemStore;

const ADMIN_PASSCODE = '2143';
const ADMIN_AUTH_KEY = 'busan_seollem_admin_unlocked_v1';

let activeAdminTab = 'applicants';

function isAdminUnlocked() {
  try {
    return sessionStorage.getItem(ADMIN_AUTH_KEY) === '1';
  } catch {
    return false;
  }
}

function setAdminUnlocked(val) {
  try {
    if (val) sessionStorage.setItem(ADMIN_AUTH_KEY, '1');
    else sessionStorage.removeItem(ADMIN_AUTH_KEY);
  } catch {
    // ignore
  }
}

function applyLockUI(unlocked) {
  const overlay = document.getElementById('adminLockOverlay');
  const shell = document.getElementById('adminShell');
  const input = document.getElementById('adminPinInput');
  const err = document.getElementById('adminLockError');
  overlay?.classList.toggle('hidden', unlocked);
  shell?.classList.toggle('hidden', !unlocked);
  if (unlocked) {
    renderAll();
  } else {
    if (err) err.classList.add('hidden');
    if (input) {
      input.value = '';
      setTimeout(() => input.focus(), 50);
    }
  }
}

function initAdminLock() {
  document.getElementById('adminUnlockForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('adminPinInput');
    const err = document.getElementById('adminLockError');
    const card = document.querySelector('.lock-card');
    const entered = (input?.value || '').trim();

    if (entered === ADMIN_PASSCODE) {
      setAdminUnlocked(true);
      if (err) err.classList.add('hidden');
      applyLockUI(true);
      showToast('관리자 화면이 열렸어요.');
    } else {
      if (err) err.classList.remove('hidden');
      if (card) {
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
      }
      if (input) {
        input.value = '';
        input.focus();
      }
    }
  });

  document.getElementById('adminLockBtn')?.addEventListener('click', () => {
    setAdminUnlocked(false);
    applyLockUI(false);
    showToast('관리자 화면을 잠갔어요.');
  });

  applyLockUI(isAdminUnlocked());
}

function switchAdminTab(tabName) {
  activeAdminTab = tabName;
  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.adminTab === tabName);
  });
  document.getElementById('admin-applicants')?.classList.toggle('hidden', tabName !== 'applicants');
  document.getElementById('admin-sessions')?.classList.toggle('hidden', tabName !== 'sessions');
  document.getElementById('admin-sync')?.classList.toggle('hidden', tabName !== 'sync');
  document.getElementById('admin-biz')?.classList.toggle('hidden', tabName !== 'biz');
  renderAll();
}

function renderKPIs() {
  const wrap = document.getElementById('kpiGrid');
  if (!wrap) return;
  const apps = getApplications();
  const sessions = getSessions();
  const pending = apps.filter((a) => a.status === 'pending').length;
  const paymentWait = apps.filter((a) => a.status === 'payment_wait').length;
  const confirmed = apps.filter((a) => a.status === 'confirmed');
  const maleConfirmed = confirmed.filter((a) => a.gender === '남자').length;
  const femaleConfirmed = confirmed.filter((a) => a.gender === '여자').length;
  const openSessions = sessions.filter((s) => s.open).length;

  wrap.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">전체 신청</div>
      <div class="kpi-value">${apps.length}</div>
      <div class="kpi-sub">모집 중 ${openSessions}/${sessions.length}회차</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">검토 대기</div>
      <div class="kpi-value" style="color:var(--amber)">${pending}</div>
      <div class="kpi-sub">1차 검토 필요</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">입금 대기</div>
      <div class="kpi-value" style="color:var(--sea)">${paymentWait}</div>
      <div class="kpi-sub">입금 확인 후 확정</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">참가 확정</div>
      <div class="kpi-value" style="color:var(--mint)">${confirmed.length}</div>
      <div class="kpi-sub">남 ${maleConfirmed}명 · 여 ${femaleConfirmed}명</div>
    </div>
  `;
}

function populateSessionFilter() {
  const select = document.getElementById('filterSession');
  if (!select) return;
  const prev = select.value || 'all';
  const sessions = getSessions();
  select.innerHTML =
    `<option value="all">전체 회차</option>` +
    sessions.map((s) => `<option value="${s.id}">${escapeHtml(s.title)}</option>`).join('');
  if ([...select.options].some((o) => o.value === prev)) select.value = prev;
}

function getFilteredApplicants() {
  const sesVal = document.getElementById('filterSession')?.value || 'all';
  const stVal = document.getElementById('filterStatus')?.value || 'all';
  const gdVal = document.getElementById('filterGender')?.value || 'all';
  const q = (document.getElementById('filterSearch')?.value || '').trim().toLowerCase();

  return getApplications().filter((a) => {
    if (sesVal !== 'all' && a.sessionId !== sesVal) return false;
    if (stVal !== 'all' && a.status !== stVal) return false;
    if (gdVal !== 'all' && a.gender !== gdVal) return false;
    if (q) {
      const hay = `${a.name} ${a.area} ${a.contact} ${a.job}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderApplicantsTable() {
  const tbody = document.getElementById('applicantsTbody');
  const countLabel = document.getElementById('filteredCountLabel');
  if (!tbody) return;

  const sessions = getSessions();
  const bySesId = Object.fromEntries(sessions.map((s) => [s.id, s]));
  const rows = getFilteredApplicants();

  if (countLabel) countLabel.textContent = `${rows.length}명 표시 중`;

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--ink-muted);padding:32px;">조건에 맞는 신청자가 없어요.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((a) => {
      const ses = bySesId[a.sessionId];
      const st = getStatusMeta(a.status);
      const isMale = a.gender === '남자';
      return `
        <tr>
          <td>
            <div class="applicant-cell">
              <div class="applicant-name-row">
                <strong>${escapeHtml(a.name)}</strong>
                <span class="gender-chip ${isMale ? 'male' : 'female'}">${escapeHtml(a.gender)} · ${escapeHtml(a.age)}세</span>
                <span class="area-chip">${escapeHtml(a.area)}</span>
              </div>
              <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(a.job || '직업 미입력')}</span>
            </div>
          </td>
          <td>
            <div style="font-weight:600;font-size:0.82rem;">${escapeHtml(ses?.title || '삭제된 회차')}</div>
            <div style="font-size:0.75rem;color:var(--ink-muted);">${escapeHtml(ses?.dateLabel || '')}</div>
          </td>
          <td style="font-size:0.82rem;white-space:nowrap;">${escapeHtml(a.contact)}</td>
          <td style="max-width:230px;">
            ${a.tags?.length ? `<div style="font-size:0.76rem;color:var(--accent);font-weight:600;">${a.tags.map((t) => `#${escapeHtml(t.replace(/^#/, ''))}`).join(' ')}</div>` : ''}
            <div style="font-size:0.78rem;color:var(--ink-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(a.bio || '')}">${escapeHtml(a.bio || '-')}</div>
          </td>
          <td><span class="status-badge ${st.cls}">${st.label}</span></td>
          <td style="max-width:150px;font-size:0.78rem;color:var(--ink-secondary);">${escapeHtml(a.adminNote || '-')}</td>
          <td>
            <div class="row-actions">
              ${
                a.status === 'pending'
                  ? `<button type="button" class="sea-btn xs-btn" data-set-status="${a.id}" data-next="payment_wait">입금대기</button>`
                  : a.status === 'payment_wait'
                    ? `<button type="button" class="mint-btn xs-btn" data-set-status="${a.id}" data-next="confirmed">입금확인</button>`
                    : a.status !== 'confirmed'
                      ? `<button type="button" class="mint-btn xs-btn" data-set-status="${a.id}" data-next="confirmed">확정</button>`
                      : `<button type="button" class="secondary-btn xs-btn" data-set-status="${a.id}" data-next="pending">대기</button>`
              }
              <button type="button" class="secondary-btn xs-btn" data-open-note="${a.id}">상세</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-set-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.setStatus;
      const next = btn.dataset.next;
      const updated = updateApplication(id, { status: next });
      renderAll();
      if (updated) {
        showToast(`${updated.name}님을 '${getStatusMeta(next).label}' 상태로 바꿨어요.`);
      }
    });
  });

  tbody.querySelectorAll('[data-open-note]').forEach((btn) => {
    btn.addEventListener('click', () => openNoteModal(btn.dataset.openNote));
  });
}

function renderAdminSessions() {
  const grid = document.getElementById('adminSessionsGrid');
  if (!grid) return;

  const sessions = getSessions();
  if (!sessions.length) {
    grid.innerHTML = `<div class="empty-state">등록된 회차가 없어요. 위 버튼으로 새 모임을 만들어 보세요!</div>`;
    return;
  }

  grid.innerHTML = sessions
    .map((s) => {
      const c = getSessionCounts(s.id);
      const cap = Number(s.capacityPerGender) || 3;
      const malePct = Math.min(100, Math.round((c.maleConfirmed / cap) * 100));
      const femalePct = Math.min(100, Math.round((c.femaleConfirmed / cap) * 100));

      return `
        <article class="card admin-session-card">
          <div class="psc-top">
            <span class="area-chip">📍 ${escapeHtml(s.areaGroup)}</span>
            <span class="status-badge ${s.open ? 'confirmed' : 'canceled'}">${s.open ? '모집 중' : '마감'}</span>
          </div>
          <h3 class="psc-title">${escapeHtml(s.title)}</h3>
          <div class="psc-meta">🗓 ${escapeHtml(s.dateLabel)} · ${escapeHtml(s.ageRange)}</div>
          <div class="psc-meta">☕ ${escapeHtml(s.venue)} · ${Number(s.price).toLocaleString()}원</div>
          <div class="psc-meta">⏱ 대화 ${s.roundMinutes}분 / 이동 ${s.breakMinutes}분 · 대기 ${c.pending}명</div>

          <div class="cost-breakdown">
            <div class="cost-row"><span class="cost-label inc">포함</span><span>${escapeHtml(s.included || '웰컴 음료 1잔, 진행')}</span></div>
            <div class="cost-row"><span class="cost-label exc">별도</span><span>${escapeHtml(s.excluded || '추가 주문·2차 각자 부담')}</span></div>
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

          <div class="row-actions" style="margin-top:6px;padding-top:12px;border-top:1px dashed var(--border);">
            <button type="button" class="secondary-btn xs-btn" data-toggle-open="${s.id}">${s.open ? '마감하기' : '모집 열기'}</button>
            <button type="button" class="secondary-btn xs-btn" data-edit-session="${s.id}">수정</button>
            <button type="button" class="sea-btn xs-btn" data-sync-session="${s.id}">진행 앱으로</button>
            <button type="button" class="danger-btn xs-btn" data-delete-session="${s.id}">삭제</button>
          </div>
        </article>
      `;
    })
    .join('');

  grid.querySelectorAll('[data-toggle-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sessions = getSessions();
      const target = sessions.find((x) => x.id === btn.dataset.toggleOpen);
      if (!target) return;
      target.open = !target.open;
      saveSessions(sessions);
      renderAll();
      showToast(`'${target.title}' 회차를 ${target.open ? '모집 중' : '마감'}으로 바꿨어요.`);
    });
  });

  grid.querySelectorAll('[data-edit-session]').forEach((btn) => {
    btn.addEventListener('click', () => openSessionModal(btn.dataset.editSession));
  });

  grid.querySelectorAll('[data-sync-session]').forEach((btn) => {
    btn.addEventListener('click', () => handleSyncSession(btn.dataset.syncSession));
  });

  grid.querySelectorAll('[data-delete-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deleteSession;
      if (!window.confirm('이 회차를 삭제할까요? (신청 내역은 유지됩니다)')) return;
      saveSessions(getSessions().filter((s) => s.id !== id));
      renderAll();
      showToast('회차를 삭제했어요.');
    });
  });
}

function renderSyncView() {
  const listEl = document.getElementById('syncSessionList');
  const boxEl = document.getElementById('rotationSummaryBox');
  if (!listEl || !boxEl) return;

  const sessions = getSessions();
  listEl.innerHTML = sessions
    .map((s) => {
      const c = getSessionCounts(s.id);
      return `
        <div class="sync-item">
          <div>
            <strong>${escapeHtml(s.title)}</strong>
            <div style="font-size:0.8rem;color:var(--ink-secondary);">
              확정: 남 ${c.maleConfirmed}명 · 여 ${c.femaleConfirmed}명 (총 ${c.maleConfirmed + c.femaleConfirmed}명)
            </div>
          </div>
          <button type="button" class="sea-btn small-btn" data-sync-now="${s.id}">불러오기</button>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('[data-sync-now]').forEach((btn) => {
    btn.addEventListener('click', () => handleSyncSession(btn.dataset.syncNow));
  });

  const summary = getRotationSummary();
  let afterJoin = 0;
  let afterReviews = 0;
  let afterAvg = '-';
  try {
    const rawAfter = localStorage.getItem('busan_seollem_after_v1');
    if (rawAfter) {
      const parsedAfter = JSON.parse(rawAfter);
      afterJoin = Object.values(parsedAfter.party || {}).filter((v) => v?.choice === 'join').length;
      const revList = Object.values(parsedAfter.reviews || {});
      afterReviews = revList.length;
      if (revList.length) {
        afterAvg = (revList.reduce((s, r) => s + (Number(r.star) || 0), 0) / revList.length).toFixed(1);
      }
    }
  } catch {
    // ignore
  }

  if (!summary) {
    boxEl.innerHTML = `<div class="ticket-info-box">아직 진행 앱에 저장된 회차가 없어요. 왼쪽에서 회차를 불러오면 자동으로 세팅돼요!</div>`;
  } else {
    boxEl.innerHTML = `
      <div class="ticket-info-box">
        <div><strong>${escapeHtml(summary.title)}</strong></div>
        <div style="color:var(--ink-secondary);">일시·장소: ${escapeHtml(summary.date)} · ${escapeHtml(summary.location)}</div>
        <div style="color:var(--ink-secondary);">현재 인원: <strong>${summary.participants}명</strong> · 총 ${summary.rounds}라운드</div>
        <div>매칭 공개 여부: <span class="status-badge ${summary.resultsRevealed ? 'confirmed' : 'pending'}">${summary.resultsRevealed ? '공개 완료' : '발표 대기'}</span></div>
        <div style="color:var(--ink-secondary);margin-top:4px;padding-top:6px;border-top:1px dashed var(--border);">
          🍻 2차 참여: <strong>${afterJoin}명</strong> · ⭐ 후기: <strong>${afterReviews}건</strong> (평균 ${afterAvg})
        </div>
      </div>
    `;
  }
}

function handleSyncSession(sessionId) {
  const res = exportSessionToRotationApp(sessionId);
  if (!res.ok) {
    showToast(res.reason);
    return;
  }
  renderSyncView();
  showToast(`'${res.sessionTitle}' 확정자 ${res.count}명(${res.maleCount}:${res.femaleCount})을 진행 앱에 반영했어요!`);
}

function openNoteModal(appId) {
  const app = getApplications().find((a) => a.id === appId);
  if (!app) return;
  document.getElementById('noteAppId').value = app.id;
  document.getElementById('noteAppStatus').value = app.status || 'pending';
  document.getElementById('noteAppText').value = app.adminNote || '';
  document.getElementById('adminNoteSummary').innerHTML = `
    <strong>${escapeHtml(app.name)}</strong> (${escapeHtml(app.gender)} · ${escapeHtml(app.age)}세 · ${escapeHtml(app.area)})<br />
    연락처: ${escapeHtml(app.contact)} · 직업: ${escapeHtml(app.job || '미입력')}<br />
    ${app.bio ? `소개: “${escapeHtml(app.bio)}”` : ''}
  `;
  document.getElementById('adminNoteModal').classList.remove('hidden');
}

function openSessionModal(editId = null) {
  const ses = editId ? getSessions().find((s) => s.id === editId) : null;
  document.getElementById('sessionModalTitle').textContent = ses ? '회차 정보 수정' : '새 회차 만들기';
  document.getElementById('editSessionId').value = ses ? ses.id : '';
  document.getElementById('sesTitle').value = ses ? ses.title : '';
  document.getElementById('sesAreaGroup').value = ses ? ses.areaGroup : '전포·서면';
  document.getElementById('sesCap').value = ses ? ses.capacityPerGender : 3;
  document.getElementById('sesDate').value = ses?.date || '2027-01-16';
  document.getElementById('sesTime').value = ses?.time || '19:30';
  document.getElementById('sesVenue').value = ses?.venue || '';
  document.getElementById('sesAge').value = ses?.ageRange || '20~28세';
  document.getElementById('sesPrice').value = ses?.price ?? 35000;
  document.getElementById('sesRoundMin').value = ses?.roundMinutes ?? 7;
  document.getElementById('sesBreakMin').value = ses?.breakMinutes ?? 2;
  document.getElementById('sesIncluded').value = ses?.included || '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행';
  document.getElementById('sesExcluded').value = ses?.excluded || '추가 주문, 모임 후 2차·식사 비용 각자 부담';
  document.getElementById('sesTags').value = ses?.tags?.map((t) => t.replace(/^#/, '')).join(', ') || '';
  document.getElementById('sessionModal').classList.remove('hidden');
}

function exportCsv() {
  const sessions = Object.fromEntries(getSessions().map((s) => [s.id, s.title]));
  const rows = getFilteredApplicants();
  const header = ['이름', '성별', '나이', '거주동네', '직업', '연락처', '회차', '상태', '관심사', '자기소개', '운영메모'];
  const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const lines = [
    header.map(csvCell).join(','),
    ...rows.map((a) =>
      [
        a.name,
        a.gender,
        a.age,
        a.area,
        a.job,
        a.contact,
        sessions[a.sessionId] || '',
        getStatusMeta(a.status).label,
        (a.tags || []).join(' '),
        a.bio,
        a.adminNote,
      ]
        .map(csvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'busan_seollem_applicants.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('신청자 명단을 CSV로 내려받았어요!');
}

function renderBizSettingsForm() {
  const biz = getBizInfo();
  const map = {
    bizBrandName: biz.brandName,
    bizOwnerName: biz.ownerName,
    bizNumber: biz.bizNumber,
    bizMailOrderNo: biz.mailOrderNo,
    bizEmail: biz.email,
    bizOpenChat: biz.openChat,
    bizBankName: biz.bankName,
    bizBankHolder: biz.bankHolder,
    bizBankAccount: biz.bankAccount,
    bizRefundPolicy: biz.refundPolicy,
  };
  Object.entries(map).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.value = val || '';
  });
}

function buildMessageTemplate(kind) {
  const appId = document.getElementById('noteAppId')?.value;
  const app = getApplications().find((a) => a.id === appId);
  if (!app) return '';
  const ses = getSessions().find((s) => s.id === app.sessionId);
  const biz = getBizInfo();
  const title = ses?.title || '부산 설렘 소규모 로테이션';
  const dateLabel = ses?.dateLabel || '추후 안내';
  const venue = ses?.venue || '부산 라운지';
  const price = ses ? `${Number(ses.price).toLocaleString()}원` : '참가비 안내';

  if (kind === 'pay') {
    return `[${biz.brandName}] ${app.name}님, '${title}' 신청 감사합니다! 😊\n\n· 일시: ${dateLabel}\n· 장소: ${venue}\n· 참가비: ${price} (${ses?.included || '웰컴 음료 1잔 포함'})\n· 입금 계좌: ${biz.bankName} ${biz.bankAccount} (${biz.bankHolder})\n\n입금 후 회신해 주시면 최종 확정 안내를 드릴게요!\n※ 환불 규정: ${biz.refundPolicy}`;
  }
  if (kind === 'confirm') {
    return `[${biz.brandName}] ${app.name}님, 참가가 최종 확정됐어요! 💌\n\n· 모임: ${title}\n· 일시: ${dateLabel} (10분 전 체크인)\n· 장소: ${venue}\n· 준비물: 본인 확인용 신분증 (20대 연령 확인)\n· 별도 부담: ${ses?.excluded || '추가 주문·2차 비용 각자 부담'}\n\n당일 편하게 웃으며 봬요! 문의: ${biz.openChat}`;
  }
  return `[${biz.brandName}] ${app.name}님, 드디어 내일 '${title}'에서 만나요! ✨\n\n· 일시: ${dateLabel}\n· 장소: ${venue}\n\n조금 어색해도 괜찮아요, 저희가 따뜻하게 도와드릴게요 😊 혹시 지각이나 변동이 생기면 ${biz.openChat}로 미리 알려주세요!`;
}

function copyTemplateText(kind, label) {
  const text = buildMessageTemplate(kind);
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(`${label} 문구를 복사했어요! 카톡에 바로 붙여넣어 보세요.`))
      .catch(() => showToast('복사 권한이 없어 실패했어요.'));
  } else {
    showToast('브라우저에서 클립보드 복사를 지원하지 않아요.');
  }
}

function renderAll() {
  renderKPIs();
  populateSessionFilter();
  renderApplicantsTable();
  renderAdminSessions();
  renderSyncView();
  renderBizSettingsForm();
}

function initEvents() {
  document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchAdminTab(btn.dataset.adminTab));
  });

  ['filterSession', 'filterStatus', 'filterGender'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', renderApplicantsTable);
  });
  document.getElementById('filterSearch')?.addEventListener('input', renderApplicantsTable);

  document.getElementById('exportCsvBtn')?.addEventListener('click', exportCsv);

  document.getElementById('copyPayTplBtn')?.addEventListener('click', () => copyTemplateText('pay', '입금 안내'));
  document.getElementById('copyConfirmTplBtn')?.addEventListener('click', () => copyTemplateText('confirm', '확정·장소 안내'));
  document.getElementById('copyRemindTplBtn')?.addEventListener('click', () => copyTemplateText('remind', '전날 리마인드'));

  document.getElementById('bizSettingsForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveBizInfo({
      brandName: document.getElementById('bizBrandName').value.trim() || '부산 설렘',
      ownerName: document.getElementById('bizOwnerName').value.trim(),
      bizNumber: document.getElementById('bizNumber').value.trim(),
      mailOrderNo: document.getElementById('bizMailOrderNo').value.trim(),
      email: document.getElementById('bizEmail').value.trim(),
      openChat: document.getElementById('bizOpenChat').value.trim(),
      bankName: document.getElementById('bizBankName').value.trim(),
      bankHolder: document.getElementById('bizBankHolder').value.trim(),
      bankAccount: document.getElementById('bizBankAccount').value.trim(),
      refundPolicy: document.getElementById('bizRefundPolicy').value.trim(),
    });
    showToast('사업자 정보 · 입금 계좌 · 환불 규정을 저장했어요!');
  });

  document.getElementById('resetSeedBtn')?.addEventListener('click', () => {
    if (!window.confirm('회차와 신청자 목록을 초기 샘플 데이터로 복원할까요?')) return;
    resetDemoData();
    renderAll();
    showToast('초기 샘플 데이터로 복원했어요.');
  });

  document.getElementById('openNewSessionBtn')?.addEventListener('click', () => openSessionModal(null));

  document.getElementById('adminNoteForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('noteAppId').value;
    updateApplication(id, {
      status: document.getElementById('noteAppStatus').value,
      adminNote: document.getElementById('noteAppText').value.trim(),
    });
    document.getElementById('adminNoteModal').classList.add('hidden');
    renderAll();
    showToast('상태와 메모를 저장했어요.');
  });

  document.getElementById('deleteAppFromModalBtn')?.addEventListener('click', () => {
    const id = document.getElementById('noteAppId').value;
    if (!window.confirm('이 신청 내역을 완전히 삭제할까요?')) return;
    deleteApplication(id);
    document.getElementById('adminNoteModal').classList.add('hidden');
    renderAll();
    showToast('신청 내역을 삭제했어요.');
  });

  document.getElementById('sessionForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = document.getElementById('editSessionId').value;
    const date = document.getElementById('sesDate').value;
    const time = document.getElementById('sesTime').value;
    const tags = document
      .getElementById('sesTags')
      .value.split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`))
      .slice(0, 3);

    const payload = {
      title: document.getElementById('sesTitle').value.trim(),
      areaGroup: document.getElementById('sesAreaGroup').value,
      capacityPerGender: Math.max(2, Number(document.getElementById('sesCap').value) || 3),
      date,
      time,
      dateLabel: formatDateLabel(date, time),
      venue: document.getElementById('sesVenue').value.trim(),
      ageRange: document.getElementById('sesAge').value.trim() || '20~28세',
      price: Math.max(0, Number(document.getElementById('sesPrice').value) || 0),
      roundMinutes: Math.max(1, Number(document.getElementById('sesRoundMin').value) || 7),
      breakMinutes: Math.max(0, Number(document.getElementById('sesBreakMin').value) || 2),
      included: document.getElementById('sesIncluded').value.trim() || '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행',
      excluded: document.getElementById('sesExcluded').value.trim() || '추가 주문, 모임 후 2차·식사 비용 각자 부담',
      tags,
    };

    const list = getSessions();
    if (editId) {
      const idx = list.findIndex((s) => s.id === editId);
      if (idx !== -1) list[idx] = { ...list[idx], ...payload };
      showToast('회차 정보를 수정했어요.');
    } else {
      list.push({ id: `s_${Date.now()}`, open: true, ...payload });
      showToast('새 모임 회차를 만들었어요!');
    }
    saveSessions(list);
    document.getElementById('sessionModal').classList.add('hidden');
    renderAll();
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
  initAdminLock();
});
