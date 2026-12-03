// 告知用インスタ漫画（1080x1350）を書き出す。
// 使い方: node promo/build.js <フォントのnode_modulesがあるフォルダ>
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const FONT_DIR = path.resolve(process.argv[2] || '.');
const HERE = __dirname;
const OUT = path.join(HERE, 'out');
const W = 1080, H = 1350, PAD = 34, GAP = 14, BORDER = 8;
const PW = W - PAD * 2;                 // コマの外幅
const BG = require('./faces/bg.json');

// 色かぶせ（乗算）
const TINT = { cold: '#c5d3e8', warm: '#ffd2b8', pink: '#f7b3b8', sun: '#ffe2a0', none: null, dark: '#8e96a8' };

// [赤字] と改行を変換
const fmt = t => t.replace(/\[([^\]]+)\]/g, '<em>$1</em>').replace(/\n/g, '<br>');

const CAM = `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#fff" stroke="#111" stroke-width="4"/><rect x="15" y="24" width="34" height="23" rx="4" fill="#111"/><rect x="24" y="18" width="14" height="8" rx="2" fill="#111"/><circle cx="32" cy="35.5" r="7.5" fill="#fff"/><circle cx="32" cy="35.5" r="3.6" fill="#111"/></svg>`;

function panel(p) {
  const tint = TINT[p.tint || 'none'];
  let h = `<div class="panel" style="height:${p.h}px;background:${p.bg || BG[p.faces[0].id + p.faces[0].ex]}">`;
  for (const f of p.faces || []) {
    const fh = f.w * 926 / 820;
    h += `<div class="face${f.fade === false ? '' : ' fade'}" style="left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${fh}px;background-image:url('faces/${f.id}${f.ex}.jpg');${f.flip ? 'transform:scaleX(-1);' : ''}"></div>`;
  }
  if (tint) h += `<div class="tint" style="background:${tint}"></div>`;
  if (p.lines) h += `<div class="speed ${p.lines}"></div>`;
  for (const n of p.nar || []) {
    h += `<div class="nar" style="${n.pos};font-size:${n.size || 38}px">${fmt(n.t)}</div>`;
  }
  for (const b of p.bubbles || []) {
    h += `<div class="bubble${b.thought ? ' thought' : ''}" data-tail="${b.tail == null ? '' : b.tail}" data-len="${b.len || 46}" data-cx="${b.x}" data-cy="${b.y}" style="font-size:${b.size || 46}px"><span class="tx">${fmt(b.t)}</span>${b.cam ? `<span class="cam cam-${b.cam}">${CAM}</span>` : ''}</div>`;
  }
  for (const s of p.sfx || []) {
    h += `<div class="sfx" style="left:${s.x}px;top:${s.y}px;font-size:${s.size || 90}px;transform:rotate(${s.rot || -8}deg)">${s.t}</div>`;
  }
  for (const r of p.raw || []) h += r;
  return h + '</div>';
}

// コマの高さ（3コマなら均等割り）
const full = H - PAD * 2;
const split = (...r) => { const s = r.reduce((a, b) => a + b, 0); const avail = full - GAP * (r.length - 1); return r.map(x => Math.round(avail * x / s)); };

const slides = [];

// 1 表紙
slides.push({ cover: true, html: `
  <div class="cover">
    <div class="cface" style="background-image:url('faces/y0.jpg')"></div>
    <div class="ctint"></div>
    <div class="ctitle"><span>「笑って」と<br>言った瞬間、<br>笑顔が消えた</span></div>
    <div class="ctag">カメラマンに読んでほしい漫画</div>
  </div>` });

// 2 来店
{ const [a, b] = split(1, 1);
slides.push({ panels: [
  { h: a, tint: 'cold', faces: [{ id: 'y', ex: 0, x: 60, y: 30, w: 600 }],
    nar: [{ t: '今日のお客さんは\nゆみさん。', pos: 'right:0;top:0' }],
    bubbles: [{ t: '私、本当に\n写真が\n苦手で……', x: 780, y: 400, tail: 195, size: 50 }] },
  { h: b, tint: 'cold', faces: [{ id: 'y', ex: 1, x: -30, y: 40, w: 600 }],
    bubbles: [{ t: '大丈夫大丈夫！\n僕に任せといて\nさっそく\n撮っちゃおう', x: 800, y: 250, cam: 'b', size: 46 }, { t: 'え、\nもうですか\n……？', x: 520, y: 400, tail: 185, size: 46 }] },
] }); }

// 3 笑ってー
{ const [a, b, c] = split(0.95, 1.5, 0.6);
slides.push({ panels: [
  { h: a, bg: '#fff', lines: 'burst',
    bubbles: [{ t: 'はい、\n笑ってー！', x: 490, y: 186, size: 52, cam: 'l' }] },
  { h: b, tint: 'none', faces: [{ id: 'y', ex: 2, x: 190, y: -20, w: 680 }],
    sfx: [{ t: 'カシャ', x: 660, y: 40, size: 96, rot: 9 }] },
  { h: c, bg: '#1b1b1f',
    raw: [`<div class="mono" style="font-size:54px"><p>口は、笑ってる。<br>でも、<em>目が笑ってない</em>。</p></div>`] },
] }); }

// 4 やっぱり苦手
slides.push({ panels: [
  { h: full, tint: 'dark', faces: [{ id: 'y', ex: 0, x: -60, y: 250, w: 1000 }],
    nar: [{ t: 'きれいには、\n撮れている。', pos: 'right:0;top:0', size: 44 }, { t: 'でも写っていたのは\nカメラの前で\n[がんばっている]彼女だった。', pos: 'left:0;bottom:0', size: 40 }],
    bubbles: [{ t: 'やっぱり\n写真って\n苦手だな……', x: 250, y: 300, tail: 55, size: 54 }] },
] });

// 5 転換
slides.push({ panels: [
  { h: full, bg: '#fbf3ea',
    raw: [`<div class="turn">
      <p class="q">腕が足りない？</p>
      <p class="q">機材が足りない？</p>
      <p class="a">ちがうんだよね。</p>
      <p class="b">足りなかったのは、<br>シャッターの前の<br><em>言葉</em>だった。</p>
    </div>`] },
] });

// 6 やり直し：弱さを見せる
{ const [a, b] = split(0.9, 1.1);
slides.push({ panels: [
  { h: a, tint: 'cold', faces: [{ id: 'y', ex: 1, x: 40, y: 10, w: 580 }],
    nar: [{ t: 'もし、あの日に\n戻れるなら。', pos: 'right:0;top:0' }],
    bubbles: [{ t: '写真を見るたび\n自分じゃない\n気がして', x: 700, y: 325, tail: 195, size: 46 }] },
  { h: b, tint: 'warm', faces: [{ id: 'y', ex: 4, x: -40, y: 60, w: 620 }],
    bubbles: [{ t: 'わかります\n僕も自分の写真\n[嫌いなところ]しか\n見えないんですよ', x: 800, y: 280, cam: 'b', size: 46 }, { t: 'え、\nカメラマンさん\nでも？', x: 530, y: 450, tail: 180, size: 44 }] },
] }); }

// 7 受け止める
{ const [a, b] = split(0.85, 1.15);
slides.push({ panels: [
  { h: a, faces: [{ id: 'y', ex: 3, x: 400, y: 10, w: 580 }],
    bubbles: [{ t: 'ここ十年\n家族のこと\nばっかりで', x: 230, y: 260, tail: 355, size: 50 }] },
  { h: b, tint: 'warm', faces: [{ id: 'y', ex: 5, x: -100, y: 70, w: 640 }],
    bubbles: [{ t: 'それって\nずっと誰かのために\n[頑張ってきた]って\nことですよね', x: 805, y: 285, cam: 'b', size: 44 }, { t: '……そんなふうに\n言われたの\n初めてかも', x: 550, y: 480, tail: 175, size: 44 }] },
] }); }

// 8 素の笑顔
{ const [a, b] = split(1.7, 0.42);
slides.push({ panels: [
  { h: a, tint: 'sun', faces: [{ id: 'y', ex: 6, x: 14, y: 30, w: 980, fade: false }],
    sfx: [{ t: 'カシャ', x: 620, y: 40, size: 120, rot: 8 }] },
  { h: b, bg: '#1b1b1f',
    raw: [`<div class="mono" style="font-size:50px"><p>「笑って」とは、<br><em>一度も言っていない</em>。</p></div>`] },
] }); }

// 9 写真を見て
slides.push({ panels: [
  { h: full, tint: 'warm', faces: [{ id: 'y', ex: 7, x: -40, y: 300, w: 960 }],
    nar: [{ t: '撮った写真を\n見せたら。', pos: 'right:0;top:0', size: 44 }],
    bubbles: [{ t: 'これ、私……？', x: 880, y: 560, tail: 150, size: 50 }, { t: 'なんか\n自分のこと\n[嫌いじゃない]かも', x: 260, y: 300, tail: 60, size: 56 }] },
] });

// 10 メッセージ
slides.push({ panels: [
  { h: full, bg: '#fbf3ea',
    raw: [`<div class="turn msg">
      <p class="b">笑顔は、<br>頼んで出して<br>もらうものじゃない。</p>
      <p class="b">言葉でほどけた先に、<br><em>勝手にこぼれる</em><br>ものなんだよ。</p>
    </div>`] },
] });

// 11 告知
const who = [['y', 'ゆみさん', '40代の主婦'], ['m', '真理子さん', '部長'], ['s', 'さくらさん', '起業したて'], ['k', '健一さん', '社長'], ['w', '和子さん', '元看護師']];
slides.push({ cover: true, html: `
  <div class="cta">
    <div class="cta-tag">写心撮影ゲーム</div>
    <h1>笑ってと<br>言わないで</h1>
    <p class="cta-q">緊張したお客さんに、<br>あなたなら、なんて声をかける？</p>
    <div class="who">${who.map(([id, n, r]) => `<div><i style="background-image:url('faces/${id}6.jpg')"></i><b>${n}</b><small>${r}</small></div>`).join('')}</div>
    <p class="cta-s">選んだ言葉で、表情が変わる。<br>5人全員の素顔、撮れる？</p>
    <div class="cta-free">無料・登録なし・1回5分</div>
    <div class="cta-go">プロフィールのリンクから遊べます</div>
  </div>` });

const css = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#888;font-family:'Zen Antique','Zen Old Mincho',serif;color:#111}
em{font-style:normal;color:#d0281e}
.slide{width:${W}px;height:${H}px;background:#fff;position:relative;overflow:hidden;padding:${PAD}px;display:flex;flex-direction:column;gap:${GAP}px;margin-bottom:20px}
.panel{position:relative;width:${PW}px;border:${BORDER}px solid #111;overflow:hidden;flex:none}
.face{position:absolute;background-size:cover;background-position:center}
.face.fade{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 12%,#000 88%,transparent 100%),linear-gradient(180deg,transparent 0,#000 10%);-webkit-mask-composite:source-in;mask-composite:intersect}
.tint{position:absolute;inset:0;mix-blend-mode:multiply}
.bubble{position:absolute;display:flex;align-items:center;justify-content:center;background:#fff;border:5px solid #111;border-radius:50%;line-height:1.28;z-index:3}
.bubble .tx{writing-mode:vertical-rl;white-space:nowrap;position:relative;z-index:2;letter-spacing:.02em}
.tailsvg{position:absolute;overflow:visible;z-index:1;pointer-events:none}
.cam{position:absolute;width:70px;height:70px;z-index:4}
.cam svg{width:100%;height:100%;display:block}
.cam-b{bottom:-40px;left:50%;margin-left:-35px}
.cam-l{left:-44px;top:50%;margin-top:-35px}
.nar{position:absolute;background:#fff;border:${BORDER - 2}px solid #111;writing-mode:vertical-rl;white-space:nowrap;padding:22px 16px;line-height:1.35;z-index:3;margin:-${BORDER - 2}px}
.sfx{position:absolute;font-family:'Zen Kaku Gothic New',sans-serif;font-weight:900;color:#fff;-webkit-text-stroke:14px #111;paint-order:stroke fill;z-index:3;letter-spacing:-.02em}
.mono{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;line-height:1.5;font-family:'Zen Old Mincho',serif;font-weight:900}
.mono em{color:#ff6a5c}
.speed.burst{position:absolute;inset:0;background:repeating-conic-gradient(from 0deg at 50% 50%,#111 0 .6deg,transparent .6deg 5deg);-webkit-mask-image:radial-gradient(ellipse at center,transparent 42%,#000 75%);mask-image:radial-gradient(ellipse at center,transparent 42%,#000 75%);opacity:.85}
.turn{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:'Zen Old Mincho',serif;font-weight:900;gap:34px}
.turn .q{font-size:60px;color:#8b8179}
.turn .a{font-size:66px;margin:50px 0 20px}
.turn .b{font-size:84px;line-height:1.42}
.turn .b em{font-size:1.5em;line-height:1.1}
.turn.msg{gap:90px}.turn.msg .b{font-size:76px}.turn.msg .b em{font-size:1.12em}
.cover{position:absolute;inset:0;background:#e9a39c;overflow:hidden}
.cface{position:absolute;left:-190px;top:330px;width:920px;height:1039px;background-size:cover;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 12%,#000 80%,transparent 100%),linear-gradient(180deg,transparent 0,#000 12%);-webkit-mask-composite:source-in;mask-composite:intersect}
.ctint{position:absolute;inset:0;background:#f3a9a6;mix-blend-mode:multiply}
.cover{background:#bdb6af}
.ctitle{position:absolute;right:44px;top:120px;background:#fff;border:8px solid #111;padding:44px 26px;writing-mode:vertical-rl;font-size:104px;line-height:1.3;white-space:nowrap;box-shadow:10px 10px 0 #111}
.ctag{position:absolute;left:44px;top:60px;background:#111;color:#fff;font-family:'Zen Kaku Gothic New',sans-serif;font-weight:700;font-size:36px;padding:12px 26px;letter-spacing:.06em}
.cta{position:absolute;inset:0;background:linear-gradient(160deg,#fff3ec,#f9cdbd);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:'Zen Kaku Gothic New',sans-serif;font-weight:700;color:#3a2a26;border:${BORDER}px solid #111;margin:${PAD}px}
.cta-tag{background:#8f2f26;color:#fff;font-size:40px;padding:10px 34px;border-radius:10px;letter-spacing:.08em}
.cta h1{font-family:'Zen Old Mincho',serif;font-weight:900;font-size:128px;line-height:1.16;color:#8f2f26;margin:18px 0 22px}
.cta-q{font-size:46px;line-height:1.5}
.who{display:flex;gap:22px;margin:36px 0 32px}
.who div{display:flex;flex-direction:column;align-items:center;width:164px}
.who i{width:150px;height:150px;border-radius:50%;border:6px solid #fff;box-shadow:0 0 0 4px #111;background-size:170%;background-position:50% 22%;margin-bottom:14px}
.who b{font-size:30px}.who small{font-size:23px;color:#7a625b;font-weight:700}
.cta-s{font-size:42px;line-height:1.5;color:#c0392b}
.cta-free{margin-top:30px;font-size:38px;border-top:3px solid #3a2a26;border-bottom:3px solid #3a2a26;padding:12px 30px}
.cta-go{margin-top:30px;background:#111;color:#fff;font-size:40px;padding:18px 44px;border-radius:60px}
`;

const fonts = ['zen-antique/400.css', 'zen-old-mincho/900.css', 'zen-kaku-gothic-new/700.css', 'zen-kaku-gothic-new/900.css']
  .map(f => `<link rel="stylesheet" href="file://${path.join(FONT_DIR, 'node_modules/@fontsource', f)}">`).join('');

const html = `<!doctype html><meta charset="utf-8">${fonts}<style>${css}</style><body>` +
  slides.map(s => `<div class="slide">${s.cover ? s.html : s.panels.map(panel).join('')}</div>`).join('') +
  `<script>
  // ふきだしの大きさを文字に合わせ、しっぽを付ける
  document.fonts.ready.then(()=>{for(const b of document.querySelectorAll('.bubble')){
    const t=b.querySelector('.tx').getBoundingClientRect();
    const w=t.width*1.3+44,h=t.height*1.15+48;const P=b.parentElement;if(+b.dataset.cx-w/2<0||+b.dataset.cx+w/2>P.clientWidth||+b.dataset.cy-h/2<0||+b.dataset.cy+h/2>P.clientHeight)console.log('はみ出し: '+b.textContent.slice(0,8)+' '+Math.round(w)+'x'+Math.round(h)+' in '+P.clientWidth+'x'+P.clientHeight);
    b.style.width=w+'px';b.style.height=h+'px';
    b.style.left=(+b.dataset.cx-w/2)+'px';b.style.top=(+b.dataset.cy-h/2)+'px';
    if(b.dataset.tail==='')continue;
    const a=+b.dataset.tail*Math.PI/180,L=+b.dataset.len,rx=w/2-5,ry=h/2-5;
    const ex=Math.cos(a)*rx,ey=Math.sin(a)*ry;            // ふちの点
    const n=Math.hypot(ex/(rx*rx),ey/(ry*ry));const nx=ex/(rx*rx)/n,ny=ey/(ry*ry)/n; // 法線
    const tx=-ny,ty=nx,hw=17;
    const p1=[ex-nx*8+tx*hw,ey-ny*8+ty*hw],p2=[ex-nx*8-tx*hw,ey-ny*8-ty*hw],tip=[ex+nx*L+tx*10,ey+ny*L+ty*10];
    const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
    s.setAttribute('class','tailsvg');s.setAttribute('width',1);s.setAttribute('height',1);
    s.style.left=(w/2-5)+'px';s.style.top=(h/2-5)+'px';
    s.innerHTML='<polygon points="'+[p1,tip,p2].map(p=>p.join(',')).join(' ')+'" fill="#fff"/><polyline points="'+[p1,tip,p2].map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#111" stroke-width="5" stroke-linejoin="miter"/>';
    b.appendChild(s);
  }});
  </script>`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(HERE, 'manga.html'), html);
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  pg.on('console', m => console.log(m.text()));
  await pg.goto('file://' + path.join(HERE, 'manga.html'));
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(800);
  const els = await pg.$$('.slide');
  for (let i = 0; i < els.length; i++) await els[i].screenshot({ path: path.join(OUT, String(i + 1).padStart(2, '0') + '.png') });
  await br.close();
  console.log(els.length + '枚 書き出し');
})();
