/* 부산 설렘 — 20대 소규모 로테이션 소개팅 데이터, 배정, 매칭, 사운드 */

const STORAGE_KEY = 'busan_seollem_rotation_v2';

const AVATAR_COLORS = [
  '#F06A5B', // 코랄 피치
  '#4A90B8', // 광안 바다 블루
  '#F29A63', // 노을 애프리콧
  '#3D8E7A', // 민트 세이지
  '#8C77C4', // 라벤더 더스크
  '#E07B91', // 로즈 블러시
  '#56A3B8', // 해운대 틸
  '#D98A4E', // 샌드 앰버
];

const VIBE_OPTIONS = [
  '말이 잘 통해요',
  '웃는 게 예뻐요',
  '편안한 분위기',
  '취향이 비슷해요',
  '리액션 좋아요',
  '또 만나고 싶어요',
];

const TOPIC_CATEGORIES = ['전체', '부산 토크', '가볍게', '연애관', '밸런스게임'];

const DEFAULT_TOPICS = [
  // 부산 토크
  { id: 'b1', category: '부산 토크', text: '부산에서 제일 좋아하는 나만의 최애 데이트 코스는 어디예요? (광안리·전포·해운대 등)' },
  { id: 'b2', category: '부산 토크', text: '서면이나 전포에서 친구한테 꼭 데려가고 싶은 찐 카페나 맛집 하나만 추천해 주세요!' },
  { id: 'b3', category: '부산 토크', text: '주말에 주로 부산 어느 동네 쪽에 자주 출몰(?)하는 편이세요?' },
  { id: 'b4', category: '부산 토크', text: '사직야구장 직관 가보셨나요? 야구 좋아하세요, 아니면 다른 응원 스포츠가 있어요?' },
  { id: 'b5', category: '부산 토크', text: '기장 바다 드라이브 vs 광안리 노을 산책, 오늘 당장 가고 싶은 쪽은 어디예요?' },
  { id: 'b6', category: '부산 토크', text: '부산 살아서 진짜 좋다고 느끼는 순간 하나 꼽자면요?' },

  // 가볍게
  { id: 't1', category: '가볍게', text: '요즘 퇴근하거나 수업 끝나고 기분 확 좋아지는 나만의 소확행은 뭐예요?' },
  { id: 't2', category: '가볍게', text: '최근에 제일 재밌게 본 영화나 드라마, 유튜브 채널이 있다면 알려주세요!' },
  { id: 't3', category: '가볍게', text: '이번 주말에 딱 하루 아무 약속 없이 자유시간이 생기면 뭐 하고 싶어요?' },
  { id: 't4', category: '가볍게', text: '친구들이 나한테 자주 하는 말이나 성격 표현이 있나요?' },
  { id: 't5', category: '가볍게', text: '요즘 꽂혀 있는 음식이나 디저트 메뉴가 있어요?' },

  // 연애관
  { id: 't6', category: '연애관', text: '마음에 드는 사람이 생기면 먼저 다가가는 편이에요, 신호를 기다리는 편이에요?' },
  { id: 't7', category: '연애관', text: '첫 데이트로 제일 설레는 코스는 어떤 느낌이에요?' },
  { id: 't8', category: '연애관', text: '연인 사이에서 제일 중요하다고 생각하는 사소한 포인트 하나는?' },
  { id: 't9', category: '연애관', text: '연락 템포는 어떤 스타일이 제일 편하세요? (틈틈이 카톡 vs 저녁 통화 등)' },
  { id: 't10', category: '연애관', text: '같이 있으면 자꾸 웃게 되는 사람, 어떤 점이 제일 매력적이라고 느끼세요?' },

  // 밸런스게임
  { id: 't11', category: '밸런스게임', text: '데이트 선택: 광안리 바닷가 산책 vs 전포 감성 카페·소품샵 투어?' },
  { id: 't12', category: '밸런스게임', text: '여행 스타일: 꼼꼼하게 다 짠 계획형 vs 발길 닿는 대로 즉흥형?' },
  { id: 't13', category: '밸런스게임', text: '주말 오전: 일찍 만나 브런치 먹기 vs 오후 늦게 만나 야경 보기?' },
  { id: 't14', category: '밸런스게임', text: '연애 스타일: 나랑 닮아서 편안한 사람 vs 조금 달라서 궁금한 사람?' },
  { id: 't15', category: '밸런스게임', text: '음식 취향: 돼지국밥에 정구지 듬뿍 vs 밀면은 역시 비빔밀면?' },
];

const DEFAULT_PARTICIPANTS = [
  {
    id: 'a1',
    group: 'A',
    name: '민재',
    age: 26,
    area: '광안리',
    job: '브랜드 디자이너',
    bio: '퇴근하고 광안리 노을 보며 러닝하는 걸 좋아해요. 편하게 웃으면서 얘기해요!',
    tags: ['러닝', '카페투어', '사진'],
    color: '#4A90B8',
  },
  {
    id: 'a2',
    group: 'A',
    name: '태윤',
    age: 27,
    area: '전포',
    job: '소프트웨어 개발자',
    bio: '전포동 숨은 맛집 찾는 게 취미고, 사직 직관도 자주 가요.',
    tags: ['야구직관', '맛집투어', '보드게임'],
    color: '#3D8E7A',
  },
  {
    id: 'a3',
    group: 'A',
    name: '시우',
    age: 25,
    area: '경성대·부경대',
    job: '대학생 (미디어)',
    bio: '영화랑 음악 좋아해서 공감되는 분 만나면 밤새 얘기할 수 있어요 :)',
    tags: ['영화', '산책', '카페투어'],
    color: '#56A3B8',
  },
  {
    id: 'b1',
    group: 'B',
    name: '지우',
    age: 24,
    area: '전포',
    job: 'UX 디자이너',
    bio: '전포 카페거리 소품샵 구경하고 드립커피 마시는 주말을 제일 좋아해요.',
    tags: ['카페투어', '사진', '전시회'],
    color: '#F06A5B',
  },
  {
    id: 'b2',
    group: 'B',
    name: '서아',
    age: 26,
    area: '해운대',
    job: '콘텐츠 마케터',
    bio: '잘 웃고 리액션 좋다는 말 자주 들어요! 롯데 야구랑 바다 드라이브 좋아해요.',
    tags: ['야구직관', '드라이브', '맛집투어'],
    color: '#E07B91',
  },
  {
    id: 'b3',
    group: 'B',
    name: '예린',
    age: 25,
    area: '광안리',
    job: '물리치료사',
    bio: '아침에 온천천이나 광안리 산책하는 거 좋아해요. 다정하고 편한 분 좋아요.',
    tags: ['러닝', '산책', '영화'],
    color: '#F29A63',
  },
];

function createDefaultState() {
  const participants = DEFAULT_PARTICIPANTS.map((p) => ({ ...p, tags: [...p.tags] }));
  const schedule = generateRotationSchedule(participants);
  return {
    event: {
      title: '전포 노을 3:3 로테이션',
      date: '2026-12-29',
      location: '전포 카페거리 · 아늑한 라운지',
      roundMinutes: 7,
      breakMinutes: 2,
      maxPicks: 2,
    },
    participants,
    schedule,
    currentRound: 0,
    timer: {
      phase: 'talk',
      remainingSec: 7 * 60,
      running: false,
    },
    topics: DEFAULT_TOPICS.map((t) => ({ ...t })),
    topicCategory: '부산 토크',
    currentTopicId: DEFAULT_TOPICS[0].id,
    notes: {
      b1: {
        a1: {
          rating: 5,
          vibes: ['말이 잘 통해요', '편안한 분위기'],
          memo: '광안리 카페랑 사진 취향이 완전 비슷해서 시간 가는 줄 몰랐음!',
        },
      },
      a1: {
        b1: {
          rating: 5,
          vibes: ['웃는 게 예뻐요', '또 만나고 싶어요'],
          memo: '전포 소품샵 같이 가보고 싶다 :)',
        },
      },
    },
    picks: {},
    submitted: {},
    selectedViewerId: 'b1',
    resultsRevealed: false,
    showHostMatrix: false,
    soundEnabled: true,
    activeView: 'stage',
  };
}

/**
 * 중복 없는 이분 그래프 로테이션 배정 (원형 시프트 방식)
 * - 인원이 달라도 작은 쪽에 null(휴식) 슬롯을 추가해 모두 한 번씩 만나도록 보장
 */
function generateRotationSchedule(participants) {
  const groupA = participants.filter((p) => p.group === 'A').map((p) => p.id);
  const groupB = participants.filter((p) => p.group === 'B').map((p) => p.id);

  if (groupA.length === 0 || groupB.length === 0) {
    return [];
  }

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

      if (aId && bId) {
        pairs.push({ table: tableNum++, aId, bId });
      } else if (aId) {
        resting.push(aId);
      } else if (bId) {
        resting.push(bId);
      }
    }

    rounds.push({ round: r + 1, pairs, resting });
  }

  return rounds;
}

/**
 * 상호 매칭 계산기
 */
function calculateMatches(participants, picks) {
  const byId = Object.fromEntries(participants.map((p) => [p.id, p]));
  const groupA = participants.filter((p) => p.group === 'A');
  const matches = [];

  for (const a of groupA) {
    const aPicks = picks[a.id] || [];
    aPicks.forEach((bId, idxA) => {
      const b = byId[bId];
      if (!b) return;
      const bPicks = picks[b.id] || [];
      const idxB = bPicks.indexOf(a.id);
      if (idxB !== -1) {
        const rankA = idxA + 1;
        const rankB = idxB + 1;
        const score = rankA + rankB;
        matches.push({
          a,
          b,
          rankA,
          rankB,
          score,
          isDestiny: rankA === 1 && rankB === 1,
        });
      }
    });
  }

  matches.sort((x, y) => x.score - y.score || x.rankA - y.rankA);
  return matches;
}

/**
 * Web Audio API 차임벨 (외부 파일 불필요)
 */
const SoundFX = (() => {
  let ctx = null;

  function ensureContext() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, startOffset, duration, volume = 0.08, type = 'sine') {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    playRoundBell(enabled) {
      if (!enabled) return;
      playTone(523.25, 0, 0.65, 0.08);
      playTone(659.25, 0.13, 0.75, 0.07);
      playTone(783.99, 0.26, 0.95, 0.06);
    },
    playWarning(enabled) {
      if (!enabled) return;
      playTone(587.33, 0, 0.3, 0.06);
      playTone(659.25, 0.18, 0.32, 0.05);
    },
    playBreakBell(enabled) {
      if (!enabled) return;
      playTone(440, 0, 0.5, 0.07);
      playTone(523.25, 0.16, 0.65, 0.06);
    },
    playMatchFanfare(enabled) {
      if (!enabled) return;
      playTone(523.25, 0, 0.4, 0.08);
      playTone(659.25, 0.11, 0.45, 0.08);
      playTone(783.99, 0.22, 0.6, 0.08);
      playTone(1046.5, 0.35, 1.1, 0.09);
    },
  };
})();
