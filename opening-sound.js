/* The sound of the timepiece (opening.html), December 31, 2026. No recordings: every sound is worked out here.
 *
 * One beat of a lever watch is three tiny knocks: a tooth unlocks, the tooth pushes the pallet stone, and the next tooth
 * drops onto the other stone. Their spacing follows from how fast the balance is swinging as it passes the lever
 * (opening-physics.js). The two stones sound slightly different, which makes the tick and the tock.
 * Five beats bring the long hand onto its next mark, and it lands there with the faintest chime: one tine of the studio's
 * music box (nile-musicbox.js), high D in its key of G, with the same overtones and a softer top.
 * Everything is kept very quiet, like a pocket watch held near the ear. The page is silent until someone asks for it.
 */
(function (root) {
  'use strict';
  var TAU = 2 * Math.PI, W0 = TAU * 2.5, SWING = 266, LIFT = Math.asin(26 / SWING) / W0, LOCK = Math.asin(18 / SWING) / W0; // seconds before and after the middle
  // [frequency, how long it rings in seconds, strength]: small, light parts, on the notes of the music box
  var TICK = [[1175, .0062, .34], [1568, .0058, .50], [2349, .0044, .34], [3136, .0030, .10]];
  var CASE = [[784, .014, .05], [1568, .018, .035]]; // the gold case answers softly
  var CHIME = [[2349.3, .30, 1], [4698.6, .11, .30], [7048, .055, .10]];
  function random(seed) { return function () { seed = seed * 16807 % 2147483647; return seed / 1073741823.5 - 1; }; }
  function knock(out, rate, at, power, modes, pitch, noise, rnd, soft) {
    var i0 = Math.round(at * rate), last = 0; soft = soft || .0021; // a rounded start: nothing in the sound is sharp
    modes.forEach(function (m) {
      var w = TAU * m[0] * pitch / rate, ph = rnd() * .6, len = Math.min(out.length - i0, Math.ceil(m[1] * 7 * rate));
      if (m[0] * pitch > rate * .45) return;
      for (var i = 0; i < len; i++) out[i0 + i] += power * m[2] * Math.min(1, i / (rate * soft)) * Math.exp(-i / (m[1] * rate)) * Math.sin(w * i + ph);
    });
    for (var i = 0; i < rate * .004 && i0 + i < out.length; i++) { var n = rnd(); out[i0 + i] += power * noise * .12 * (n - last) * Math.min(1, i / (rate * .001)) * Math.exp(-i / (rate * .0007)); last = n; } // the scrape of contact
  }
  // a beat: side 0 is the tick, side 1 the tock; it starts at the unlocking
  function beat(rate, side, seed) {
    var out = new Float32Array(Math.ceil(rate * .19)), r = random(seed), p = (side ? .94 : 1) * (1 + r() * .006), v = 1 + r() * .07;
    knock(out, rate, 0, .026 * v, TICK, p * 1.06, .10, r);
    knock(out, rate, LIFT - LOCK, .014 * v, TICK, p * .9, .16, r);
    knock(out, rate, 2 * LIFT, (side ? .066 : .074) * v, TICK, p, .12, r);
    knock(out, rate, 2 * LIFT + .0004, .07, CASE, p, 0, r);
    knock(out, rate, 2 * LIFT + .021 + r() * .002, .005, TICK, p * .8, .2, r); // the wheels behind take up their play
    return out;
  }
  function clink(rate, seed) {
    var out = new Float32Array(Math.ceil(rate * 1.6));
    knock(out, rate, 0, .017, CHIME, 1, 0, random(seed), .003);
    return out;
  }
  function click(rate) { // a pusher going down and coming back
    var out = new Float32Array(Math.ceil(rate * .3)), r = random(4711);
    knock(out, rate, 0, .05, TICK, .62, .2, r); knock(out, rate, 0, .05, CASE, .8, 0, r); knock(out, rate, .11, .024, TICK, .8, .2, r);
    return out;
  }
  var kit = { beat: beat, clink: clink, before: LIFT, after: LIFT };
  if (typeof module === 'object') { module.exports = kit; return; }

  var MIDNIGHT = Date.parse('2027-01-01T00:00:00-05:00'), AC = root.AudioContext || root.webkitAudioContext, w = document.getElementById('watch');
  if (!AC || !w) return;
  var ctx, out, beats, clinks, pressed, on = false, off = null, next = 0, timer, rest;
  function prepare() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} // as the music box does: heard on an iPhone set to silent
    ctx = new AC(); out = ctx.createGain(); out.gain.value = 0;
    var tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3800; tone.Q.value = .5; out.connect(tone); tone.connect(ctx.destination); // as the music box has
    var keep = function (data) { var b = ctx.createBuffer(1, data.length, ctx.sampleRate); b.getChannelData(0).set(data); return b; };
    beats = [0, 1].map(function (side) { return [1, 2, 3, 4].map(function (k) { return keep(beat(ctx.sampleRate, side, 911 * k + side * 77)); }); });
    pressed = keep(click(ctx.sampleRate));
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
      play(beats[odd][k % 4], at - LIFT, .62 + k % 7 * .015);
      if (next % 5 === 0 && (next <= 0 || document.body.dataset.phase === 'open')) play(clinks[k % 3], at + LIFT, .6); // from midnight until the doors open, the long hand rests at the top
    }
  }
  root.NileTick = { press: function () { if (on && ctx.state === 'running') play(pressed, 0, .7); } };
  function set(want) {
    if (want && !ctx) prepare();
    on = want; clearInterval(timer); clearTimeout(rest);
    b.classList.toggle('on', on); b.lastChild.textContent = on ? 'Mute the watch' : 'Hear it tick';
    out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, on ? .5 : .12);
    off = null;
    if (on) { ctx.resume().then(ahead, function () {}); timer = setInterval(ahead, 150); } else rest = setTimeout(function () { ctx.suspend(); }, 800);
  }
  var b = document.createElement('button'); b.type = 'button'; b.className = 'sound';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.6L12 18.6V5.4L7.6 9.5z" fill="currentColor"/><path class="waves" d="M15.2 9a4.2 4.2 0 0 1 0 6M17.8 6.4a8 8 0 0 1 0 11.2"/><path class="cross" d="M15.4 9.4l5.2 5.2M20.6 9.4l-5.2 5.2"/></svg><span>Hear it tick</span>';
  b.addEventListener('click', function () { set(!on); });
  Array.prototype.forEach.call(w.children, function (c) { c.setAttribute('aria-hidden', 'true'); }); w.removeAttribute('aria-hidden'); w.append(b);
  document.addEventListener('visibilitychange', function () { if (!on) return; if (document.hidden) { off = null; ctx.suspend(); } else ctx.resume().then(function () { off = null; ahead(); }, function () {}); });
})(this);
