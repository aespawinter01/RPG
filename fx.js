// 화면 효과: 전체 화면 캔버스 하나에 입자를 그린다. 입자가 없으면 멈춘다.
const FX = (() => {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let cv, g, P = [], on = 0, last = 0;
  const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  function fit() { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function init(el) { cv = el; g = cv.getContext('2d'); fit(); addEventListener('resize', fit); }
  function add(p) { if (still) return; if (P.length > 700) P.shift(); P.push(Object.assign({ age: 0, life: .7, vx: 0, vy: 0, g: 0, r: 0, vr: 0, drag: 1, size: 5, c: '#fff', k: 'dot' }, p)); if (!on) { on = 1; last = performance.now(); requestAnimationFrame(tick); } }
  function star(x, y, r, n = 5) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function tick(t) {
    const dt = Math.min(.04, (t - last) / 1000); last = t; g.clearRect(0, 0, innerWidth, innerHeight);
    P = P.filter(p => (p.age += dt) < p.life);
    for (const p of P) {
      if (p.age < 0) continue;
      const q = p.age / p.life; p.vx *= p.drag; p.vy = p.vy * p.drag + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      g.globalAlpha = Math.min(1, (1 - q) * 2); g.fillStyle = g.strokeStyle = p.c;
      if (p.k === 'dot') { g.beginPath(); g.arc(p.x, p.y, p.size * (1 - q * .6), 0, 7); g.fill(); }
      else if (p.k === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); star(0, 0, p.size); g.restore(); }
      else if (p.k === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.beginPath(); g.moveTo(-p.size, -p.size * .5); g.lineTo(p.size, 0); g.lineTo(-p.size * .3, p.size * .8); g.fill(); g.restore(); }
      else if (p.k === 'paper') { g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.age * 9)); g.fillRect(-p.size, -p.size * .6, p.size * 2, p.size * 1.2); g.restore(); }
      else if (p.k === 'up' || p.k === 'down') { const s = p.size * (p.k === 'up' ? 1 : -1); g.beginPath(); g.moveTo(p.x, p.y - s); g.lineTo(p.x + p.size, p.y + s * .2); g.lineTo(p.x + p.size * .4, p.y + s * .2); g.lineTo(p.x + p.size * .4, p.y + s); g.lineTo(p.x - p.size * .4, p.y + s); g.lineTo(p.x - p.size * .4, p.y + s * .2); g.lineTo(p.x - p.size, p.y + s * .2); g.fill(); }
      else if (p.k === 'ring') { g.lineWidth = p.w * (1 - q); g.beginPath(); g.arc(p.x, p.y, p.size * (1 - (1 - q) ** 3), 0, 7); g.stroke(); }
      else if (p.k === 'slash') { const e = Math.min(1, q * 2.4), o = Math.max(0, q * 2 - .7); g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.beginPath(); g.arc(0, p.size * .7, p.size, -2.5 + o * 1.6, -2.5 + e * 1.9); g.lineWidth = p.w; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = p.w * .4; g.stroke(); g.restore(); }
      else if (p.k === 'coin') { const u = q * q * (3 - 2 * q); const X = p.x0 + (p.x1 - p.x0) * u + Math.sin(q * 3.1) * p.bx, Y = p.y0 + (p.y1 - p.y0) * u - Math.sin(q * 3.14) * p.by; g.globalAlpha = 1; g.fillStyle = '#a96f00'; g.beginPath(); g.ellipse(X, Y + 2, 8, 8, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.ellipse(X, Y, 8 * Math.abs(Math.cos(p.age * 11)) + 1, 8, 0, 0, 7); g.fill(); }
      else if (p.k === 'flash') { g.globalAlpha = p.al * (1 - q); g.fillRect(0, 0, innerWidth, innerHeight); }
      else if (p.k === 'shot') { const u = q, X = p.x0 + (p.x1 - p.x0) * u, Y = p.y0 + (p.y1 - p.y0) * u - Math.sin(u * 3.14) * p.arc; g.globalAlpha = 1; g.save(); g.translate(X, Y); p.draw(g, p.age); g.restore(); if (p.trail) for (let i = 0; i < 2; i++) add({ x: X + R(-6, 6), y: Y + R(-6, 6), vx: R(-30, 30), vy: R(-30, 30), size: R(3, 8), c: any(p.trail), life: .35 }); }
    }
    g.globalAlpha = 1; if (P.length) requestAnimationFrame(tick); else { on = 0; g.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const burst = (x, y, o = {}) => { for (let i = 0; i < (o.n || 16); i++) { const a = R(0, 6.28), v = R(.3, 1) * (o.v || 320); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.lift || 0), g: o.g ?? 600, size: R(.5, 1) * (o.size || 7), c: any(o.c || ['#fff', '#ffd23f', '#ff8a1c']), k: o.k || 'dot', life: R(.6, 1) * (o.life || .7), r: R(0, 6), vr: R(-9, 9), drag: .97 }); } };
  const ring = (x, y, c, size = 90, w = 12, life = .45) => add({ k: 'ring', x, y, c, size, w, life });
  const slash = (x, y, a = 0, size = 90, c = '#ffe98f', w = 16, age = 0) => add({ k: 'slash', x, y, a, size, c, w, life: .32, age });
  const flash = (c, al = .4, life = .3) => add({ k: 'flash', c, al, life });
  const coins = (x0, y0, x1, y1, n = 8) => { for (let i = 0; i < n; i++) add({ k: 'coin', x0: x0 + R(-20, 20), y0: y0 + R(-10, 10), x1, y1, bx: R(-60, 60), by: R(20, 110), life: .7, age: -i * .05 }); };
  const rain = (n = 90, c = ['#ffd23f', '#e0242f', '#fff', '#3b7cf0', '#7fd66b']) => { for (let i = 0; i < n; i++) add({ k: 'paper', x: R(0, innerWidth), y: R(-120, -10), vx: R(-40, 40), vy: R(90, 260), g: 120, size: R(4, 8), c: any(c), life: R(1.4, 2.4), vr: R(-5, 5) }); };
  const arrows = (x, y, w, up, n = 8) => { for (let i = 0; i < n; i++) add({ k: up ? 'up' : 'down', x: x + R(-w / 2, w / 2), y: y + R(-8, 14), vy: (up ? -1 : 1) * R(70, 190), size: R(5, 11), c: up ? any(['#ff5a52', '#ffb3a8', '#ffd23f']) : any(['#4f8ff5', '#a9ccff']), life: R(.5, .9), age: -i * .02 }); };
  const DRAW = {
    fire: g => { g.fillStyle = '#ff5a2a'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(3, 0, 9, 0, 7); g.fill(); },
    arrow: g => { g.rotate(.05); g.fillStyle = '#e9d3ab'; g.fillRect(-30, -2, 52, 4); g.fillStyle = '#eef4f8'; g.beginPath(); g.moveTo(20, -8); g.lineTo(38, 0); g.lineTo(20, 8); g.fill(); g.fillStyle = '#e0343c'; g.fillRect(-34, -5, 9, 10); },
    card: (g, t) => { g.rotate(t * 24); g.fillStyle = '#fff'; g.fillRect(-10, -15, 20, 30); g.fillStyle = '#d92b33'; g.fillRect(-4, -5, 8, 10); },
    holy: g => { g.fillStyle = '#fff3b0'; star(0, 0, 24, 6); g.fillStyle = '#fff'; star(0, 0, 12, 6); },
    rock: (g, t) => { g.rotate(t * 5); g.fillStyle = '#7a3a22'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = '#ff8a1c'; g.beginPath(); g.arc(-8, 8, 18, 0, 7); g.fill(); },
  };
  const shot = (x0, y0, x1, y1, type, ms = 230, arc = 20) => { if (still) return Promise.resolve(); add({ k: 'shot', x0, y0, x1, y1, arc, draw: DRAW[type], trail: { fire: ['#ff8a1c', '#ffe27a', '#ff5a2a'], holy: ['#fff3b0', '#ffc63a'], rock: ['#ff5a2a', '#5a2a1c', '#ffb53c'], card: ['#fff'] }[type], life: ms / 1000 }); return new Promise(r => setTimeout(r, ms)); };
  const at = el => { const n = typeof el === 'string' ? document.querySelector(el) : el; if (!n) return { x: innerWidth / 2, y: innerHeight / 2, w: 0, h: 0 }; const b = n.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, top: b.y }; };
  return { init, burst, ring, slash, flash, coins, rain, arrows, shot, at, still, count: () => P.length };
})();
