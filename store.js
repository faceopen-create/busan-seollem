/* 부산 설렘 — 랜딩 · 신청자 · 관리자 · 진행 앱 공용 데이터 저장소 */

const SeollemStore = (() => {
  const SESSIONS_KEY = 'busan_seollem_sessions_v1';
  const APPLICATIONS_KEY = 'busan_seollem_applications_v1';
  const ROTATION_KEY = 'busan_seollem_rotation_v2';
  const BIZ_KEY = 'busan_seollem_biz_v1';

  const DEFAULT_BIZ = {
    brandName: '부산 설렘',
    ownerName: '홍길동 (수정 필요)',
    bizNumber: '000-00-00000',
    mailOrderNo: '제2026-부산진구-0000호',
    email: 'hello@busan-seollem.kr',
    openChat: '카카오톡 채널 @busan_seollem',
    bankName: '카카오뱅크',
    bankAccount: '3333-00-0000000',
    bankHolder: '부산설렘 (홍길동)',
    refundPolicy: '모임 3일 전까지 100% 환불 · 1~2일 전 50% 환불 · 당일 취소/노쇼 환불 불가 (성비 미달로 모임 취소 시 100% 환불)',
  };

  const AVATAR_COLORS = [
    '#F06A5B',
    '#4A90B8',
    '#F29A63',
    '#3D8E7A',
    '#8C77C4',
    '#E07B91',
    '#56A3B8',
    '#D98A4E',
  ];

  const DEFAULT_SESSIONS = [
    {
      id: 's1',
      areaGroup: '전포·서면',
      title: '전포 노을 3:3 로테이션',
      date: '2027-01-02',
      time: '19:30',
      dateLabel: '1월 2일 (금) 19:30',
      venue: '전포 카페거리 · 아늑한 소모임 라운지',
      ageRange: '20~27세',
      capacityPerGender: 3,
      price: 35000,
      roundMinutes: 7,
      breakMinutes: 2,
      open: true,
      included: '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행',
      excluded: '추가 음료·디저트, 모임 후 2차·식사 비용',
      tags: ['#카페향', '#퇴근후모임', '#소규모정예'],
    },
    {
      id: 's2',
      areaGroup: '광안리',
      title: '광안리 저녁 4:4 로테이션',
      date: '2027-01-04',
      time: '17:00',
      dateLabel: '1월 4일 (일) 17:00',
      venue: '광안리 해변 인근 프라이빗 카페',
      ageRange: '22~29세',
      capacityPerGender: 4,
      price: 39000,
      roundMinutes: 8,
      breakMinutes: 2,
      open: true,
      included: '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행',
      excluded: '추가 주문, 모임 후 노을 산책·저녁 식사 비용',
      tags: ['#노을산책', '#직장인·취준생', '#부산토크'],
    },
    {
      id: 's3',
      areaGroup: '해운대',
      title: '해운대 오후 3:3 커피 밋업',
      date: '2027-01-10',
      time: '15:00',
      dateLabel: '1월 10일 (토) 15:00',
      venue: '해리단길 감성 라운지',
      ageRange: '21~28세',
      capacityPerGender: 3,
      price: 35000,
      roundMinutes: 7,
      breakMinutes: 2,
      open: true,
      included: '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행',
      excluded: '추가 주문, 모임 종료 후 개별 애프터 비용',
      tags: ['#주말오후', '#사진·전시', '#편안한대화'],
    },
  ];

  const DEFAULT_APPLICATIONS = [
    {
      id: 'app_seed_1',
      sessionId: 's1',
      name: '민재',
      gender: '남자',
      age: 26,
      area: '광안리',
      job: '브랜드 디자이너',
      contact: '010-2311-4820',
      tags: ['러닝·산책', '카페투어', '사진'],
      bio: '퇴근하고 광안리 노을 보며 러닝하는 걸 좋아해요. 편하게 웃으면서 얘기해요!',
      status: 'confirmed',
      adminNote: '연령 확인 완료 · 웰컴 티(아메리카노)',
      createdAt: '2026-12-27T11:20:00.000Z',
    },
    {
      id: 'app_seed_2',
      sessionId: 's1',
      name: '태윤',
      gender: '남자',
      age: 27,
      area: '전포',
      job: '소프트웨어 개발자',
      contact: '010-3940-7712',
      tags: ['야구직관', '맛집투어', '보드게임'],
      bio: '전포동 숨은 맛집 찾는 게 취미고, 사직 직관도 자주 가요.',
      status: 'confirmed',
      adminNote: '확정 안내 문자 발송 완료',
      createdAt: '2026-12-27T14:05:00.000Z',
    },
    {
      id: 'app_seed_3',
      sessionId: 's1',
      name: '시우',
      gender: '남자',
      age: 25,
      area: '경성대·부경대',
      job: '대학생 (미디어)',
      contact: 'siwoo_busan',
      tags: ['영화·전시', '러닝·산책', '카페투어'],
      bio: '영화랑 음악 좋아해서 공감되는 분 만나면 밤새 얘기할 수 있어요 :)',
      status: 'payment_wait',
      adminNote: '입금 안내 발송 완료 (마감: 12/31 18시)',
      createdAt: '2026-12-28T09:42:00.000Z',
    },
    {
      id: 'app_seed_4',
      sessionId: 's1',
      name: '지우',
      gender: '여자',
      age: 24,
      area: '전포',
      job: 'UX 디자이너',
      contact: '010-5582-1934',
      tags: ['카페투어', '사진', '영화·전시'],
      bio: '전포 카페거리 소품샵 구경하고 드립커피 마시는 주말을 제일 좋아해요.',
      status: 'confirmed',
      adminNote: '확정 안내 완료 · 라떼 요청',
      createdAt: '2026-12-27T12:15:00.000Z',
    },
    {
      id: 'app_seed_5',
      sessionId: 's1',
      name: '서아',
      gender: '여자',
      age: 26,
      area: '해운대',
      job: '콘텐츠 마케터',
      contact: '010-7719-2803',
      tags: ['야구직관', '드라이브', '맛집투어'],
      bio: '잘 웃고 리액션 좋다는 말 자주 들어요! 롯데 야구랑 바다 드라이브 좋아해요.',
      status: 'confirmed',
      adminNote: '확정 안내 문자 발송 완료',
      createdAt: '2026-12-28T08:10:00.000Z',
    },
    {
      id: 'app_seed_6',
      sessionId: 's1',
      name: '예린',
      gender: '여자',
      age: 25,
      area: '광안리',
      job: '물리치료사',
      contact: 'yerin_gwangan',
      tags: ['러닝·산책', '영화·전시', '카페투어'],
      bio: '아침에 온천천이나 광안리 산책하는 거 좋아해요. 다정하고 편한 분 좋아요.',
      status: 'pending',
      adminNote: '성비 맞춰 바로 확정 예정',
      createdAt: '2026-12-28T18:30:00.000Z',
    },
    {
      id: 'app_seed_7',
      sessionId: 's2',
      name: '도윤',
      gender: '남자',
      age: 28,
      area: '연산',
      job: '건축 디자이너',
      contact: '010-8123-9045',
      tags: ['사진', '드라이브', '카페투어'],
      bio: '공간 보는 걸 좋아하고 주말엔 기장으로 드라이브 자주 가요.',
      status: 'confirmed',
      adminNote: '',
      createdAt: '2026-12-28T20:10:00.000Z',
    },
    {
      id: 'app_seed_8',
      sessionId: 's2',
      name: '하윤',
      gender: '여자',
      age: 27,
      area: '센텀시티',
      job: '회계사',
      contact: '010-6642-3318',
      tags: ['맛집투어', '영화·전시', '러닝·산책'],
      bio: '담백하고 편안하게 대화 나눌 수 있는 분을 만나고 싶어요.',
      status: 'confirmed',
      adminNote: '',
      createdAt: '2026-12-29T01:12:00.000Z',
    },
  ];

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

  function formatDateLabel(dateStr, timeStr) {
    if (!dateStr) return timeStr || '일정 협의';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return `${dateStr} ${timeStr || ''}`.trim();
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]}) ${timeStr || ''}`.trim();
  }

  function getSessions() {
    try {
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (!raw) {
        saveSessions(DEFAULT_SESSIONS);
        return DEFAULT_SESSIONS.map((s) => ({ ...s, tags: [...s.tags] }));
      }
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_SESSIONS;
      return list.map((s) => ({
        ...s,
        tags: Array.isArray(s.tags) ? s.tags : [],
        included: s.included || '웰컴 음료 1잔, 다과, 부산 토크 카드, 매칭 진행',
        excluded: s.excluded || '추가 주문, 모임 후 2차·식사 비용 각자 부담',
      }));
    } catch {
      return DEFAULT_SESSIONS.map((s) => ({ ...s, tags: [...s.tags] }));
    }
  }

  function saveSessions(list) {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function getApplications() {
    try {
      const raw = localStorage.getItem(APPLICATIONS_KEY);
      if (!raw) {
        saveApplications(DEFAULT_APPLICATIONS);
        return DEFAULT_APPLICATIONS.map((a) => ({ ...a, tags: [...(a.tags || [])] }));
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // 기존 랜딩 페이지에서 status 없이 저장된 항목 호환
      return parsed.map((a) => ({
        ...a,
        status: a.status || 'pending',
        adminNote: a.adminNote || '',
        tags: Array.isArray(a.tags) ? a.tags : [],
      }));
    } catch {
      return [];
    }
  }

  function saveApplications(list) {
    try {
      localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  function addApplication(payload) {
    const list = getApplications();
    const record = {
      id: `app_${Date.now()}`,
      status: 'pending',
      adminNote: '',
      createdAt: new Date().toISOString(),
      ...payload,
    };
    list.unshift(record);
    saveApplications(list);
    return record;
  }

  function updateApplication(id, patch) {
    const list = getApplications();
    const idx = list.findIndex((a) => a.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch };
    saveApplications(list);
    return list[idx];
  }

  function deleteApplication(id) {
    const list = getApplications().filter((a) => a.id !== id);
    saveApplications(list);
    return list;
  }

  function resetDemoData() {
    saveSessions(DEFAULT_SESSIONS);
    saveApplications(DEFAULT_APPLICATIONS);
  }

  function getBizInfo() {
    try {
      const raw = localStorage.getItem(BIZ_KEY);
      if (!raw) return { ...DEFAULT_BIZ };
      return { ...DEFAULT_BIZ, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_BIZ };
    }
  }

  function saveBizInfo(info) {
    try {
      localStorage.setItem(BIZ_KEY, JSON.stringify({ ...DEFAULT_BIZ, ...info }));
    } catch {
      // ignore
    }
  }

  function getSessionCounts(sessionId) {
    const apps = getApplications().filter((a) => a.sessionId === sessionId);
    let maleConfirmed = 0;
    let femaleConfirmed = 0;
    let paymentWait = 0;
    let pending = 0;
    let canceled = 0;
    for (const a of apps) {
      if (a.status === 'confirmed') {
        if (a.gender === '남자') maleConfirmed++;
        else femaleConfirmed++;
      } else if (a.status === 'payment_wait') {
        paymentWait++;
      } else if (a.status === 'pending') {
        pending++;
      } else {
        canceled++;
      }
    }
    return { maleConfirmed, femaleConfirmed, paymentWait, pending, canceled, total: apps.length };
  }

  function getStatusMeta(status) {
    switch (status) {
      case 'confirmed':
        return { label: '참가 확정', cls: 'confirmed' };
      case 'payment_wait':
        return { label: '입금 대기', cls: 'payment' };
      case 'canceled':
        return { label: '취소/보류', cls: 'canceled' };
      default:
        return { label: '검토 대기', cls: 'pending' };
    }
  }

  function generateRotationSchedule(participants) {
    const groupA = participants.filter((p) => p.group === 'A').map((p) => p.id);
    const groupB = participants.filter((p) => p.group === 'B').map((p) => p.id);
    if (!groupA.length || !groupB.length) return [];

    const size = Math.max(groupA.length, groupB.length);
    const paddedA = [...groupA];
    const paddedB = [...groupB];
    while (paddedA.length < size) paddedA.push(null);
    while (paddedB.length < size) paddedB.push(null);

    const rounds = [];
    for (let r = 0; r < size; r++) {
      const pairs = [];
      const resting = [];
      let tableNum = 1;
      for (let i = 0; i < size; i++) {
        const aId = paddedA[i];
        const bId = paddedB[(i + r) % size];
        if (aId && bId) pairs.push({ table: tableNum++, aId, bId });
        else if (aId) resting.push(aId);
        else if (bId) resting.push(bId);
      }
      rounds.push({ round: r + 1, pairs, resting });
    }
    return rounds;
  }

  function exportSessionToRotationApp(sessionId) {
    const session = getSessions().find((s) => s.id === sessionId);
    if (!session) return { ok: false, reason: '회차를 찾을 수 없어요.' };

    const confirmed = getApplications().filter(
      (a) => a.sessionId === sessionId && a.status === 'confirmed'
    );
    const males = confirmed.filter((a) => a.gender === '남자');
    const females = confirmed.filter((a) => a.gender === '여자');
    if (confirmed.length === 0) {
      return { ok: false, reason: '먼저 확정된 신청자가 1명 이상 있어야 해요.' };
    }

    const participants = [
      ...males.map((a, i) => ({
        id: `m_${a.id}`,
        group: 'A',
        name: a.name,
        age: Number(a.age) || null,
        area: a.area || '',
        job: a.job || '',
        bio: a.bio || '',
        tags: (a.tags || []).map((t) => t.replace(/^#/, '')).slice(0, 3),
        color: AVATAR_COLORS[(i + 1) % AVATAR_COLORS.length],
      })),
      ...females.map((a, i) => ({
        id: `f_${a.id}`,
        group: 'B',
        name: a.name,
        age: Number(a.age) || null,
        area: a.area || '',
        job: a.job || '',
        bio: a.bio || '',
        tags: (a.tags || []).map((t) => t.replace(/^#/, '')).slice(0, 3),
        color: AVATAR_COLORS[(i * 2) % AVATAR_COLORS.length],
      })),
    ];

    let existingTopics = null;
    try {
      const prevRaw = localStorage.getItem(ROTATION_KEY);
      if (prevRaw) {
        const prev = JSON.parse(prevRaw);
        if (Array.isArray(prev.topics) && prev.topics.length) existingTopics = prev.topics;
      }
    } catch {
      // ignore
    }

    const schedule = generateRotationSchedule(participants);
    const state = {
      event: {
        title: session.title,
        date: session.date || '2027-01-02',
        location: session.venue,
        roundMinutes: Number(session.roundMinutes) || 7,
        breakMinutes: Number(session.breakMinutes) || 2,
        maxPicks: 2,
      },
      participants,
      schedule,
      currentRound: 0,
      timer: {
        phase: 'talk',
        remainingSec: (Number(session.roundMinutes) || 7) * 60,
        running: false,
      },
      topics: existingTopics || [],
      topicCategory: '부산 토크',
      currentTopicId: existingTopics?.[0]?.id || '',
      notes: {},
      picks: {},
      submitted: {},
      selectedViewerId: participants[0]?.id || '',
      resultsRevealed: false,
      showHostMatrix: false,
      soundEnabled: true,
      activeView: 'stage',
    };

    try {
      localStorage.setItem(ROTATION_KEY, JSON.stringify(state));
    } catch {
      return { ok: false, reason: '브라우저 저장소에 기록하지 못했어요.' };
    }

    return {
      ok: true,
      count: participants.length,
      maleCount: males.length,
      femaleCount: females.length,
      rounds: schedule.length,
      sessionTitle: session.title,
    };
  }

  function getRotationSummary() {
    try {
      const raw = localStorage.getItem(ROTATION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        title: parsed?.event?.title || '진행 중인 모임',
        location: parsed?.event?.location || '',
        date: parsed?.event?.date || '',
        participants: Array.isArray(parsed?.participants) ? parsed.participants.length : 0,
        rounds: Array.isArray(parsed?.schedule) ? parsed.schedule.length : 0,
        resultsRevealed: Boolean(parsed?.resultsRevealed),
      };
    } catch {
      return null;
    }
  }

  return {
    AVATAR_COLORS,
    DEFAULT_SESSIONS,
    DEFAULT_APPLICATIONS,
    ROTATION_KEY,
    escapeHtml,
    showToast,
    formatDateLabel,
    getSessions,
    saveSessions,
    getBizInfo,
    saveBizInfo,
    getApplications,
    saveApplications,
    addApplication,
    updateApplication,
    deleteApplication,
    resetDemoData,
    getSessionCounts,
    getStatusMeta,
    exportSessionToRotationApp,
    getRotationSummary,
  };
})();
