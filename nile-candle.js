/* nile-candle.js · the candle that lights the Crafted Tales storybook.
   A pillar candle in a gold dish, drawn on a canvas each frame, and the light it throws on the scene.
   The model follows how a real candle behaves:
   - Flame: blue chemiluminescent base, a dim fuel-rich zone round the wick, a bright yellow-white soot zone and
     an orange tip that fades out. Height and brightness move together (a taller flame burns more soot, so it glows more).
   - Motion: in still air a flame mostly sways slowly (under 1 Hz). Drafts lean it, shorten it and set off the
     10 to 12 Hz buoyant flicker, which dies away again over a second or two. Page turns and a passing hand make drafts.
   - Wax: a translucent pillar that glows warm near the flame (light scattered inside the wax) and darkens lower down,
     a liquid melt pool with the flame reflected in it, a raised rim and wax runs down the side.
   - Light: falls off with the inverse square of distance, warms the table and the book, and the book's shadow
     falls away from the flame and moves the opposite way when the flame leans. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), scene = document.getElementById('scene'), book = document.getElementById('book');
  if (!stage || !scene || !book) return;
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cv = document.createElement('canvas'); cv.className = 'candle'; cv.setAttribute('aria-hidden', 'true');
  stage.insertBefore(cv, stage.firstChild);
  var dark = document.createElement('div'); dark.className = 'cl-dark'; dark.setAttribute('aria-hidden', 'true');
  var warm = document.createElement('div'); warm.className = 'cl-warm'; warm.setAttribute('aria-hidden', 'true');
  scene.appendChild(dark); scene.appendChild(warm);
  var cx = cv.getContext('2d');
  var fl = document.createElement('canvas'), fx = fl.getContext('2d');   // the flame is built off screen, then added as light

  // ---- smooth 1D value noise ----
  var P = []; for (var i = 0; i < 256; i++) P.push(Math.random());
  function noise(x) { var i0 = Math.floor(x), f = x - i0, a = P[i0 & 255], b = P[(i0 + 1) & 255]; f = f * f * (3 - 2 * f); return a + (b - a) * f; }

  // ---- layout: units are candle units (pillar 60 wide); k = pixels per unit ----
  var k = 1, dpr = 1, W = 0, H = 0, ox = 0, oy = 0, D = 64, BODY = 118, FLAME = 50;
  var seed = Math.random() * 100;
  var drips = [];
  function place() {
    var sw = stage.clientWidth, sh = stage.clientHeight, narrow = sw < 720, cxp, base;
    // The candle stands on the table and never moves. On wide screens it sits in the margin left of the open
    // spread, sized to fit there; on phones it stands just behind the top of the closed book, so the flame and the
    // top of the pillar show above the cover. Page sizes match storybook.js.
    if (!narrow) {
      k = Math.max(0.7, Math.min(1.35, sh / 640, sw / 1050));
      var pageW = Math.min(sw * 0.46, 590, (sh - 40) * 0.72), margin = (sw - pageW * 2) / 2;
      if (margin > 110) { k = Math.min(k, margin * .8 / 104); cxp = margin / 2; base = sh * 0.74; }
      else {                                   // no margin beside the spread (tablets held upright): stand behind the book's top edge
        k = Math.min(k, .9); cxp = sw * 0.2;
        base = Math.max((sh - pageW / 0.72) / 2 + BODY * k * .55, (8 + BODY + FLAME * 1.5) * k);
      }
    } else {
      k = Math.max(0.42, Math.min(0.62, sh / 1100));
      var pw = Math.min(sw * 0.86, (sh - 30) * 0.72), bookTop = (sh - pw / 0.72) / 2;
      cxp = sw * 0.24; base = Math.max(bookTop + BODY * k * .55, (8 + BODY + FLAME * 1.5) * k);
    }
    W = Math.round(D * 5.2 * k); H = Math.round((BODY + FLAME * 2.6 + 70) * k);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = fl.width = Math.round(W * dpr); cv.height = fl.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ox = cxp - W / 2; oy = base - (H - 52 * k);
    cv.style.transform = 'translate(' + Math.round(ox) + 'px,' + Math.round(oy) + 'px)';
    // light layers are fixed to the viewport, centred on the flame
    var sr = stage.getBoundingClientRect();
    flameX = sr.left + cxp; flameY = sr.top + base - (BODY + 8 + FLAME * 0.45) * k;
    var lx = flameX, ly = flameY, vw = innerWidth, vh = innerHeight;   // the light layers cover the whole scene
    var R = Math.hypot(Math.max(lx, vw - lx), Math.max(ly, vh - ly));
    var r0 = narrow ? 300 : 520, stops = [];
    for (var j = 0; j <= 10; j++) {                    // inverse square falloff: I = 1 / (1 + (r/r0)^2)
      var r = R * j / 10, I = 1 / (1 + (r / r0) * (r / r0));
      stops.push('rgba(6,3,10,' + (0.46 * (1 - I)).toFixed(3) + ') ' + (j * 10) + '%');
    }
    dark.style.background = 'radial-gradient(circle ' + Math.round(R) + 'px at ' + Math.round(lx) + 'px ' + Math.round(ly) + 'px,' + stops.join(',') + ')';
    var wr = r0 * 1.5;
    warm.style.background = 'radial-gradient(circle ' + Math.round(wr) + 'px at ' + Math.round(lx) + 'px ' + Math.round(ly) + 'px,rgba(255,170,80,.30),rgba(255,150,60,.16) 22%,rgba(255,130,50,.06) 50%,transparent 100%)';
    makeDrips();
    if (RM || !running) draw(performance.now() / 1000);
  }
  var flameX = 0, flameY = 0;
  function makeDrips() {
    var r = Math.random; drips = [];
    var n = 3;
    for (var j = 0; j < n; j++) drips.push({ a: -0.95 + j * 0.85 + (r() - .5) * .4, len: 10 + r() * 30, w: 3.6 + r() * 2.4 });
  }

  // ---- state ----
  var gust = 0, gdir = 1, nextGust = 4 + Math.random() * 8, flick = 0, last = 0, lean = 0, hs = 1, I = 1;
  function draft(strength, dir) { gust = Math.min(1, gust + strength); gdir = dir || (Math.random() < .5 ? -1 : 1); flick = Math.min(1, flick + strength * 1.2); }
  window.addEventListener('nile-draft', function (e) { var d = e.detail || {}; draft(d.strength || .35, d.dir); });
  var lp = null;
  window.addEventListener('pointermove', function (e) {
    var now = performance.now();
    if (lp) {
      var dt = Math.max(8, now - lp.t), vx = (e.clientX - lp.x) / dt, vy = (e.clientY - lp.y) / dt, sp = Math.hypot(vx, vy);
      var dist = Math.hypot(e.clientX - flameX, e.clientY - flameY);
      if (dist < 220 && sp > .35) draft(Math.min(.25, sp * .08) * (1 - dist / 220), vx > 0 ? 1 : -1);
    }
    lp = { x: e.clientX, y: e.clientY, t: now };
  }, { passive: true });

  function step(t, dt) {
    if (t > nextGust) { draft(.12 + Math.random() * .3); nextGust = t + 5 + Math.random() * 12; }
    gust *= Math.exp(-dt * 1.6); flick *= Math.exp(-dt * 1.1);
    var sway = (noise(t * .45 + seed) - .5) * 2, slow = (noise(t * 1.6 + seed * 2) - .5) * 2;
    var hz = Math.sin(t * 2 * Math.PI * 11.2) * .55 + Math.sin(t * 2 * Math.PI * 7.3 + 1.7) * .25;  // buoyant flicker
    var targetLean = .07 * sway + .42 * gust * gdir + .03 * Math.sin(t * 2.7);
    lean += (targetLean - lean) * Math.min(1, dt * 9);
    hs = 1 + .035 * slow + hz * .085 * (.12 + flick) - .16 * gust;
    I = Math.max(.55, Math.pow(hs, 1.5) * (1 - .18 * gust));
    // a disturbed flame burns incompletely for a moment: a thin wisp of soot rises off the tip, spreads and fades
    if (gust > .3 && Math.random() < dt * 70 * gust) smoke.push({ x: lean * FLAME * 1.1, y: 0, vx: -gdir * (2 + Math.random() * 3), age: 0, life: 1.6 + Math.random() });
    for (var i = smoke.length - 1; i >= 0; i--) {
      var m = smoke[i]; m.age += dt; if (m.age > m.life) { smoke.splice(i, 1); continue; }
      m.y -= dt * 26; m.x += (m.vx + Math.sin(m.age * 5 + i) * 4) * dt;
    }
  }
  var smoke = [];

  // ---- drawing ----
  function flamePath(c, x, y, h, w, ln) {
    c.beginPath();
    c.moveTo(x, y + h * .04);
    c.bezierCurveTo(x - w * 1.35, y + h * .02, x - w * 1.0 + ln * .25, y - h * .58, x + ln, y - h);
    c.bezierCurveTo(x + w * 1.0 + ln * .25, y - h * .58, x + w * 1.35, y + h * .02, x, y + h * .04);
    c.closePath();
  }
  function draw(t) {
    var s = k * dpr;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
    cx.setTransform(s, 0, 0, s, 0, 0);
    var Wu = W / k, Hu = H / k, X = Wu / 2, base = Hu - 52;      // X: candle axis, base: table line under the dish
    var top = base - 8 - BODY, rx = D / 2, ry = rx * .27;           // top of the pillar and the ellipse of its top
    var pool = top + 4;                                             // the melt pool sits a little below the rim
    var wickTop = pool - 12, fh = FLAME * hs, fw = 7.4 * (1 - .45 * (hs - 1));
    var fBase = pool - 6.5, ln = lean * FLAME;

    // light pool on the table (inverse square, foreshortened into an ellipse)
    var g = cx.createRadialGradient(X, base, 0, X, base, Wu * .5);
    g.addColorStop(0, 'rgba(255,176,96,' + (.26 * I).toFixed(3) + ')'); g.addColorStop(.35, 'rgba(255,150,70,' + (.10 * I).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,140,60,0)');
    cx.save(); cx.translate(X, base); cx.scale(1, .26); cx.translate(-X, -base); cx.fillStyle = g; cx.fillRect(0, base - Wu * .5, Wu, Wu); cx.restore();
    // contact shadow under the dish
    cx.save(); cx.translate(X, base + 2); cx.scale(1, .22);
    g = cx.createRadialGradient(0, 0, 0, 0, 0, 62); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.7, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 62, 0, 7); cx.fill(); cx.restore();

    // gold dish
    var dy = base - 4;
    g = cx.createLinearGradient(X - 52, 0, X + 52, 0);
    g.addColorStop(0, '#5e4219'); g.addColorStop(.25, '#b48a45'); g.addColorStop(.42, '#f3d999'); g.addColorStop(.55, '#c49a52'); g.addColorStop(1, '#4a3313');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, dy + 3, 50, 11, 0, 0, Math.PI); cx.lineTo(X - 50, dy - 2); cx.ellipse(X, dy - 2, 50, 11, 0, Math.PI, 0, true); cx.closePath(); cx.fill();
    g = cx.createRadialGradient(X, dy - 6, 4, X, dy - 2, 52);
    g.addColorStop(0, 'rgba(255,214,140,' + (.9 * I).toFixed(2) + ')'); g.addColorStop(.6, '#a77c3a'); g.addColorStop(1, '#6e4e1e');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, dy - 2, 50, 11, 0, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(255,236,190,.55)'; cx.lineWidth = .8; cx.beginPath(); cx.ellipse(X, dy - 2, 49.4, 10.6, 0, Math.PI * 1.05, Math.PI * 1.95); cx.stroke();

    // wax pillar: ambient-lit ivory, a cylinder's falloff at the edges, warm glow scattered through the wax near the flame
    var by = dy - 2;
    cx.save();
    cx.beginPath(); cx.moveTo(X - rx, top); cx.lineTo(X - rx, by); cx.ellipse(X, by, rx, ry, 0, Math.PI, 0, true); cx.lineTo(X + rx, top); cx.ellipse(X, top, rx, ry, 0, 0, Math.PI, true); cx.closePath();
    cx.clip();
    g = cx.createLinearGradient(X - rx, 0, X + rx, 0);
    g.addColorStop(0, '#5a4636'); g.addColorStop(.18, '#a48b6f'); g.addColorStop(.45, '#cdb593'); g.addColorStop(.7, '#b09878'); g.addColorStop(1, '#4b3a2e');
    cx.fillStyle = g; cx.fillRect(X - rx, top - ry, D, BODY + ry * 3);
    g = cx.createLinearGradient(0, top - ry, 0, by);
    g.addColorStop(0, 'rgba(255,190,110,' + (.85 * I).toFixed(3) + ')'); g.addColorStop(.12, 'rgba(255,170,90,' + (.48 * I).toFixed(3) + ')');
    g.addColorStop(.38, 'rgba(255,150,80,' + (.14 * I).toFixed(3) + ')'); g.addColorStop(1, 'rgba(40,20,40,.35)');
    cx.globalCompositeOperation = 'soft-light'; cx.fillStyle = g; cx.fillRect(X - rx, top - ry, D, BODY + ry * 3);
    cx.globalCompositeOperation = 'lighter';
    g = cx.createLinearGradient(0, top - ry, 0, top + 40);
    g.addColorStop(0, 'rgba(255,160,70,' + (.55 * I).toFixed(3) + ')'); g.addColorStop(.4, 'rgba(255,140,60,' + (.2 * I).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,130,50,0)');
    cx.fillStyle = g; cx.fillRect(X - rx, top - ry, D, 60);
    cx.globalCompositeOperation = 'source-over';
    // lower down the pillar sees the flame at a grazing angle and only the room's dim light: it falls into shade
    g = cx.createLinearGradient(0, top + 24, 0, by + ry);
    g.addColorStop(0, 'rgba(28,14,26,0)'); g.addColorStop(.55, 'rgba(28,14,26,.22)'); g.addColorStop(1, 'rgba(28,14,26,.5)');
    cx.fillStyle = g; cx.fillRect(X - rx, top + 24, D, BODY + ry * 3);
    // wax runs: melted wax that spilled over the rim and set on the way down; glossy, slightly lighter, round at the end
    drips.forEach(function (d) {
      var sn = Math.sin(d.a), x = X + sn * rx * .9, w = d.w * (1 - Math.abs(sn) * .45), y0 = top + ry * Math.cos(d.a) * .85, y1 = y0 + d.len;
      cx.beginPath(); cx.moveTo(x - w * 1.3, y0 - 1); cx.bezierCurveTo(x - w * .9, y0 + d.len * .3, x - w * .75, y1 - w * 1.4, x - w * .8, y1 - w * .6);
      cx.bezierCurveTo(x - w * .85, y1 + w * .7, x + w * .85, y1 + w * .7, x + w * .8, y1 - w * .6);
      cx.bezierCurveTo(x + w * .75, y1 - w * 1.4, x + w * .9, y0 + d.len * .3, x + w * 1.3, y0 - 1); cx.closePath();
      var gg = cx.createLinearGradient(x - w, 0, x + w, 0);
      gg.addColorStop(0, 'rgba(70,50,36,.35)'); gg.addColorStop(.3, 'rgba(226,204,170,.55)'); gg.addColorStop(.55, 'rgba(250,234,206,.7)'); gg.addColorStop(1, 'rgba(60,42,30,.45)');
      cx.fillStyle = gg; cx.fill();
      var gv = cx.createLinearGradient(0, y0, 0, y1 + w);
      gv.addColorStop(0, 'rgba(255,180,100,' + (.35 * I).toFixed(3) + ')'); gv.addColorStop(1, 'rgba(255,160,80,0)');
      cx.globalCompositeOperation = 'lighter'; cx.fillStyle = gv; cx.fill(); cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = 'rgba(255,248,232,.55)'; cx.beginPath(); cx.ellipse(x - w * .25, y1 - w * .2, w * .22, w * .35, 0, 0, 7); cx.fill();
    });
    cx.restore();

    // top: the far inner wall of the rim (lit straight on by the flame, glowing through the wax), the recessed liquid pool, the rim lip
    g = cx.createLinearGradient(0, top - ry, 0, top + ry);
    g.addColorStop(0, '#e2b77c'); g.addColorStop(.5, '#cfa774'); g.addColorStop(1, '#a8845c');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, top, rx, ry, 0, 0, 7); cx.fill();
    cx.globalCompositeOperation = 'lighter';
    g = cx.createRadialGradient(X, top - ry * .6, 0, X, top - ry * .6, rx);
    g.addColorStop(0, 'rgba(255,140,50,' + (.28 * I).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,120,40,0)');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, top, rx, ry, 0, 0, 7); cx.fill();
    cx.globalCompositeOperation = 'source-over';
    var prx = rx * .84, pry = ry * .72;
    g = cx.createRadialGradient(X + ln * .15, pool - pry * .3, 0, X, pool, prx);
    g.addColorStop(0, 'rgba(255,226,160,' + Math.min(1, .95 * I).toFixed(2) + ')'); g.addColorStop(.35, '#d9a965'); g.addColorStop(.8, '#9c6f3e'); g.addColorStop(1, '#7a5432');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, pool, prx, pry, 0, 0, 7); cx.fill();
    // the flame mirrored in the liquid wax: a short bright streak under the wick
    g = cx.createLinearGradient(0, pool - pry * .2, 0, pool + pry * .9);
    g.addColorStop(0, 'rgba(255,250,230,' + (.85 * I).toFixed(2) + ')'); g.addColorStop(1, 'rgba(255,200,120,0)');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X - ln * .1, pool + pry * .3, 2.4, pry * .6, 0, 0, 7); cx.fill();
    cx.strokeStyle = 'rgba(255,248,230,.8)'; cx.lineWidth = .8; cx.beginPath(); cx.ellipse(X, top, rx - .4, ry - .3, 0, Math.PI * .02, Math.PI * .98); cx.stroke();
    cx.strokeStyle = 'rgba(255,200,130,' + (.6 * I).toFixed(2) + ')'; cx.lineWidth = 1.2; cx.beginPath(); cx.ellipse(X, top, rx - .6, ry - .4, 0, Math.PI * 1.1, Math.PI * 1.9); cx.stroke();

    // wick: charred, curled, with a glowing ember at its tip
    var wx = X + ln * .12;
    cx.strokeStyle = '#1a120c'; cx.lineWidth = 1.5; cx.lineCap = 'round';
    cx.beginPath(); cx.moveTo(X, pool); cx.quadraticCurveTo(X + .4, wickTop + 4, wx + 2.2, wickTop); cx.stroke();

    // soot wisps (drawn behind the flame); positions are relative to the flame tip
    smoke.forEach(function (m) {
      var f = m.age / m.life, r = 2 + f * 8, a = .07 * (1 - f) * Math.min(1, m.age * 6);
      var sx = X + m.x, sy = fBase - fh + m.y;
      var gs = cx.createRadialGradient(sx, sy, 0, sx, sy, r);
      gs.addColorStop(0, 'rgba(120,110,110,' + a.toFixed(3) + ')'); gs.addColorStop(1, 'rgba(120,110,110,0)');
      cx.fillStyle = gs; cx.beginPath(); cx.arc(sx, sy, r, 0, 7); cx.fill();
    });
    // flame, built off screen then added as light
    fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fl.width, fl.height); fx.setTransform(s, 0, 0, s, 0, 0);
    // outer envelope: faint orange mantle with a soft edge
    fx.shadowColor = 'rgba(255,120,30,.45)'; fx.shadowBlur = 6 * s;
    flamePath(fx, X, fBase, fh * 1.05, fw * 1.3, ln * 1.05); fx.fillStyle = 'rgba(255,120,30,.22)'; fx.fill();
    // luminous zone: transparent at the base, white-yellow in the middle, orange at the tip
    fx.shadowColor = 'rgba(255,210,140,.9)'; fx.shadowBlur = 3 * s;
    g = fx.createLinearGradient(0, fBase, 0, fBase - fh);
    g.addColorStop(0, 'rgba(255,190,110,0)'); g.addColorStop(.12, 'rgba(255,190,120,.22)'); g.addColorStop(.24, 'rgba(255,226,170,.8)'); g.addColorStop(.38, 'rgba(255,248,226,1)');
    g.addColorStop(.6, 'rgba(255,220,130,.97)'); g.addColorStop(.84, 'rgba(255,150,52,.75)'); g.addColorStop(1, 'rgba(255,100,30,0)');
    flamePath(fx, X, fBase, fh, fw, ln); fx.fillStyle = g; fx.fill();
    fx.shadowBlur = 0;
    // hot core
    g = fx.createRadialGradient(X + ln * .2, fBase - fh * .3, 0, X + ln * .2, fBase - fh * .3, fw * 1.4);
    g.addColorStop(0, 'rgba(255,255,248,.95)'); g.addColorStop(1, 'rgba(255,250,230,0)');
    fx.fillStyle = g; flamePath(fx, X, fBase - fh * .16, fh * .55, fw * .6, ln * .6); fx.fill();
    // the dim, fuel-rich zone around the wick
    fx.globalCompositeOperation = 'destination-out';
    g = fx.createRadialGradient(X, fBase - fh * .14, 0, X, fBase - fh * .14, fw * 1.1);
    g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    fx.fillStyle = g; fx.beginPath(); fx.ellipse(X, fBase - fh * .14, fw * .85, fh * .2, 0, 0, 7); fx.fill();
    fx.globalCompositeOperation = 'source-over';
    // glow (the eye's bloom round a bright point)
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = 'lighter';
    var hx = (X + ln * .45) * s, hy = (fBase - fh * .45) * s, hr = fh * 2.4 * s;
    g = cx.createRadialGradient(hx, hy, 0, hx, hy, hr);
    g.addColorStop(0, 'rgba(255,196,120,' + (.42 * I).toFixed(3) + ')'); g.addColorStop(.18, 'rgba(255,160,70,' + (.16 * I).toFixed(3) + ')'); g.addColorStop(.5, 'rgba(255,140,60,' + (.05 * I).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,120,40,0)');
    cx.fillStyle = g; cx.fillRect(hx - hr, hy - hr, hr * 2, hr * 2);
    cx.globalAlpha = Math.min(1, .82 + .18 * I); cx.drawImage(fl, 0, 0); cx.globalAlpha = 1;
    cx.setTransform(s, 0, 0, s, 0, 0);
    // blue base where the vapour first meets air
    g = cx.createRadialGradient(X, fBase - fh * .02, 0, X, fBase - fh * .02, fw * 1.25);
    g.addColorStop(0, 'rgba(60,90,255,0)'); g.addColorStop(.7, 'rgba(70,105,255,.32)'); g.addColorStop(1, 'rgba(70,110,255,0)');
    cx.fillStyle = g; cx.beginPath(); cx.ellipse(X, fBase - fh * .02, fw * 1.2, fh * .09, 0, Math.PI, 0); cx.ellipse(X, fBase - fh * .02, fw * 1.2, fh * .05, 0, 0, Math.PI); cx.fill();
    // ember on the wick tip
    g = cx.createRadialGradient(wx + 2.2, wickTop, 0, wx + 2.2, wickTop, 2.4);
    g.addColorStop(0, 'rgba(255,190,90,.95)'); g.addColorStop(1, 'rgba(255,90,20,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(wx + 2.2, wickTop, 2.4, 0, 7); cx.fill();
    cx.globalCompositeOperation = 'source-over';

    // the room: darkness breathes with the flame, warmth leans with it
    dark.style.opacity = (1.12 - .32 * I).toFixed(3);
    warm.style.opacity = Math.min(1, .62 + .45 * (I - .7)).toFixed(3);
    warm.style.transform = 'translate3d(' + (ln * k * .5).toFixed(1) + 'px,0,0)';
    // the book's shadow is cast away from the flame and slides opposite to its lean
    var br = book.getBoundingClientRect(), bx = br.left + br.width / 2, byy = br.top + br.height / 2;
    var dxs = bx - flameX, dys = byy - flameY, dl = Math.hypot(dxs, dys) || 1;
    var len = 26 * (1.1 - .2 * I);
    book.style.setProperty('--shx', (dxs / dl * len - ln * k * .35).toFixed(1) + 'px');
    book.style.setProperty('--shy', (Math.max(0, dys / dl) * len * .5).toFixed(1) + 'px');
    book.style.setProperty('--sho', (.78 + .22 * (1.1 - I)).toFixed(3));
  }

  var running = false, raf = 0;
  function frame(ms) {
    var t = ms / 1000, dt = last ? Math.min(.05, t - last) : .016; last = t;
    step(t, dt); draw(t);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (running || RM) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(place, 120); });
  place();
  if (RM) { hs = 1; I = 1; lean = 0; draw(0); } else start();
})();
