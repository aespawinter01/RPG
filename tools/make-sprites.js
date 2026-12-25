// 벡터 그림(vector-art.js)을 도트로 찍어 ../sprites.js를 만든다. 실행: node tools/make-sprites.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), D = __dirname, R = path.join(D, '..');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  p.on('pageerror', e => { console.error(e.message); process.exit(1); });
  await p.setContent('<body></body>');
  for (const f of [path.join(R, 'stories.js'), path.join(R, 'engine.js'), path.join(D, 'vector-art.js')]) await p.addScriptTag({ path: f });
  const out = await p.evaluate(async () => {
    const CH = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', INK = [42, 13, 22], S = 8;
    const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    async function pix(svg, [x, y, w, h], cell, { outline = 1, max = 30, avg = 0, defs = '', face = 0 } = {}) {
      const W = Math.round(w / cell), H = Math.round(h / cell), im = new Image();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${W * cell} ${H * cell}" width="${W * S}" height="${H * S}">${defs}${svg}</svg>`);
      await im.decode();
      const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, W * S, H * S);
      const d = g.getImageData(0, 0, W * S, H * S).data, px = new Array(W * H).fill(null);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const m = new Map(); let n = 0, sum = [0, 0, 0];
        for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) {
          const o = ((j * S + v) * W * S + i * S + u) * 4; if (d[o + 3] < 140) continue; n++;
          const c = [d[o], d[o + 1], d[o + 2]]; sum = sum.map((s, k) => s + c[k]);
          const k = c.map(v => v >> 4).join(), e = m.get(k) || { n: 0, c: [0, 0, 0] }, lum = c[0] * .3 + c[1] * .6 + c[2] * .1;
          const q = lum < 40 ? 1.7 : 1; e.n += q; e.c = e.c.map((s, z) => s + c[z] * q); m.set(k, e);
        }
        if (n < S * S * .45) continue;
        if (avg) px[j * W + i] = sum.map(s => s / n);
        else { const e = [...m.values()].sort((a, b) => b.n - a.n)[0]; px[j * W + i] = e.c.map(s => s / e.n); }
      }
      // 용사 얼굴은 한 칸씩 직접 찍는다
      if (face) {
        const put = (i, j, c, skin) => { const q = px[j * W + i]; if (skin && !(q && q[0] > 225 && q[1] > 165 && q[2] > 110)) return; px[j * W + i] = c; };
        const E = [36, 12, 22], P = [255, 142, 124], B = [110, 56, 34];
        for (const x of [20, 24]) { for (const y of [23, 24, 25]) { put(x, y, E); put(x + 1, y, E); } put(x, 23, [255, 255, 255]); }
        for (const x of [19, 20, 21, 24, 25, 26]) put(x, 21, B, 1);
        for (const x of [18, 19, 26, 27]) put(x, 26, P, 1);
        put(21, 27, E); put(22, 28, E); put(23, 28, E); put(24, 27, E);
      }
      // 색을 적은 수로 묶는다
      const pal = []; const near = c => { let bi = -1, bd = 1e9; pal.forEach((q, i) => { const r = (q.c[0] - c[0]) ** 2 * .9 + (q.c[1] - c[1]) ** 2 * 1.4 + (q.c[2] - c[2]) ** 2 * .7; if (r < bd) { bd = r; bi = i; } }); return [bi, bd]; };
      let T = avg ? 90 : 160, idx;
      for (;;) { pal.length = 0; idx = px.map(c => { if (!c) return -1; const [i, r] = near(c); if (i >= 0 && r < T) { const q = pal[i]; q.n++; return i; } pal.push({ c, n: 1 }); return pal.length - 1; }); if (pal.length <= max) break; T *= 1.25; }
      idx = px.map(c => c ? near(c)[0] : -1);
      if (outline) { const ink = pal.length; pal.push({ c: INK }); const o = idx.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (idx[j * W + i] < 0) { const t = (a, b) => a >= 0 && b >= 0 && a < W && b < H && idx[b * W + a] >= 0; if (t(i - 1, j) || t(i + 1, j) || t(i, j - 1) || t(i, j + 1)) o[j * W + i] = ink; } idx = o; }
      // 빈 가장자리를 잘라 낸다
      let x0 = W, y0 = H, x1 = -1, y1 = -1; idx.forEach((v, k) => { if (v < 0) return; const i = k % W, j = k / W | 0; x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); });
      let s = '', run = 0, last = null; const put = () => { if (last !== null) s += (last < 0 ? '.' : CH[last]) + CH[run]; };
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const v = idx[j * W + i]; if (v === last && run < 61) run++; else { put(); last = v; run = 1; } } put();
      return [x + x0 * cell, y + y0 * cell, x1 - x0 + 1, y1 - y0 + 1, cell, pal.map(q => hex(q.c)).join(''), s];
    }
    const SPK = [], o = {}, C = 4.5, KS = [.5, .65, .79, 1, 1.2, 1.4, 1.65, 1.95, 2.3];
    const strip = s => s.replace(/<ellipse[^>]*fill="#0005"\/>/, '');
    const keep = WEAPON.slice();
    for (let c = 0; c < 7; c++) {
      WEAPON[c] = () => '<!--W-->'; let [body, glove] = strip(hero(c)).split('<!--W-->');
      for (const k of ['<ellipse cx="0" cy="-86"', '<ellipse cx="26" cy="-86"', '<ellipse cx="6" cy="-96"', '<ellipse cx="22" cy="-96"', '<circle cx="7.5"', '<circle cx="23.5"', '<path d="M2 -105L10', '<path d="M8 -83Q16']) { const i = body.indexOf(k); if (i < 0) throw k; body = body.slice(0, i) + body.slice(body.indexOf('/>', i) + 2); } WEAPON[c] = keep[c];
      o['h' + c] = await pix(body, [-90, -207, 180, 216], C, { face: 1 });
      for (let i = 0; i <= KS.length; i++) o[`w${c}_${i}`] = await pix(`<path d="M21 -60L48 -51" stroke="${c ? HERO[c][1] : '#d3be93'}" stroke-width="13" stroke-linecap="round"/><g transform="translate(13.5 9)">` + (i < KS.length ? keep[c](KS[i]) : keep[c](.8, true)) + glove + '</g>', [-90, -396, 360, 432], C, { max: 14 });
    }
    for (let k = 0; k < 8; k++) o['m' + k] = await pix(MON[k][3] + DETAIL[k], [-162, -216, 333, 234], C);
    for (let k = 0; k < 8; k++) o['m' + (k + 8)] = await pix(SUB[k][0], [-108, -171, 216, 180], C);
    const inner = s => s.replace(/^<svg[^>]*>|<\/svg>$/g, '');
    for (let i = 0; i < 4; i++) o['c' + i] = await pix(inner(MERC[i]), [0, -4, 64, 76], 2);
    // 소문꾼 10명
    const F = (skin, sh, hair, body, more = '') => `<path d="M4 44Q6 30 22 30T40 44Z" fill="${body}"/><circle cx="22" cy="19" r="11.5" fill="${skin}"/><path d="M27 9a11.5 11.5 0 0 1 0 20q5 -10 0 -20z" fill="${sh}"/>${hair}<path d="M16 18h3v4h-3zM25 18h3v4h-3z" fill="#240c16"/>${more}`, sk = '#ffd9b0', sd = '#f0b684';
    [F(sk, sd, '<path d="M10 16Q10 6 22 6T34 16V12H10Z" fill="#4a2a1c"/><path d="M10 13h24v3H10z" fill="#d9572e"/>', '#7a4a2a', '<path d="M12 22h20v5q-4 6 -10 6t-10 -6z" fill="#4a2a1c"/><path d="M19 25h6v2h-6z" fill="#f0b684"/>'),
      F(sk, sd, '<path d="M9 30Q6 6 22 6T35 30H31V15H13V30Z" fill="#b5342f"/>', '#d95a7a', '<path d="M19 25h6v2h-6z" fill="#d9313f"/><path d="M12 22h3v2h-3zM29 22h3v2h-3z" fill="#ff9c84"/>'),
      F('#8bc04a', '#6fa338', '<path d="M11 16L0 9l3 12 8 2zM33 16L44 9l-3 12 -8 2z" fill="#6fa338"/><path d="M14 14l6 3M30 14l-6 3" stroke="#240c16" stroke-width="2"/>', '#5a3f7a', '<path d="M16 25h12v3H16z" fill="#fff"/><path d="M18 25v3M22 25v3M26 25v3" stroke="#240c16"/>'),
      F(sk, sd, '<circle cx="22" cy="5" r="5" fill="#e4e4ea"/><path d="M9 20Q8 7 22 7T35 20L31 13H13Z" fill="#e4e4ea"/>', '#8a7fb5', '<path d="M14 17h7v6h-7zM23 17h7v6h-7zM21 19h2" fill="none" stroke="#6a5a8a" stroke-width="2"/><path d="M19 27h6v2h-6z" fill="#c96a5a"/>'),
      F(sk, sd, '<path d="M8 14L22 2 36 14V16H8Z" fill="#2f4a78"/><path d="M6 14h32v3H6z" fill="#1f3354"/>', '#3f5f8f', '<path d="M18 25h8v2h-8z" fill="#8a4a30"/><path d="M36 28h7v11h-7z" fill="#ffd23f"/><path d="M36 26h7v2h-7zM36 39h7v2h-7z" fill="#4a2a1c"/>'),
      F(sk, sd, '<path d="M9 14Q10 3 24 4T35 14Z" fill="#e8a52e"/><path d="M9 11h26v4H9z" fill="#c4452c"/><circle cx="22" cy="10" r="3" fill="#4fd0c0"/>', '#c98a2a', '<path d="M14 25q8 -4 16 0l-2 3h-12z" fill="#4a2a1c"/>'),
      F(sk, sd, '<path d="M10 17Q9 6 22 6T34 17L30 12 26 15 21 11 16 15Z" fill="#c9702a"/><path d="M12 7h16v5H8z" fill="#3a9c8f"/>', '#3a9c8f', '<path d="M18 25h8v3h-8z" fill="#b5342f"/><path d="M13 22h2v2h-2zM29 22h2v2h-2z" fill="#e8926a"/>'),
      F(sk, sd, '<path d="M10 17Q9 7 22 7T34 17L31 12H13Z" fill="#9aa0aa"/><path d="M27 12v14" stroke="#b5342f" stroke-width="2"/>', '#5a626e', '<path d="M13 23h18v6q-9 7 -18 0z" fill="#b9bec8"/><path d="M19 25h6v2h-6z" fill="#8a4a30"/>'),
      F(sk, sd, '<path d="M8 32Q4 3 22 3T36 32H31V16Q22 8 13 16V32Z" fill="#7a4bb0"/><path d="M20 9h4v4h-4z" fill="#ffd23f"/>', '#5a3488', '<path d="M19 26h6v2h-6z" fill="#8a3a6a"/><circle cx="36" cy="37" r="6" fill="#9fe0ff"/><path d="M33 34h3v3h-3z" fill="#fff"/>'),
      F(sk, sd, '<path d="M10 16Q10 6 22 6T34 16L30 11 14 13Z" fill="#33251c"/>', '#3a4458', '<path d="M14 17h7v6h-7zM23 17h7v6h-7zM21 19h2" fill="none" stroke="#c9a23a" stroke-width="2"/><path d="M19 26h6v2h-6z" fill="#8a4a30"/><path d="M19 31h6l-3 10z" fill="#d9313f"/>'),
    ].forEach((v, i) => { SPK[i] = v; });
    for (let i = 0; i < 10; i++) o['s' + i] = await pix(SPK[i], [-2, -2, 48, 48], 2, { max: 16 });
    for (let k = 0; k < 8; k++) {
      const s = scene(k, [{ k: 8, hp: 1 }, { k, hp: 1 }, { k: 8, hp: 1 }], 0), svg = new DOMParser().parseFromString(s.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement;
      svg.querySelector('#hero').closest('g[transform]').remove(); svg.querySelector('#f0').closest('g[transform]').remove();
      o['b' + k] = await pix(svg.innerHTML, [0, 0, 800, 360], 5, { outline: 0, avg: 1, max: 40 });
    }
    const bars = [[150, 60, 1], [128, 44, 0], [176, 50, 1], [160, 70, 0], [214, 78, 1], [250, 60, 1], [236, 46, 0], [300, 90, 1]];
    const doc = new DOMParser().parseFromString(poster(0, bars).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement;
    [...doc.children].filter(e => e.tagName === 'g' && (e.getAttribute('transform') || '').startsWith('translate')).forEach(e => e.remove());
    const cd = doc.querySelector('.cd'); o.cd = await pix(cd.outerHTML, [0, 0, 1200, 460], 5, { outline: 0, max: 14, defs: '<defs>' + doc.querySelector('defs').innerHTML + '</defs>' }); cd.remove();
    o.post = await pix(doc.innerHTML, [0, 0, 1200, 460], 5, { outline: 0, avg: 1, max: 48 });
    return { o, KS };
  });
  fs.writeFileSync(path.join(R, 'sprites.js'), '// tools/make-sprites.js가 만든 도트 그림. [x, y, 가로 칸, 세로 칸, 칸 크기, 색, 칸 정보]\nconst WEAPON_SIZE = ' + JSON.stringify(out.KS) + ';\nconst SPRITES = {\n' + Object.entries(out.o).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n};\n');
  console.log(Object.keys(out.o).length, '장', fs.statSync(path.join(R, 'sprites.js')).size, 'byte'); await b.close();
})();
