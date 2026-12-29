/* 부산 설렘 — 애프터 매칭 · 2차 뒤풀이 · 후기 로직 */

const AFTER_KEY = 'busan_seollem_after_v1';

const DATE_IDEAS = [
  '전포 카페 & 소품샵',
  '광안리 노을 산책',
  '해리단길 브런치',
  '사직야구장 직관',
  '기장 바다 드라이브',
];

const FALLBACK_PARTICIPANTS = [
  { id: 'a1', group: 'A', name: '민재', age: 26, area: '광안리', job: '브랜드 디자이너', tags: ['러닝', '카페투어', '사진'], color: '#4A90B8' },
  { id: 'a2', group: 'A', name: '태윤', age: 27, area: '전포', job: '소프트웨어 개발자', tags: ['야구직관', '맛집투어', '보드게임'], color: '#3D8E7A' },
  { id: 'a3', group: 'A', name: '시우', age: 25, area: '경성대·부경대', job: '대학생 (미디어)', tags: ['영화', '산책', '카페투어'], color: '#56A3B8' },
  { id: 'b1', group: 'B', name: '지우', age: 24, area: '전포', job: 'UX 디자이너', tags: ['카페투어', '사진', '전시회'], color: '#F06A5B' },
  { id: 'b2', group: 'B', name: '서아', age: 26, area: '해운대', job: '콘텐츠 마케터', tags: ['야구직관', '드라이브', '맛집투어'], color: '#E07B91' },
  { id: 'b3', group: 'B', name: '예린', age: 25, area: '광안리', job: '물리치료사', tags: ['러닝', '산책', '영화'], color: '#F29A63' },
];

const { escapeHtml, showToast, getApplications } = SeollemStore;

let activeTab = 'matches';
let viewerId = '';
let revealedContacts = new Set();
let draftIdeaByPair = {};
let draftWhenByPair = {};
let currentRsvp = 'join';
let currentMood = '가벼운 맥주·이자카야';
let currentStar = 5;
let currentReviewTags = new Set(['소규모라 딱 좋았어요', '대화가 편했어요']);

function loadRotationState() {
  try {
    const raw = localStorage.getItem(SeollemStore.ROTATION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.participants) && parsed.participants.length) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return {
    event: { title: '전포 노을 3:3 로테이션', date: '2027-01-02', location: '전포 카페거리 · 아늑한 라운지' },
    participants: FALLBACK_PARTICIPANTS,
    picks: {},
    resultsRevealed: false,
    isFallback: true,
  };
}

function loadAfterState() {
  try {
    const raw = localStorage.getItem(AFTER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    // proposals[pairKey] = { fromId, toId, idea, whenText, message, reply: null | 'accept' | 'later', createdAt }
    proposals: {},
    // party[participantId] = { choice: 'join'|'maybe'|'skip', mood, memo }
    party: {
      a1: { choice: 'join', mood: '가벼운 맥주·이자카야', memo: '전포 근처 편한 곳 좋아요!' },
      b1: { choice: 'join', mood: '감성 와인·하이볼', memo: '가볍게 한 잔 정도 함께해요 :)' },
      b2: { choice: 'maybe', mood: '가벼운 맥주·이자카야', memo: '막차 시간 보고 결정할게요!' },
    },
    // reviews[participantId] = { name, area, star, tags, text, nextAlert, createdAt }
    reviews: {
      b1: {
        name: '지우',
        area: '전포',
        star: 5,
        tags: ['소규모라 딱 좋았어요', '부산 토크 카드 굿'],
        text: '혼자 갔는데 진짜 편안하게 웃다 왔어요. 다음 회차도 기대돼요!',
        nextAlert: true,
        createdAt: '2026-12-29T05:10:00.000Z',
      },
    },
  };
}

function saveAfterState(data) {
  try {
    localStorage.setItem(AFTER_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

function seedDemoMatches() {
  const rot = loadRotationState();
  const groupA = rot.participants.filter((p) => p.group === 'A');
  const groupB = rot.participants.filter((p) => p.group === 'B');
  const picks = {};

  groupA.forEach((a, i) => {
    const first = groupB[i % groupB.length];
    const second = groupB[(i + 1) % groupB.length];
    picks[a.id] = [first?.id, second?.id].filter(Boolean);
  });
  groupB.forEach((b, i) => {
    const first = groupA[i % groupA.length];
    const second = groupA[(i + 1) % groupA.length];
    picks[b.id] = [first?.id, second?.id].filter(Boolean);
  });

  rot.picks = picks;
  rot.resultsRevealed = true;
  rot.submitted = Object.fromEntries(rot.participants.map((p) => [p.id, true]));
  delete rot.isFallback;

  try {
    localStorage.setItem(SeollemStore.ROTATION_KEY, JSON.stringify(rot));
  } catch {
    // ignore
  }

  renderAll();
  showToast('체험용 상호 매칭 결과를 생성했어요! 참가자를 눌러 확인해 보세요 ♡');
}

function getPairKey(id1, id2) {
  return [id1, id2].sort().join('__');
}

function getMutualPartners(rot, myId) {
  const myPicks = rot.picks?.[myId] || [];
  const list = [];
  myPicks.forEach((partnerId, idxMe) => {
    const partner = rot.participants.find((p) => p.id === partnerId);
    if (!partner) return;
    const theirPicks = rot.picks?.[partnerId] || [];
    const idxThem = theirPicks.indexOf(myId);
    if (idxThem !== -1) {
      list.push({
        partner,
        myRank: idxMe + 1,
        theirRank: idxThem + 1,
        isDestiny: idxMe === 0 && idxThem === 0,
      });
    }
  });
  list.sort((x, y) => x.myRank + x.theirRank - (y.myRank + y.theirRank));
  return list;
}

function getSharedTags(a, b) {
  if (!a?.tags || !b?.tags) return [];
  const setB = new Set(b.tags.map((t) => t.trim().toLowerCase()));
  return a.tags.filter((t) => setB.has(t.trim().toLowerCase()));
}

function lookupContact(person) {
  const apps = getApplications();
  const matched = apps.find(
    (a) => a.name === person.name && (!person.area || a.area === person.area)
  );
  if (matched?.contact) return matched.contact;
  const slug = encodeURIComponent(person.name || 'busan').slice(0, 8);
  return `카톡 ID: busan_${slug} (데모)`;
}

function buildProposalMessage(me, partner, idea, whenText) {
  const when = whenText.trim() || '이번 주말 편한 시간';
  return `${partner.name}님 안녕하세요, ${me.name}이에요! 오늘 대화 정말 즐거웠어요 😊 괜찮으시면 ${when}에 ${idea} 같이 어떠세요?`;
}

function switchTab(tabName) {
  activeTab = tabName;
  document.querySelectorAll('[data-after-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.afterTab === tabName);
  });
  document.getElementById('after-matches')?.classList.toggle('hidden', tabName !== 'matches');
  document.getElementById('after-party')?.classList.toggle('hidden', tabName !== 'party');
  document.getElementById('after-review')?.classList.toggle('hidden', tabName !== 'review');
  renderAll();
}

function renderViewerBar(rot) {
  const wrap = document.getElementById('afterViewerPills');
  const titleEl = document.getElementById('afterEventTitle');
  if (titleEl && rot.event?.title) {
    titleEl.textContent = `${rot.event.title} · 애프터 매칭`;
  }
  if (!wrap) return;

  if (!viewerId || !rot.participants.some((p) => p.id === viewerId)) {
    const firstB = rot.participants.find((p) => p.group === 'B');
    viewerId = (firstB || rot.participants[0])?.id || '';
  }

  wrap.innerHTML = rot.participants
    .map(
      (p) => `
      <button type="button" class="viewer-pill ${p.id === viewerId ? 'active' : ''}" data-viewer="${p.id}">
        <span class="mini-avatar" style="background:${escapeHtml(p.color || '#F06A5B')}">${escapeHtml((p.name || '?').slice(0, 1))}</span>
        <span>${escapeHtml(p.name)}</span>
      </button>
    `
    )
    .join('');

  wrap.querySelectorAll('[data-viewer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      viewerId = btn.dataset.viewer;
      loadViewerPartyDraft();
      loadViewerReviewDraft();
      renderAll();
    });
  });
}

function renderMatchesTab(rot, after) {
  const body = document.getElementById('afterMatchesBody');
  if (!body) return;

  const me = rot.participants.find((p) => p.id === viewerId);
  if (!me) {
    body.innerHTML = `<div class="empty-state">참가자 정보를 불러오지 못했어요.</div>`;
    return;
  }

  if (!rot.resultsRevealed) {
    body.innerHTML = `
      <div class="card waiting-hero">
        <div style="font-size:2.4rem;">💌</div>
        <h2>아직 매칭 결과가 발표되기 전이에요!</h2>
        <p>진행 앱에서 최종 선택과 결과 공개를 마치면, 여기서 나만의 비공개 매칭 카드와 애프터 첫 인사 기능을 바로 쓸 수 있어요.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button type="button" class="primary-btn small-btn" id="waitingSeedBtn">체험용 매칭 바로 만들기</button>
          <a href="index.html" class="secondary-btn small-btn">진행 앱으로 이동</a>
        </div>
      </div>
    `;
    document.getElementById('waitingSeedBtn')?.addEventListener('click', seedDemoMatches);
    return;
  }

  const mutuals = getMutualPartners(rot, me.id);
  if (!mutuals.length) {
    body.innerHTML = `
      <div class="card waiting-hero">
        <div style="font-size:2.2rem;">🌙</div>
        <h2>${escapeHtml(me.name)}님, 이번엔 아쉽게 엇갈렸어요</h2>
        <p>그래도 오늘 나눈 대화가 기분 좋은 기억이었기를 바라요! 2차 뒤풀이에 함께하거나, 다음 부산 소규모 모임 우선 알림을 신청해 보세요.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button type="button" class="primary-btn small-btn" data-jump-tab="party">2차 뒤풀이 참여 보기</button>
          <button type="button" class="secondary-btn small-btn" data-jump-tab="review">다음 모임 알림 받기</button>
        </div>
      </div>
    `;
    body.querySelectorAll('[data-jump-tab]').forEach((b) => {
      b.addEventListener('click', () => switchTab(b.dataset.jumpTab));
    });
    return;
  }

  body.innerHTML = `
    <div class="after-matches-grid">
      ${mutuals
        .map(({ partner, myRank, theirRank, isDestiny }) => {
          const pairKey = getPairKey(me.id, partner.id);
          const contactOpen = revealedContacts.has(pairKey);
          const contactText = lookupContact(partner);
          const shared = getSharedTags(me, partner);
          const sameArea = me.area && partner.area && me.area === partner.area;
          const existing = after.proposals?.[pairKey] || null;
          const chosenIdea = draftIdeaByPair[pairKey] || existing?.idea || DATE_IDEAS[0];
          const chosenWhen = draftWhenByPair[pairKey] ?? existing?.whenText ?? '이번 주 토요일 오후';
          const previewMsg = buildProposalMessage(me, partner, chosenIdea, chosenWhen);

          const isIncoming = existing && existing.toId === me.id;
          const isSentByMe = existing && existing.fromId === me.id;

          return `
            <article class="card private-match-card">
              <div class="pm-head">
                <div class="avatar-md" style="background:${escapeHtml(partner.color || '#4A90B8')}">${escapeHtml((partner.name || '?').slice(0, 1))}</div>
                <div class="pm-meta">
                  <div class="pm-name-row">
                    <span class="pm-name">${escapeHtml(partner.name)}</span>
                    ${partner.area ? `<span class="area-chip">📍 ${escapeHtml(partner.area)}</span>` : ''}
                    <span class="status-badge confirmed">${isDestiny ? '서로 1지망 ✨' : `${myRank}↔${theirRank}지망`}</span>
                  </div>
                  <div style="font-size:0.84rem;color:var(--ink-secondary);margin-top:2px;">
                    ${partner.age ? `${partner.age}세` : ''}${partner.job ? ` · ${escapeHtml(partner.job)}` : ''}
                  </div>
                </div>
              </div>

              ${
                sameArea || shared.length
                  ? `<div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${sameArea ? `<span class="area-chip">같은 동네 · ${escapeHtml(me.area)}</span>` : ''}
                      ${shared.map((t) => `<span class="status-badge pending">#${escapeHtml(t)}</span>`).join('')}
                    </div>`
                  : ''
              }

              <div class="contact-reveal-box ${contactOpen ? '' : 'locked'}">
                <div>
                  <strong style="display:block;font-size:0.78rem;color:var(--ink-secondary);">비공개 연락처</strong>
                  <span>${contactOpen ? escapeHtml(contactText) : '서로 동의된 매칭 상대에게만 열려요'}</span>
                </div>
                <div style="display:flex;gap:6px;">
                  ${
                    contactOpen
                      ? `<button type="button" class="secondary-btn xs-btn" data-copy-text="${escapeHtml(contactText)}">복사</button>`
                      : ''
                  }
                  <button type="button" class="${contactOpen ? 'secondary-btn' : 'mint-btn'} xs-btn" data-toggle-contact="${pairKey}">
                    ${contactOpen ? '가리기' : '연락처 보기'}
                  </button>
                </div>
              </div>

              ${
                isIncoming
                  ? `<div class="incoming-proposal-box">
                      <strong style="font-size:0.86rem;">💌 ${escapeHtml(partner.name)}님의 애프터 제안이 도착했어요!</strong>
                      <div style="font-size:0.87rem;line-height:1.5;">“${escapeHtml(existing.message)}”</div>
                      ${
                        existing.reply === 'accept'
                          ? `<span class="status-badge confirmed" style="align-self:flex-start;">수락 완료! 즐거운 만남 응원해요 ♡</span>`
                          : existing.reply === 'later'
                            ? `<span class="status-badge pending" style="align-self:flex-start;">조금 더 대화해 보기로 했어요</span>`
                            : `<div style="display:flex;gap:8px;flex-wrap:wrap;">
                                <button type="button" class="mint-btn small-btn" data-reply-pair="${pairKey}" data-reply="accept">좋아요, 만나요! ♡</button>
                                <button type="button" class="secondary-btn small-btn" data-reply-pair="${pairKey}" data-reply="later">조금 더 얘기해 봐요</button>
                              </div>`
                      }
                    </div>`
                  : ''
              }

              <div class="proposal-builder">
                <strong style="font-size:0.86rem;">
                  ${isSentByMe ? `보낸 애프터 제안 수정하기 ${existing.reply === 'accept' ? '(상대가 수락했어요! ♡)' : existing.reply === 'later' ? '(조금 더 대화 예정)' : '(응답 대기 중)'}` : '가벼운 첫 인사 & 애프터 제안'}
                </strong>

                <div class="chip-grid">
                  ${DATE_IDEAS.map(
                    (idea) => `
                    <button type="button" class="toggle-chip ${chosenIdea === idea ? 'active' : ''}" data-idea-pair="${pairKey}" data-idea="${escapeHtml(idea)}">${escapeHtml(idea)}</button>
                  `
                  ).join('')}
                </div>

                <input type="text" class="when-input" data-when-pair="${pairKey}" value="${escapeHtml(chosenWhen)}" placeholder="예: 이번 주 토요일 오후 2시" style="border:1px solid var(--border-strong);border-radius:var(--radius-sm);padding:9px 12px;font-size:0.85rem;background:#fff;" />

                <div class="proposal-preview" id="preview_${pairKey}">${escapeHtml(previewMsg)}</div>

                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="secondary-btn small-btn" data-copy-proposal="${pairKey}">메시지 복사</button>
                  <button type="button" class="primary-btn small-btn" data-send-proposal="${pairKey}" data-partner-id="${partner.id}">
                    ${isSentByMe ? '제안 다시 보내기' : '애프터 제안 보내기'}
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;

  body.querySelectorAll('[data-toggle-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggleContact;
      if (revealedContacts.has(key)) revealedContacts.delete(key);
      else revealedContacts.add(key);
      renderMatchesTab(rot, after);
    });
  });

  body.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', () => copyToClipboard(btn.dataset.copyText, '연락처를 복사했어요!'));
  });

  body.querySelectorAll('[data-idea-pair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.ideaPair;
      draftIdeaByPair[key] = btn.dataset.idea;
      renderMatchesTab(rot, after);
    });
  });

  body.querySelectorAll('[data-when-pair]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.whenPair;
      draftWhenByPair[key] = inp.value;
      const partnerId = key.split('__').find((id) => id !== me.id);
      const partner = rot.participants.find((p) => p.id === partnerId);
      const previewEl = document.getElementById(`preview_${key}`);
      if (partner && previewEl) {
        const idea = draftIdeaByPair[key] || after.proposals?.[key]?.idea || DATE_IDEAS[0];
        previewEl.textContent = buildProposalMessage(me, partner, idea, inp.value);
      }
    });
  });

  body.querySelectorAll('[data-copy-proposal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.copyProposal;
      const text = document.getElementById(`preview_${key}`)?.textContent || '';
      copyToClipboard(text, '첫 인사 메시지를 복사했어요! 카톡에 붙여넣어 보세요.');
    });
  });

  body.querySelectorAll('[data-send-proposal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.sendProposal;
      const partnerId = btn.dataset.partnerId;
      const partner = rot.participants.find((p) => p.id === partnerId);
      const idea = draftIdeaByPair[key] || DATE_IDEAS[0];
      const whenText = draftWhenByPair[key] ?? '이번 주 토요일 오후';
      const message = buildProposalMessage(me, partner, idea, whenText);

      const latest = loadAfterState();
      latest.proposals[key] = {
        fromId: me.id,
        toId: partner.id,
        idea,
        whenText,
        message,
        reply: null,
        createdAt: new Date().toISOString(),
      };
      saveAfterState(latest);
      renderMatchesTab(rot, latest);
      showToast(`${partner.name}님에게 애프터 제안을 보냈어요! 상단에서 ${partner.name} 시점으로 눌러 확인해 보세요.`);
    });
  });

  body.querySelectorAll('[data-reply-pair]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.replyPair;
      const reply = btn.dataset.reply;
      const latest = loadAfterState();
      if (!latest.proposals[key]) return;
      latest.proposals[key].reply = reply;
      saveAfterState(latest);
      renderMatchesTab(rot, latest);
      showToast(reply === 'accept' ? '애프터 제안을 수락했어요! 설레는 만남 되세요 ♡' : '응답을 전달했어요.');
    });
  });
}

function copyToClipboard(text, okMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast(okMsg))
      .catch(() => showToast('복사 권한이 없어 실패했어요.'));
  } else {
    showToast('브라우저에서 클립보드 복사를 지원하지 않아요.');
  }
}

/* ---------- Tab 2: 2nd Round After-Party ---------- */

function loadViewerPartyDraft() {
  const after = loadAfterState();
  const mine = after.party?.[viewerId];
  currentRsvp = mine?.choice || 'join';
  currentMood = mine?.mood || '가벼운 맥주·이자카야';
  const memoEl = document.getElementById('partyMemoInput');
  if (memoEl) memoEl.value = mine?.memo || '';
}

function renderPartyTab(rot, after) {
  document.querySelectorAll('[data-rsvp-choice]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.rsvpChoice === currentRsvp);
  });
  document.querySelectorAll('#partyMoodChips .toggle-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.mood === currentMood);
  });

  const summary = document.getElementById('partySummaryBody');
  if (!summary) return;

  const entries = rot.participants.map((p) => ({ p, vote: after.party?.[p.id] || null }));
  const joinList = entries.filter((e) => e.vote?.choice === 'join');
  const maybeList = entries.filter((e) => e.vote?.choice === 'maybe');
  const skipList = entries.filter((e) => e.vote?.choice === 'skip');

  const moodCounts = {};
  for (const e of [...joinList, ...maybeList]) {
    const m = e.vote?.mood;
    if (m) moodCounts[m] = (moodCounts[m] || 0) + 1;
  }
  const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '아직 집계 전';
  const joinPct = rot.participants.length ? Math.round((joinList.length / rot.participants.length) * 100) : 0;

  summary.innerHTML = `
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">
      <div class="kpi-card" style="padding:12px;text-align:center;">
        <div class="kpi-value" style="font-size:1.55rem;color:var(--mint)">${joinList.length}</div>
        <div class="kpi-label">참여</div>
      </div>
      <div class="kpi-card" style="padding:12px;text-align:center;">
        <div class="kpi-value" style="font-size:1.55rem;color:var(--amber)">${maybeList.length}</div>
        <div class="kpi-label">고민 중</div>
      </div>
      <div class="kpi-card" style="padding:12px;text-align:center;">
        <div class="kpi-value" style="font-size:1.55rem;color:var(--ink-muted)">${skipList.length}</div>
        <div class="kpi-label">귀가</div>
      </div>
    </div>

    <div class="mini-track" style="height:8px;margin-bottom:8px;">
      <div class="mini-fill" style="width:${joinPct}%;background:var(--mint)"></div>
    </div>
    <div style="font-size:0.82rem;color:var(--ink-secondary);margin-bottom:12px;">
      가장 인기 있는 분위기: <strong>${escapeHtml(topMood)}</strong>
    </div>

    <div class="party-list">
      ${
        entries.some((e) => e.vote)
          ? entries
              .filter((e) => e.vote)
              .map(
                ({ p, vote }) => `
                <div class="party-member-row">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <span class="mini-avatar" style="background:${escapeHtml(p.color || '#4A90B8')}">${escapeHtml(p.name.slice(0, 1))}</span>
                    <div style="min-width:0;">
                      <strong>${escapeHtml(p.name)}</strong> <span class="area-chip" style="margin-left:4px;">${escapeHtml(p.area || '')}</span>
                      ${vote.memo ? `<div style="font-size:0.76rem;color:var(--ink-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(vote.memo)}</div>` : ''}
                    </div>
                  </div>
                  <span class="status-badge ${vote.choice === 'join' ? 'confirmed' : vote.choice === 'maybe' ? 'pending' : 'canceled'}">
                    ${vote.choice === 'join' ? '참여' : vote.choice === 'maybe' ? '고민 중' : '먼저 귀가'}
                  </span>
                </div>
              `
              )
              .join('')
          : `<div class="empty-state" style="padding:24px;">아직 2차 응답이 없어요. 왼쪽에서 먼저 투표해 보세요!</div>`
      }
    </div>
  `;
}

/* ---------- Tab 3: Reviews & Manner ---------- */

function loadViewerReviewDraft() {
  const after = loadAfterState();
  const mine = after.reviews?.[viewerId];
  currentStar = mine?.star || 5;
  currentReviewTags = new Set(mine?.tags || ['소규모라 딱 좋았어요']);
  const textEl = document.getElementById('reviewTextInput');
  const alertEl = document.getElementById('reviewNextAlert');
  if (textEl) textEl.value = mine?.text || '';
  if (alertEl) alertEl.checked = Boolean(mine?.nextAlert ?? true);
}

function renderReviewTab(after) {
  document.querySelectorAll('#reviewStarPicker .star-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.star) <= currentStar);
  });
  document.querySelectorAll('#reviewTagChips .toggle-chip').forEach((chip) => {
    chip.classList.toggle('active', currentReviewTags.has(chip.dataset.rtag));
  });

  const body = document.getElementById('reviewSummaryBody');
  if (!body) return;

  const list = Object.values(after.reviews || {});
  const avg = list.length
    ? (list.reduce((sum, r) => sum + (Number(r.star) || 0), 0) / list.length).toFixed(1)
    : '0.0';
  const alertCount = list.filter((r) => r.nextAlert).length;

  body.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
      <div class="kpi-card" style="padding:14px;text-align:center;">
        <div class="kpi-value" style="font-size:1.65rem;color:#e0943e;">★ ${avg}</div>
        <div class="kpi-label">평균 만족도 (${list.length}건)</div>
      </div>
      <div class="kpi-card" style="padding:14px;text-align:center;">
        <div class="kpi-value" style="font-size:1.65rem;color:var(--accent);">${alertCount}</div>
        <div class="kpi-label">다음 회차 알림 신청</div>
      </div>
    </div>

    <div class="review-feed">
      ${
        list.length
          ? list
              .map(
                (r) => `
                <article class="review-feed-item">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div><strong>${escapeHtml(r.name)}</strong> <span class="area-chip">${escapeHtml(r.area || '부산')}</span></div>
                    <span style="color:#f4a261;font-weight:700;">${'★'.repeat(r.star || 5)}</span>
                  </div>
                  ${r.tags?.length ? `<div style="font-size:0.75rem;color:var(--sea);font-weight:600;">${r.tags.map((t) => `#${escapeHtml(t)}`).join(' ')}</div>` : ''}
                  ${r.text ? `<p style="margin:0;color:var(--ink-secondary);">${escapeHtml(r.text)}</p>` : ''}
                </article>
              `
              )
              .join('')
          : `<div class="empty-state" style="padding:24px;">첫 후기를 남겨 주세요!</div>`
      }
    </div>
  `;
}

function renderAll() {
  const rot = loadRotationState();
  const after = loadAfterState();
  renderViewerBar(rot);
  renderMatchesTab(rot, after);
  renderPartyTab(rot, after);
  renderReviewTab(after);
}

function initEvents() {
  document.querySelectorAll('[data-after-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.afterTab));
  });

  document.getElementById('demoCreateMatchesBtn')?.addEventListener('click', seedDemoMatches);

  document.querySelectorAll('[data-rsvp-choice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentRsvp = btn.dataset.rsvpChoice;
      document.querySelectorAll('[data-rsvp-choice]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  document.querySelectorAll('#partyMoodChips .toggle-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      currentMood = chip.dataset.mood;
      document.querySelectorAll('#partyMoodChips .toggle-chip').forEach((c) => {
        c.classList.toggle('active', c === chip);
      });
    });
  });

  document.getElementById('savePartyBtn')?.addEventListener('click', () => {
    const rot = loadRotationState();
    const me = rot.participants.find((p) => p.id === viewerId);
    if (!me) return;
    const after = loadAfterState();
    after.party[me.id] = {
      choice: currentRsvp,
      mood: currentMood,
      memo: document.getElementById('partyMemoInput').value.trim(),
    };
    saveAfterState(after);
    renderPartyTab(rot, after);
    showToast(`${me.name}님의 2차 응답을 저장했어요!`);
  });

  document.querySelectorAll('#reviewStarPicker .star-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentStar = Number(btn.dataset.star);
      document.querySelectorAll('#reviewStarPicker .star-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.star) <= currentStar);
      });
    });
  });

  document.querySelectorAll('#reviewTagChips .toggle-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const tag = chip.dataset.rtag;
      if (currentReviewTags.has(tag)) {
        currentReviewTags.delete(tag);
        chip.classList.remove('active');
      } else {
        currentReviewTags.add(tag);
        chip.classList.add('active');
      }
    });
  });

  document.getElementById('reviewForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const rot = loadRotationState();
    const me = rot.participants.find((p) => p.id === viewerId);
    if (!me) return;
    const after = loadAfterState();
    after.reviews[me.id] = {
      name: me.name,
      area: me.area || '부산',
      star: currentStar,
      tags: [...currentReviewTags],
      text: document.getElementById('reviewTextInput').value.trim(),
      nextAlert: document.getElementById('reviewNextAlert').checked,
      createdAt: new Date().toISOString(),
    };
    saveAfterState(after);
    renderReviewTab(after);
    showToast(`${me.name}님의 소중한 후기가 저장됐어요 ♡`);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const rot = loadRotationState();
  const firstB = rot.participants.find((p) => p.group === 'B');
  viewerId = (firstB || rot.participants[0])?.id || '';
  loadViewerPartyDraft();
  loadViewerReviewDraft();
  initEvents();
  renderAll();
});
