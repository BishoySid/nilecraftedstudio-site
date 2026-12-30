/* The physics behind the timepiece (opening.js), December 30, 2026.
 *
 * Balance: a sprung wheel with friction, I·a = -k·x - c·v + torque, stepped 2,000 times a second. Left alone its
 * period is 2π√(I/k), here 0.4 s, the 18,000 beats an hour of a classic pocket watch.
 * Escapement: the train stands still until the swinging balance unlocks the lever. Unlocking costs a little energy and
 * lets the escape wheel recoil a touch; the freed tooth then pushes the balance on, and the next tooth is caught.
 * How far the balance swings is not set anywhere: it settles where each push makes up for the friction.
 * Regulator: like a watchmaker's index, it trims the spring by a hair so the watch keeps to the real clock.
 */
(function (root) {
  'use strict';
  var DEG = Math.PI / 180, W0 = 2 * Math.PI * 2.5;
  function Watch() {
    this.I = 1; this.k = this.I * W0 * W0; this.c = this.I * W0 / 200; // inertia, spring, friction (quality factor 200)
    this.lift = 26 * DEG; this.lock = 18 * DEG; this.push = 57; this.drag = 12; // half lift angle, end of unlocking, torques
    this.trim = 1; this.h = 5e-4; this.free = false;
  }
  // set the balance at a moment, counted in beats: whole numbers are the passes through the middle
  Watch.prototype.start = function (beats, swing) {
    this.x = swing * Math.sin(Math.PI * beats); this.v = swing * W0 * Math.cos(Math.PI * beats);
    this.beats = beats; this.n = Math.floor(beats); this.train = this.n; this.busy = false; this.swing = swing;
    this.dir = (this.n + 1) % 2 ? -1 : 1; // the way it will be moving at the next pass
  };
  Watch.prototype.step = function () {
    var p = this.x * this.dir, going = this.v * this.dir > 0, t = 0;
    if (!this.free) {
      if (!this.busy && going && p > -this.lift && p < 0) this.busy = true;
      if (this.busy) {
        if (p < -this.lock) { t = -this.drag * this.dir; this.train = this.n - .05 * Math.sin(Math.PI * (p + this.lift) / (this.lift - this.lock)); }
        else if (p < this.lift) { t = this.push * this.dir; this.train = this.n + (p + this.lock) / (this.lift + this.lock); }
        else { this.busy = false; this.n++; this.train = this.n; this.dir = -this.dir; }
      }
    }
    var x0 = this.v;
    this.v += (-this.k * this.trim * this.x - this.c * this.v + t) / this.I * this.h;
    this.x += this.v * this.h;
    if (x0 * this.v < 0) this.swing = Math.abs(this.x);
    var a = Math.atan2(this.x * W0, this.v) / Math.PI; // where in the swing, in beats
    this.beats = a + 2 * Math.round((this.beats - a) / 2);
  };
  // carry the watch forward to a moment of the real clock
  Watch.prototype.runTo = function (beats) {
    var off = beats - this.beats;
    if (!(Math.abs(off) < 3)) { this.start(beats, this.swing || 160 * DEG); return; } // the page was asleep: pick up from here
    this.trim = 1 + Math.max(-.03, Math.min(.03, off * .12));
    for (var i = Math.max(0, Math.min(3000, Math.round(off / 5 / this.h))); i > 0; i--) this.step();
  };

  // a charm on a chain: a damped pendulum in slow, uneven air
  function Charm(length, seed) { this.w2 = 9.81 / length; this.x = 0; this.v = 0; this.t = seed * 7; this.s = seed; }
  Charm.prototype.run = function (dt) {
    for (var n = Math.ceil(dt / .008), h = dt / n; n > 0; n--) {
      this.t += h;
      var air = .22 * Math.sin(this.t * .61 + this.s) * Math.sin(this.t * .23) + .12 * Math.sin(this.t * 1.7 + this.s * 2);
      this.v += (-this.w2 * Math.sin(this.x) - .35 * this.v + air) * h;
      this.x += this.v * h;
    }
  };
  var out = { Watch: Watch, Charm: Charm };
  if (typeof module === 'object') module.exports = out; else root.NilePhysics = out;
})(this);
