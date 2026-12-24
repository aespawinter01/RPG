// 떡상 용사 규칙 엔진 v2: 화면 코드 없이 상태만 바꾼다. 상태(run)는 순수 JSON.
const Engine = (() => {
  const T = typeof STORIES !== 'undefined' ? STORIES : require('./stories.js');
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const pick = a => a[Math.floor(rnd(a.length))];
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 0.58;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  const VOL = [.12, .085, .15];
  const EFF = ['피해', '방어', '흡수'];
  const STAT = ['힘', '민첩', '마력', '운'];
  // st: 힘, 민첩, 마력, 운. main: 공격 종목이 쓰는 능력치
  const CLASSES = [
    { id: 'rogue', n: '도적', hp: 56, cost: 0, st: [4, 9, 3, 5], main: 1, sk: ['단검', '연막', '흡혈'], p: '3턴 안에 팔면 위력 +20%. 민첩에 따라 한 번 더 찌른다', a: '바꿔치기', ad: '고른 종목의 가격을 가장 비싼 종목과 맞바꾼다', cd: 6 },
    { id: 'knight', n: '검사', hp: 74, cost: 600, st: [9, 2, 3, 4], main: 0, sk: ['검', '방패', '투지'], p: '들고 있는 턴마다 위력 +7% (최대 +42%). 욕심이 절반만 쌓인다', a: '버티기', ad: '방어도 +10, 다음 하락을 70% 줄인다', cd: 5 },
    { id: 'mage', n: '마법사', hp: 48, cost: 2000, st: [2, 4, 10, 4], main: 2, sk: ['화염', '보호막', '생명'], p: '공매도(값이 떨어지면 버는 투자): 떨어진 폭의 60%를 이익으로 계산해서 판다', a: '운석', ad: '100 밑으로 떨어진 만큼 모아서 적에게 떨어뜨린다', cd: 5 },
    { id: 'archer', n: '궁수', hp: 54, cost: 4000, st: [4, 8, 3, 6], main: 1, sk: ['활', '함정', '정령'], p: '떡상 배율 +0.7배. 떡상이 아니면 위력 -15%', a: '조준', ad: '고른 종목이 다음 턴에 반드시 오른다', cd: 5 },
    { id: 'berserk', n: '광전사', hp: 80, cost: 6500, st: [10, 3, 1, 2], main: 0, sk: ['도끼', '가죽', '피'], p: '체력을 잃을수록 위력 증가 (최대 +70%)', a: '피의 대출', ad: '체력 9를 내고 고른 종목을 35% 올린다', cd: 3 },
    { id: 'gambler', n: '도박사', hp: 56, cost: 9000, st: [3, 4, 3, 10], main: 3, sk: ['카드', '칩', '행운'], p: '팔 때마다 동전 던지기: 55%로 1.8배, 45%로 0.6배', a: '올인', ad: '고른 종목이 반반 확률로 1.9배 또는 0.45배', cd: 4 },
    { id: 'priest', n: '성직자', hp: 66, cost: 12000, st: [5, 2, 8, 5], main: 2, sk: ['철퇴', '성벽', '축복'], p: '보유할 때마다 체력 2 회복', a: '구제 금융', ad: '(망할 뻔한 곳에 돈 대 주기) 100 밑의 종목을 모두 100으로 되돌리고 체력 6 회복', cd: 7 },
  ];
  const LEVELS = [{ n: '평시장', m: 1, pay: 1 }, { n: '하락장', m: 1.25, pay: 1.6 }, { n: '대공황', m: 1.55, pay: 3 }];
  const ENEMIES = [
    { n: '횡보 슬라임', hp: 62, atk: 11, every: 3, vol: .65, market: '횡보장', d: '횡보는 옆걸음이라는 뜻. 차트가 잘 안 움직인다' },
    { n: '작전 고블린', hp: 98, atk: 15, every: 3, drift: .04, risk: 8, market: '작전주', d: '작전주는 누가 일부러 띄운 주식. 잘 오르지만 폭락 위험 +8%' },
    { n: '널뛰기 박쥐', hp: 135, atk: 14, every: 2, vol: 1.7, market: '급등락장', d: '모든 종목이 크게 출렁인다' },
    { n: '거품왕 두꺼비', hp: 225, atk: 33, every: 4, drift: .08, risk: 6, riskMul: 1.5, market: '거품장', boss: 1, d: '값이 실제보다 부풀었다. 무섭게 오르고 무섭게 터진다' },
    { n: '공포 유령', hp: 235, atk: 27, every: 3, vol: 1.25, market: '공포장', fear: 5, d: '떨어진 종목 하나마다 유령이 체력 5 회복' },
    { n: '세금 골렘', hp: 300, atk: 33, every: 3, market: '과세장', tax: 1, d: '세금을 떼 간다. 떡상이 아닌 매도는 위력 -25%' },
    { n: '큰손 고래', hp: 370, atk: 37, every: 3, vol: 1.25, market: '큰손장', slam: 4, d: '큰손은 돈 많은 투자자. 4턴마다 한 종목을 마구 팔아 30% 폭락' },
    { n: '폭락 드래곤', hp: 540, atk: 43, every: 3, drift: -.02, market: '폭락장', slam: 4, slamAll: 1, boss: 1, d: '4턴마다 불을 뿜어 전 종목 25% 폭락' },
  ];
  // 부하 몬스터. hp·atk는 그 층 우두머리 기준 배수, from은 나오기 시작하는 층
  const MINIONS = [
    { n: '동전 쥐', hp: .8, atk: .8, every: 2, from: 0, d: '때릴 때마다 골드를 5씩 훔친다' },
    { n: '개미 병정', hp: .7, atk: 1, every: 2, from: 0, d: '약하지만 자주 때린다' },
    { n: '저금통 돼지', hp: 1.4, atk: .8, every: 4, from: 0, d: '잡으면 골드를 듬뿍 떨어뜨린다' },
    { n: '손절 선인장', hp: 1.1, atk: .8, every: 3, from: 1, d: '때리면 가시에 찔려 체력 3을 잃는다' },
    { n: '약장수 버섯', hp: 1, atk: .7, every: 3, from: 1, d: '때릴 때마다 약을 먹고 체력을 15% 회복한다' },
    { n: '폭탄 도깨비', hp: .8, atk: 2.5, every: 5, from: 2, d: '5턴 안에 못 잡으면 크게 터진다' },
    { n: '빚쟁이 해골', hp: 1, atk: .8, every: 3, from: 2, d: '때릴 때마다 이자가 붙어 25%씩 세진다' },
    { n: '감시자 눈알', hp: .9, atk: .7, every: 3, from: 3, d: '때리면서 가장 비싼 종목을 12% 떨어뜨린다' },
  ];
  const ORDER = [0, 2, 1]; // 부하, 부하, 마지막에 우두머리
  const HPS = .3, ATS = .8, HPL = .64, ATL = 1.05; // 부하와 우두머리의 체력·공격 비율
  const MULT = [1, 1.15, 1.35, 1.6, 2, 2.4, 3, 4.5];
  // 증강: [이름, 설명, 등급(0 안전, 1 고위험, 2 극과극), 위험(1~5), 수익(1~5)]
  const AUGS = {
    cut: ['손절 붕대', '손절(손해 보고 팔기)해도 위력이 줄지 않는다', 0, 1, 2],
    insure: ['폭락 보험증', '종목이 15% 넘게 떨어질 때마다 체력 5 회복', 0, 1, 2],
    hold: ['존버 반지', '보유할 때마다 방어도 +5', 0, 1, 2],
    brake: ['서킷 브레이커', '(급락을 막는 안전장치) 한 턴에 20% 넘게 떨어지지 않는다', 0, 1, 2],
    seat: ['VIP 객장석', '(증권사 특별석) 전투를 방어도 15로 시작', 0, 1, 2],
    bond: ['국채', '(나라에 돈 빌려주고 이자 받기) 이길 때마다 가진 골드의 15% 이자 (최대 40)', 0, 1, 2],
    index: ['인덱스 펀드', '(여러 종목을 골고루 담기) 오르내림이 0.7배로 잔잔해지고, 폭락 위험 -6%p', 0, 1, 1],
    div: ['배당 주머니', '(주주에게 나눠 주는 돈) 팔 때마다 6골드', 0, 1, 1],
    herb: ['비상약', '최대 체력 +16, 체력 16 회복', 0, 1, 1],
    note: ['탐정 수첩', '소문마다 진짜일 확률을 정확히 알려 준다', 0, 1, 3],
    bucket: ['물타기 양동이', '물타기(싸졌을 때 더 사기) 비용 절반', 0, 1, 2],
    ipo: ['공모주 우선권', '(새로 나온 주식을 먼저 사는 권리) 새로 시작하는 종목이 120에서 출발', 0, 1, 2],
    lever: ['레버리지 3배', '(빚내서 크게 걸기) 위력 +55%. 오르내림 1.6배, 폭락 위험 +8%p', 1, 4, 4],
    glass: ['유리 대포', '위력 +75%. 받는 피해 +60%', 1, 4, 4],
    half: ['몰빵', '(한곳에 전부 걸기) 모든 위력 2배. 최대 체력이 절반이 된다', 1, 5, 5],
    loan: ['사채', '(이자가 무서운 빚) 즉시 150골드. 전투마다 체력 14를 잃고 시작', 1, 4, 3],
    blood: ['피의 계약', '떡상 배율 +1.2배. 떡상이 아닌 매도는 내 체력 -6', 1, 4, 4],
    bubble: ['거품 제조기', '(실제보다 부풀려진 값) 모든 종목 매 턴 +7%. 폭락 위험 2배', 1, 4, 4],
    one: ['한방주의', '200 이상에서 팔면 3.5배. 그 밑은 0.7배', 1, 4, 5],
    margin: ['미수 거래', '(외상으로 주식 사기) 모든 종목을 2주 더 들고 시작. 손해 보고 팔면 위력 0', 1, 4, 5],
    three: ['3연상 부적', '(3연상: 3번 연속 오름) 3번 연속 오른 종목은 위력 2.2배. 아니면 0.85배', 1, 3, 4],
    ghost: ['상폐 복권', '종목이 상장폐지(거래 중단)될 때마다 적에게 피해 70', 1, 3, 4],
    roul: ['러시안 룰렛', '팔 때 5/6 확률로 1.7배, 1/6 확률로 위력 0에 내 체력 -15', 2, 5, 4],
    jack: ['잭팟 머신', '팔 때 12% 확률로 위력 7배. 평소에는 0.9배', 2, 3, 5],
    coin: ['운명의 동전', '전투마다 동전 던지기. 앞면이면 위력 2.2배, 뒷면이면 0.6배', 2, 5, 5],
    yolo: ['인생 한방', '최대 체력이 1이 된다. 위력 3.5배, 회피 +35%p', 2, 5, 5],
    dbl: ['더블 오어 낫싱', '(두 배 아니면 빈손) 정산 금액 2배. 죽으면 0골드', 2, 5, 5],
    wave: ['시장 쓰나미', '(해일처럼 덮치는 시장) 3턴마다 종목마다 +80% 아니면 -45%', 2, 5, 5],
    swap: ['영혼 거래', '체력 25를 내고 용병 전원 2주씩 받는다', 2, 4, 4],
  };
  const MERCS = [
    { n: '리나', job: '쌍단검', per: 1, d: '매 턴 주당 1 피해' },
    { n: '바르', job: '문지기', per: 3, d: '전투 시작 때 주당 방어도 3' },
    { n: '모르', job: '비관론자', per: 3, d: '종목이 15% 넘게 떨어지면 주당 3 피해' },
    { n: '소이', job: '약초꾼', per: 2, d: '이기면 주당 체력 2 회복' },
  ];
  const MAXSH = 5, DELIST = 25, DAYS = 3;
  const has = (r, id) => r.relics.includes(id);
  const mkt = r => ENEMIES[r.floor];
  const foe = f => f.k < 8 ? ENEMIES[f.k] : MINIONS[f.k - 8];
  const alive = r => r.b.foes.filter(f => f.hp > 0);
  const C = r => CLASSES[r.cls], L = r => LEVELS[r.lv];

  // ---- 소문 ----
  // 이름 뒤의 조사를 받침에 맞춘다
  const PAIR = { 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를'], 은: ['은', '는'], 는: ['은', '는'] };
  const bat = w => (w.charCodeAt(w.length - 1) - 44032) % 28 > 0;
  const fill = (t, w) => t.replace(/\{[WN]\}(이랑|로|이었|였|[이가을를은는](?=[\s,.]|$))?/g, (_, p) => w + (!p ? '' : p === '이랑' ? (bat(w) ? '이랑' : '랑') : p === '로' ? (bat(w) && (w.charCodeAt(w.length - 1) - 44032) % 28 !== 8 ? '으로' : '로') : p === '였' || p === '이었' ? (bat(w) ? '이었' : '였') : PAIR[p][bat(w) ? 0 : 1]));
  // 최근에 들은 이야기는 다시 나오지 않는다
  let heard = [];
  function tell(list, word, up) {
    const si = Math.floor(rnd(T.speakers.length)), sp = T.speakers[si], L0 = up ? list.up : list.dn;
    const fresh = L0.filter(x => !heard.includes(x[0])), st = pick(fresh.length ? fresh : L0);
    heard.push(st[0]); if (heard.length > 40) heard.shift();
    const real = clamp(sp.b + st[1], 6, 94), ok = rnd(100) < real;
    return { sp: si, base: sp.b, real, ok, up, lead: pick(sp.i), e: fill(st[0], word), sum: fill(st[2], word), head: st[3] ? fill(st[3], word) : '', ask: null };
  }
  function second(R) {
    let i; do i = Math.floor(rnd(T.speakers.length)); while (i === R.sp);
    const right = rnd(100) < T.speakers[i].b, yes = right === R.ok;
    R.ask = { sp: i, base: T.speakers[i].b, yes, t: pick(yes ? T.agree : T.deny) };
  }
  const askCost = r => 6 + r.floor * 2;
  function ask(r, R) { if (!R || R.ask || r.gold < askCost(r)) return false; r.gold -= askCost(r); second(R); return true; }

  // ---- 종목 ----
  const candle = (o, c, v) => ({ o, c, hi: Math.max(o, c) * (1 + rnd(v * .5)), lo: Math.min(o, c) * (1 - rnd(v * .5)) });
  // 처음 들고 시작하는 주식 수 = 투자해 둔 능력치 주식(판 내내 유지) + 물타기한 주식(그 층 동안 유지)
  const shares = (r, i, w = 0) => Math.min(MAXSH, r.ab[i] + (has(r, 'margin') ? 2 : 0) + w);
  const abCost = (r, i) => 24 + (r.ab[i] - 1) * 22 + r.floor * 4;
  function invest(r, i, d) {
    if (r.phase !== 'prep' && r.phase !== 'camp') return false;
    if (d > 0) { const c = abCost(r, i); if (r.ab[i] >= MAXSH || r.gold < c) return false; r.gold -= c; r.ab[i]++; r.now[i]++; return true; }
    if (r.now[i] < 1) return false; r.ab[i]--; r.now[i]--; r.gold += abCost(r, i); return true; // 이번에 산 것만 무른다
  }
  const enter = r => { if (r.phase === 'prep') startBattle(r); };
  const ipoAt = r => has(r, 'ipo') ? 120 : 100;
  function newStock(r, i) {
    const p = ipoAt(r), h = []; let c = p;
    for (let k = 0; k < 9; k++) { const o = clamp(c / (1 + gauss() * .06), 60, 150); h.unshift(candle(o, c, .06)); c = o; }
    return { p, avg: 100, sh: shares(r, i), w: 0, trend: 0, h, held: 0, up: 0, halt: 0, i };
  }
  function relist(r, s) {
    s.p = ipoAt(r); s.avg = 100; s.sh = shares(r, s.i, s.w); s.trend = 0; s.held = 0; s.up = 0; s.halt = 0;
    s.h.push({ o: s.p, c: s.p, hi: s.p, lo: s.p, ipo: 1 });
  }
  function setPrice(s, p) { const o = s.p; s.p = Math.max(5, Math.round(p)); s.h.push(candle(o, s.p, .04)); if (s.h.length > 40) s.h.shift(); return s.p / o - 1; }

  function newMerc(i) { const p = Math.round(rnd(16, 26)); const m = { p, own: 0, last: 0, h: [], old: null }; let c = p; for (let k = 0; k < 6; k++) { m.h.unshift(Math.round(c)); c = clamp(c * (1 + gauss() * .14), 8, 45); } mercRumor(m, i); return m; }
  function mercRumor(m, i) { const was = m.R && m.R.e; do m.R = tell(T.merc, MERCS[i].n, rnd() < .5); while (m.R.e === was); m.mag = rnd(.18, .62); }
  function day(r) {
    r.mercs.forEach((m, i) => {
      const o = m.p, dir = m.R.ok === m.R.up;
      let f = 1 + m.mag * (m.R.ok ? 1 : .6); if (!dir) f = 1 / f;
      m.p = clamp(Math.round(m.p * f * (1 + gauss() * .06)), 5, 140); if (m.p === o) m.p += dir ? 1 : -1;
      m.last = m.p / o - 1; m.h.push(m.p); if (m.h.length > 12) m.h.shift(); m.old = m.R; mercRumor(m, i);
    });
  }
  function nextDay(r) { if (r.phase !== 'camp' || r.days <= 0) return false; r.days--; day(r); return true; }

  function newRun(cls, lv = 0) {
    const c = CLASSES[cls];
    const r = { v: 2, st: [...c.st], cls, lv, hp: c.hp, max: c.hp, gold: 110, floor: 0, relics: [], ab: [1, 1, 1], now: [0, 0, 0], phase: 'prep', stats: { best: 0, crit: 0, crash: 0, turns: 0 } };
    r.mercs = MERCS.map((_, i) => newMerc(i));
    return r;
  }
  function startBattle(r) {
    const e = ENEMIES[r.floor], m = L(r).m * (1.15 + .23 * r.floor), am = .95 + .065 * r.floor; // 투자한 주식만큼 깊은 층일수록 단단하다
    const pool = MINIONS.map((_, i) => i).filter(i => MINIONS[i].from <= r.floor).sort(() => rnd() - .5);
    const mk = (k, hp, atk, every, cd) => ({ k, hp: Math.round(hp * m), max: Math.round(hp * m), atk: atk * am, every, cd, grow: 1 });
    const sub = (i, cd) => { const x = MINIONS[i]; return mk(8 + i, e.hp * HPS * x.hp, e.atk * ATS * x.atk, x.every, Math.max(cd, i === 5 ? 5 : 1)); };
    const foes = [sub(pool[0], 2), mk(r.floor, e.hp * HPL, e.atk * ATL, e.every, e.every), sub(pool[1], 3)];
    r.phase = 'battle'; r.now = [0, 0, 0];
    r.b = { foes, tg: 0, block: 0, slam: e.slam || 0, slamAt: Math.floor(rnd(3)), turn: 0, rumor: null, skill: 2, rage: 0, guard: 0, aim: -1, coin: 0, st: [0, 1, 2].map(i => newStock(r, i)) };
    r.b.block = (has(r, 'seat') ? 15 : 0) + r.mercs[1].own * MERCS[1].per;
    if (has(r, 'loan')) r.hp = Math.max(1, r.hp - 14);
    if (has(r, 'coin')) r.b.coin = rnd() < .5 ? 1 : -1;
    makeRumor(r, 1);
  }
  function makeRumor(r, force) {
    if (!force && rnd() > .7) return;
    const open = r.b.st.filter(s => !s.halt); if (!open.length) return;
    const s = pick(open), R = tell(T.stock, C(r).sk[s.i], rnd() < .5);
    R.s = s.i; R.in = 1 + Math.floor(rnd(3)); r.b.rumor = R;
  }
  // 연속으로 보유할수록 쌓이는 폭락 위험(%p). 팔거나 폭락이 터지면 0으로 돌아간다. 검사는 절반
  const greedOf = (r, n) => Math.min(20, 4 * n) * (C(r).id === 'knight' ? .5 : 1);
  const greed = r => greedOf(r, r.b.greed || 0);
  function risk(r, s) {
    const e = mkt(r); if (s.halt) return 0;
    let v = 5 + (e.risk || 0) + Math.max(0, s.p - 100) * .17 * (e.riskMul || 1) - r.st[3] * .4;
    if (has(r, 'lever')) v += 8; if (has(r, 'index')) v -= 6; if (has(r, 'bubble')) v = Math.max(3, v) * 2;
    return Math.round(clamp(Math.max(1, v) + greed(r), 1, 80));
  }
  const dodge = r => Math.min(75, r.st[1] * 2 + (has(r, 'yolo') ? 35 : 0));
  // 확률 효과(도박사 동전, 룰렛, 잭팟)를 뺀 위력
  function quote(r, s) {
    const e = mkt(r), c = C(r), id = c.id;
    let p = s.p, short = false;
    if (id === 'mage' && s.p < s.avg) { p = s.avg + (s.avg - s.p) * .6; short = true; }
    const ratio = p / s.avg, crit = ratio >= 1.4, loss = ratio < .97;
    let v = p / 10 * (1 + .5 * (s.sh - 1));
    v *= s.i === 0 ? .7 + .05 * r.st[c.main] : s.i === 1 ? .85 + .035 * r.st[0] : .75 + .05 * r.st[2];
    if (crit) v *= 1.5 + (id === 'archer' ? .7 : 0) + (has(r, 'blood') ? 1.2 : 0); else if (id === 'archer') v *= .85;
    if (loss) v *= has(r, 'margin') ? 0 : has(r, 'cut') ? 1 : .6;
    if (id === 'rogue' && s.held <= 3) v *= 1.2;
    if (id === 'knight') v *= 1 + .07 * Math.min(6, s.held);
    if (id === 'berserk') v *= 1 + .7 * (1 - r.hp / r.max);
    if (has(r, 'lever')) v *= 1.55; if (has(r, 'glass')) v *= 1.75; if (has(r, 'half')) v *= 2; if (has(r, 'yolo')) v *= 3.5; if (has(r, 'jack')) v *= .9;
    if (has(r, 'one')) v *= s.p >= 200 ? 3.5 : .7;
    if (has(r, 'three')) v *= s.up >= 3 ? 2.2 : .85;
    if (r.b.coin) v *= r.b.coin > 0 ? 2.2 : .6;
    if (e.tax && !crit) v *= .75;
    v = Math.round(v); if (!(loss && has(r, 'margin'))) v = Math.max(1, v);
    return { v, crit, loss, short, ratio, ...split(s.i, v) };
  }
  // 손절에서 배운다: 10% 넘게 손해 보고 팔면 그 종목의 능력치 +1, 35% 넘으면 +2. 한 층에 LEARN까지, 판이 끝날 때까지 유지
  const LEARN = 2;
  const statOf = (r, i) => i === 0 ? C(r).main : i === 1 ? 0 : 2;
  function lesson(r, i, q) {
    if (!q || !q.loss || q.short) return 0;
    const k = statOf(r, i), d = q.ratio <= .65 ? 2 : q.ratio <= .9 ? 1 : 0;
    return Math.max(0, Math.min(d, LEARN - (r.b.learn || 0), 20 - r.st[k]));
  }
  const split = (i, v) => ({ dmg: i === 0 ? v : i === 2 ? Math.round(v * .5) : 0, block: i === 1 ? v : 0, heal: i === 2 ? Math.round(v * .4) : 0 });
  const waterCost = (r, s) => Math.max(1, Math.round(s.p * .2 * (has(r, 'bucket') ? .5 : 1)));
  function can(r, a, i) {
    const s = r.b.st[i], id = C(r).id;
    if (a === 'hold') return true;
    if (a === 'skill') {
      if (r.b.skill > 0) return false;
      if (id === 'knight' || id === 'priest' || id === 'mage') return true;
      if (s.halt) return false;
      if (id === 'rogue') return r.b.st.some(x => x !== s && !x.halt && x.p > s.p);
      if (id === 'berserk') return r.hp > 9;
      return true;
    }
    if (s.halt) return false;
    return a === 'sell' || (s.sh < MAXSH && r.gold >= waterCost(r, s));
  }
  const dead = r => !alive(r).length;
  // 지금 나와 있는 몬스터를 때린다. 쓰러지면 다음 몬스터가 나온다
  function hurt(r, d, ev, who) {
    const b = r.b, i = b.tg, f = b.foes[i]; d = Math.min(Math.round(d), f.hp); if (d <= 0) return;
    f.hp -= d; ev.push({ t: 'dmg', d, who, f: i }); if (f.hp <= 0) fall(r, i, ev);
  }
  function fall(r, i, ev, boom) {
    const f = r.b.foes[i], g = boom ? 0 : f.k === 10 ? 16 + r.floor * 3 : 3; r.gold += g; ev.push({ t: 'kill', f: i, g, boom });
    if (!dead(r)) { r.b.tg = now(r); r.b.fresh = 1; ev.push({ t: 'next', f: r.b.tg }); }
  }
  const now = r => ORDER.find(i => r.b.foes[i].hp > 0) ?? 1;
  const wave = r => ORDER.indexOf(r.b.tg) + 1;
  function heal(r, d, ev) { d = Math.min(d, r.max - r.hp); if (d > 0) { r.hp += d; ev.push({ t: 'heal', d }); } }
  function self(r, d, ev, why) { r.hp -= d; ev.push({ t: 'self', d, why }); return r.hp <= 0; }
  function die(r, ev) { r.hp = 0; r.phase = 'dead'; r.payout = has(r, 'dbl') ? 0 : Math.round(assets(r) * .1); ev.push({ t: 'dead' }); return ev; }
  function mend(r, i, d, ev) { const f = r.b.foes[i]; d = Math.min(f.max - f.hp, Math.round(d)); if (f.hp > 0 && d > 0) { f.hp += d; ev.push({ t: 'eheal', d, f: i }); } }
  function delist(r, s, ev) {
    s.halt = 2; s.w = 0; s.sh = shares(r, s.i); ev.push({ t: 'delist', i: s.i }); if (has(r, 'ghost')) hurt(r, 70, ev, '상폐 복권');
  }
  function skill(r, i) {
    const b = r.b, s = b.st[i], c = C(r), ev = [{ t: 'skill', id: c.id, i }];
    b.skill = c.cd;
    const mv = (x, p) => { const o = x.p, pct = setPrice(x, p); ev.push({ t: 'jump', i: x.i, pct }); if (x.p > o) x.up++; if (x.p < DELIST) delist(r, x, ev); };
    if (c.id === 'rogue') { const t = b.st.filter(x => x !== s && !x.halt).sort((a, z) => z.p - a.p)[0], p = s.p; mv(s, t.p); mv(t, p); }
    if (c.id === 'knight') { b.guard = 1; b.block += 10; }
    if (c.id === 'mage') { const d = (8 + b.st.reduce((a, x) => a + (x.halt ? 90 : Math.max(0, 100 - x.p)), 0) * .3) * (.75 + .05 * r.st[2]) ; hurt(r, d, ev, '운석'); }
    if (c.id === 'archer') b.aim = i;
    if (c.id === 'berserk') { self(r, 9, ev, '피의 대출'); mv(s, s.p * 1.35); }
    if (c.id === 'gambler') { const w = rnd() < .5; ev.push({ t: 'allin', win: w }); mv(s, s.p * (w ? 1.9 : .45)); }
    if (c.id === 'priest') { b.st.forEach(x => { if (!x.halt && x.p < 100) mv(x, 100); }); heal(r, 6, ev); }
    if (dead(r)) return win(r, ev);
    return ev;
  }

  function act(r, a, i) {
    if (r.phase !== 'battle' || !can(r, a, i)) return [];
    if (a === 'skill') return skill(r, i);
    const b = r.b, e = mkt(r), c = C(r), ev = [];
    b.turn++; r.stats.turns++; if (b.skill > 0) b.skill--;
    if (a === 'sell') {
      const s = b.st[i], q = quote(r, s), tags = []; let v = q.v, ouch = 0; b.greed = 0;
      if (c.id === 'gambler') { const w = rnd() < .55; v *= w ? 1.8 : .6; tags.push(w ? '앞면 1.8배!' : '뒷면 0.6배'); }
      if (has(r, 'roul')) { if (rnd() < 1 / 6) { v = 0; ouch = 15; tags.push('탕! 불발'); } else v *= 1.7; }
      if (has(r, 'jack') && rnd() < .12) { v *= 7; tags.push('잭팟 7배!'); }
      if (has(r, 'blood') && !q.crit) ouch += 6;
      v = Math.round(v); const z = split(i, v), jackpot = tags.includes('잭팟 7배!');
      ev.push({ t: 'sell', i, crit: q.crit, loss: q.loss, ratio: q.ratio, v, ...z, tags, jackpot });
      r.stats.best = Math.max(r.stats.best, v); if (q.crit) r.stats.crit++;
      if (z.dmg) {
        const t = b.tg; if (b.foes[t].k === 11) ouch += 3; hurt(r, z.dmg, ev, 'hero');
      }
      if (c.id === 'rogue' && z.dmg && !ev.some(x => x.t === 'kill') && rnd() < r.st[1] * .04) { ev.push({ t: 'again' }); hurt(r, z.dmg * .6, ev, 'again'); }
      if (z.block) b.block += z.block;
      heal(r, z.heal, ev);
      const up = lesson(r, i, q); if (up) { const k = statOf(r, i); r.st[k] += up; b.learn = (b.learn || 0) + up; r.stats.learn = (r.stats.learn || 0) + up; ev.push({ t: 'learn', k, d: up }); }
      const gain = Math.max(0, Math.round((q.short ? s.avg - s.p : s.p - s.avg) * .1 * s.sh)) + (has(r, 'div') ? 6 : 0);
      if (gain) { r.gold += gain; ev.push({ t: 'gold', d: gain }); }
      relist(r, s);
      if (dead(r)) return win(r, ev);
      if (ouch && self(r, ouch, ev, '대가')) return die(r, ev);
    } else if (a === 'water') {
      const s = b.st[i], w = waterCost(r, s);
      r.gold -= w; s.avg = (s.avg * s.sh + s.p) / (s.sh + 1); s.sh++; s.w++; ev.push({ t: 'water', i, c: w });
    } else { if (has(r, 'hold')) b.block += 5; if (c.id === 'priest') heal(r, 2, ev); }

    let fired = null, slam = false;
    if (b.rumor && --b.rumor.in <= 0) { fired = b.rumor; b.rumor = null; }
    if (e.slam && --b.slam <= 0) { slam = true; b.slam = e.slam; }
    const at = b.slamAt; if (slam) b.slamAt = Math.floor(rnd(3));
    const wave = has(r, 'wave') && b.turn % 3 === 0; let falls = 0, big = 0;
    b.st.forEach((s, k) => {
      if (s.halt) { if (--s.halt === 0) { relist(r, s); ev.push({ t: 'ipo', i: k }); } return; }
      const base = VOL[k] * (e.vol || 1); let pct, crash = false, why = '';
      if (slam && (e.slamAll || at === k)) { pct = e.slamAll ? -.25 : -.3; crash = true; why = 'slam'; }
      else if (b.aim === k) { pct = rnd(.18, .36); why = 'aim'; }
      else if (fired && fired.s === k && fired.ok) { pct = fired.up ? rnd(.28, .55) : -rnd(.28, .45); why = 'rumor'; }
      else if (fired && fired.s === k && rnd() < .45) { pct = fired.up ? -rnd(.2, .36) : rnd(.2, .4); why = 'rumor'; }
      else if (wave) { pct = rnd() < .5 ? .8 : -.45; why = 'wave'; }
      else if (rnd(100) < risk(r, s)) { pct = -rnd(.3, .5); crash = true; why = 'crash'; }
      else { s.trend = clamp(s.trend * .6 + gauss() * base * .35, -.12, .12); pct = .035 * (e.vol && e.vol < 1 ? .8 : 1) + (e.drift || 0) + (has(r, 'bubble') ? .07 : 0) + s.trend + gauss() * base * .75; }
      if (has(r, 'lever')) pct *= 1.6; if (has(r, 'index')) pct *= .7;
      if (b.guard && pct < 0) pct *= .3;
      if (has(r, 'brake')) pct = Math.max(pct, -.2);
      pct = clamp(pct, -.75, 1.2);
      const o = s.p; s.p = Math.max(5, Math.round(o * (1 + pct)));
      s.h.push(candle(o, s.p, base)); if (s.h.length > 40) s.h.shift();
      s.held++; s.up = s.p > o ? s.up + 1 : 0;
      if (s.p < o) falls++; if (s.p / o <= .85) big++; if (crash) r.stats.crash++;
      ev.push({ t: 'move', i: k, pct: s.p / o - 1, crash, why, up: s.up });
      if (s.p < DELIST) delist(r, s, ev);
    });
    b.guard = 0; b.aim = -1;
    if (ev.some(x => x.why === 'crash')) { if (b.greed) ev.push({ t: 'cool' }); b.greed = 0; }
    else if (a === 'hold') { const o = greed(r); b.greed = (b.greed || 0) + 1; if (greed(r) > o) ev.push({ t: 'greed', d: greed(r) - o }); }
    if (slam) ev.push({ t: 'slam' });
    if (fired) ev.push({ t: 'rumor', R: fired });
    if (big && has(r, 'insure')) heal(r, 5 * big, ev);
    if (falls && e.fear && b.tg === 1) mend(r, 1, e.fear * falls, ev);
    hurt(r, r.mercs[0].own * MERCS[0].per, ev, '리나');
    if (big) hurt(r, r.mercs[2].own * MERCS[2].per * big, ev, '모르');
    if (dead(r)) return win(r, ev);
    const top = b.foes[1]; if (ENEMIES[r.floor].boss && !b.rage && top.hp > 0 && top.hp < top.max / 2) { b.rage = 1; ev.push({ t: 'rage' }); }
    const k = b.tg, f = b.foes[k];
    if (b.fresh) b.fresh = 0; // 막 나온 몬스터는 이번 턴에 움직이지 않는다
    else if (--f.cd <= 0) {
      f.cd = f.every;
      const d = atk(r, f), boom = f.k === 13;
      if (rnd(100) < dodge(r)) ev.push({ t: 'dodge', f: k });
      else {
        const bl = Math.min(b.block, d); b.block -= bl; r.hp -= d - bl; ev.push({ t: 'enemy', f: k, d: d - bl, bl, boom });
        if (f.k === 8 && r.gold > 0) { const g = Math.min(5, r.gold); r.gold -= g; ev.push({ t: 'steal', f: k, d: g }); }
        if (f.k === 15) { const s = b.st.filter(x => !x.halt).sort((a, z) => z.p - a.p)[0]; if (s) { ev.push({ t: 'jump', i: s.i, pct: setPrice(s, s.p * .88) }); if (s.p < DELIST) delist(r, s, ev); } }
      }
      if (f.k === 14) f.grow *= 1.25;
      if (f.k === 12) mend(r, k, f.max * .15, ev);
      if (boom) { f.hp = 0; fall(r, k, ev, 1); b.fresh = 0; }
      if (r.hp <= 0) return die(r, ev);
    }
    if (dead(r)) return win(r, ev);
    if (!b.rumor) makeRumor(r);
    return ev;
  }
  // 오래 끌수록, 보스는 체력이 절반 밑이면 더 아프다
  const atk = (r, f) => Math.round((f.atk + Math.floor(Math.max(0, r.b.turn - 10) / 3) * 2) * f.grow * (r.b.rage && f.k < 8 ? 1.25 : 1) * (.6 + .4 * L(r).m) * (has(r, 'glass') ? 1.6 : 1));
  // 다음 턴에 들어올 공격의 합
  const soon = r => { const f = r.b.foes[r.b.tg]; return f.cd === 1 && !r.b.fresh ? atk(r, f) : 0; };
  // 몬스터가 한 마리이던 때 저장된 판은 그 층 전투를 새로 시작한다
  const fix = r => {
    if (!r.st) r.st = [...C(r).st];
    if (!r.ab) { r.ab = [1, 1, 1]; r.now = [0, 0, 0]; if (r.b) r.b.st.forEach(s => { s.w = Math.max(0, s.sh - 1); }); }
    if (r.phase === 'battle' && !r.b.foes) startBattle(r); if (r.phase === 'battle') r.b.tg = now(r); if (r.floor === 0 && r.phase !== 'battle' && r.days === DAYS) r.mercs.forEach(m => { m.old = null; }); return r; };
  const assets = r => r.gold + r.mercs.reduce((a, m) => a + m.own * m.p, 0);
  const total = r => Math.round(assets(r) * MULT[r.floor] * L(r).pay * (has(r, 'dbl') ? 2 : 1));
  function win(r, ev) {
    let g = 24 + r.floor * 9 + (ENEMIES[r.floor].boss ? 25 : 0);
    if (has(r, 'bond')) g += Math.min(40, Math.round(r.gold * .15));
    r.gold += g; heal(r, r.mercs[3].own * MERCS[3].per + 5, ev);
    r.reward = g; if (r.floor > 0) day(r); // 첫 층에서는 아직 들은 소문이 없다
    r.phase = 'relic'; r.days = DAYS; r.potion = 0; r.roll = 0; offer(r);
    if (r.floor === ENEMIES.length - 1) { r.phase = 'clear'; r.payout = total(r); }
    ev.push({ t: 'win' }); return ev;
  }
  // 안전 하나, 고위험 하나, 극과극 하나
  function offer(r) {
    const left = t => Object.keys(AUGS).filter(k => !has(r, k) && AUGS[k][2] === t && !(k === 'yolo' && has(r, 'half')) && !(k === 'half' && has(r, 'yolo')));
    r.offer = [0, 1, 2].map(t => pick(left(t))).filter(Boolean);
  }
  const rollCost = r => 12 + (r.roll || 0) * 10;
  function reroll(r) { if (r.phase !== 'relic' || r.gold < rollCost(r)) return false; r.gold -= rollCost(r); r.roll++; offer(r); return true; }
  function takeRelic(r, id) {
    if (r.phase !== 'relic' || !r.offer.includes(id)) return;
    r.relics.push(id);
    if (id === 'herb' && !has(r, 'yolo')) { r.max += 16; r.hp += 16; }
    if (id === 'half') { r.max = Math.ceil(r.max / 2); r.hp = Math.min(r.hp, r.max); }
    if (id === 'yolo') r.max = r.hp = 1;
    if (id === 'loan') r.gold += 150;
    if (id === 'swap') { r.hp = Math.max(1, r.hp - 25); r.mercs.forEach(m => m.own = Math.min(5, m.own + 2)); }
    r.phase = 'camp';
  }
  function trade(r, i, d) {
    const m = r.mercs[i];
    if (d > 0 && r.gold >= m.p && m.own < 5) { r.gold -= m.p; m.own++; return true; }
    if (d < 0 && m.own > 0) { r.gold += m.p; m.own--; return true; }
    return false;
  }
  const potionCost = r => 28 + r.floor * 3 + (r.potion || 0) * 18;
  function potion(r) { const c = potionCost(r); if (r.gold < c || r.hp >= r.max) return false; r.gold -= c; r.potion++; r.hp = Math.min(r.max, r.hp + 20); return true; }
  function descend(r) { r.floor++; startBattle(r); }
  function cashout(r) { r.phase = 'out'; r.payout = total(r); }
  return { shares, abCost, invest, enter, LEARN, statOf, lesson, greed, greedOf, MINIONS, foe, mkt, wave, soon, fix, alive, T, EFF, STAT, CLASSES, LEVELS, ENEMIES, MULT, AUGS, MERCS, MAXSH, DELIST, newRun, act, can, quote, risk, dodge, waterCost, atk, assets, total, takeRelic, reroll, rollCost, trade, potion, potionCost, descend, cashout, nextDay, ask, askCost };
})();
if (typeof module !== 'undefined') module.exports = Engine;
