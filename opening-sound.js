/* The sound of the timepiece (opening.html), December 31, 2026. No recordings: every sound is worked out here.
 *
 * One beat of a lever watch is three tiny knocks: a tooth unlocks, the tooth pushes the pallet stone, and the next tooth
 * drops onto the other stone, which is the loudest. Their spacing follows from how fast the balance is swinging as it
 * passes the lever (opening-physics.js). The two stones sound slightly different, which makes the tick and the tock.
 * Five beats bring the long hand onto its next mark, and it lands there with a small, bright clink.
 * Browsers only allow sound after a tap, so the page is silent until someone asks for it.
 */
(function (root) {
  'use strict';
  var TAU = 2 * Math.PI, W0 = TAU * 2.5, SWING = 266, LIFT = Math.asin(26 / SWING) / W0, LOCK = Math.asin(18 / SWING) / W0; // seconds before and after the middle
  // [frequency, how long it rings in seconds, strength]
  var TICK = [[1180, .006, .30], [2450, .0075, .55], [3900, .009, .8], [5350, .007, .7], [7600, .005, .45], [10400, .003, .25]];
  var CASE = [[640, .016, .10], [2140, .03, .07], [3320, .038, .06]]; // the gold case answers softly
  var CLINK = [[3270, .11, .42], [3292, .10, .30], [5480, .075, .42], [8120, .05, .30], [11300, .03, .16]];
  function random(seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1; }; }
  function knock(out, rate, at, power, modes, pitch, noise, rnd) {
    var i0 = Math.round(at * rate), last = 0;
    modes.forEach(function (m) {
      var w = TAU * m[0] * pitch / rate, ph = rnd() * .6, len = Math.min(out.length - i0, Math.ceil(m[1] * 7 * rate));
      if (m[0] * pitch > rate * .45) return;
      for (var i = 0; i < len; i++) out[i0 + i] += power * m[2] * Math.min(1, i / (rate * .00025)) * Math.exp(-i / (m[1] * rate)) * Math.sin(w * i + ph);
    });
    for (var i = 0; i < rate * .004 && i0 + i < out.length; i++) { var n = rnd(); out[i0 + i] += power * noise * (n - last) * Math.exp(-i / (rate * .0007)); last = n; } // the scrape of contact
  }
  // a beat: side 0 is the tick, side 1 the tock; it starts at the unlocking
  function beat(rate, side, seed) {
    var out = new Float32Array(Math.ceil(rate * .19)), r = random(seed), p = (side ? .93 : 1) * (1 + r() * .006), v = 1 + r() * .07;
    knock(out, rate, 0, .20 * v, TICK, p * 1.06, .35, r);
    knock(out, rate, LIFT - LOCK, .13 * v, TICK, p * .9, .5, r);
    knock(out, rate, 2 * LIFT, (side ? .42 : .47) * v, TICK, p, .4, r);
    knock(out, rate, 2 * LIFT + .0004, .5, CASE, p, 0, r);
    knock(out, rate, 2 * LIFT + .021 + r() * .002, .030, TICK, p * .78, .5, r); // the wheels behind take up their play
    knock(out, rate, 2 * LIFT + .034 + r() * .003, .014, TICK, p * .7, .5, r);
    return out;
  }
  function clink(rate, seed) {
    var out = new Float32Array(Math.ceil(rate * .7)), r = random(seed);
    knock(out, rate, 0, .20, CLINK, 1 + r() * .002, .45, r);
    knock(out, rate, .0135, .05, CLINK, 1.01, .2, r); // the tip rebounds once
    return out;
  }
  var kit = { beat: beat, clink: clink, before: LIFT, after: LIFT };
  if (typeof module === 'object') { module.exports = kit; return; }

  var MIDNIGHT = Date.parse('2027-01-01T00:00:00-05:00'), AC = root.AudioContext || root.webkitAudioContext, w = document.getElementById('watch');
  if (!AC || !w) return;
  var ctx, out, beats, clinks, on = false, off = null, next = 0, timer, rest;
  function prepare() {
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
    var keep = function (data) { var b = ctx.createBuffer(1, data.length, ctx.sampleRate); b.getChannelData(0).set(data); return b; };
    beats = [0, 1].map(function (side) { return [1, 2, 3, 4].map(function (k) { return keep(beat(ctx.sampleRate, side, 911 * k + side * 77)); }); });
    clinks = [1, 2, 3].map(function (k) { return keep(clink(ctx.sampleRate, 503 * k)); });
  }
  function play(buffer, at, level) {
    var s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer; g.gain.value = level;
    s.connect(g); g.connect(out); s.start(Math.max(at, ctx.currentTime));
  }
  // Beats fall every 200 ms, counted towards midnight, exactly as the balance on the page is kept.
  function ahead() {
    if (!on || ctx.state !== 'running') { off = null; return; }
    var now = (Date.now() - MIDNIGHT) / 1e3, seen = ctx.currentTime - now;
    if (off === null || Math.abs(seen - off) > .06) { off = seen; next = Math.ceil((now + .06) * 5); } // starting, or the page was asleep
    else off += (seen - off) * .04; // follow the clock gently, so the ticks stay even
    for (; next / 5 < now + .7; next++) {
      var at = next / 5 + off - (ctx.outputLatency || ctx.baseLatency || 0), odd = Math.abs(next % 2), k = Math.abs(Math.imul(next, 40503) >> 4);
      play(beats[odd][k % 4], at - LIFT, .94 + k % 7 * .02);
      if (next % 5 === 0 && (next <= 0 || document.body.dataset.phase === 'open')) play(clinks[k % 3], at + LIFT, 1); // from midnight until the doors open, the long hand rests at the top
    }
  }
  function set(want) {
    if (want && !ctx) prepare();
    on = want; clearInterval(timer); clearTimeout(rest);
    b.classList.toggle('on', on); b.lastChild.textContent = on ? 'Mute the watch' : 'Hear it tick';
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? .9 : 0, ctx.currentTime, .03);
    off = null;
    if (on) { ctx.resume().then(ahead, function () {}); timer = setInterval(ahead, 150); } else rest = setTimeout(function () { ctx.suspend(); }, 800);
  }
  var b = document.createElement('button'); b.type = 'button'; b.className = 'sound';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.6V5.4L7.6 9.5z" fill="currentColor"/><path class="waves" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.4a8 8 0 0 1 0 11.2"/><path class="cross" d="M15.4 9.4l5.2 5.2M20.6 9.4l-5.2 5.2"/></svg><span>Hear it tick</span>';
  b.addEventListener('click', function () { set(!on); });
  Array.prototype.forEach.call(w.children, function (c) { c.setAttribute('aria-hidden', 'true'); }); w.removeAttribute('aria-hidden'); w.append(b);
  document.addEventListener('visibilitychange', function () { if (!on) return; if (document.hidden) { off = null; ctx.suspend(); } else ctx.resume().then(function () { off = null; ahead(); }, function () {}); });
})(this);
