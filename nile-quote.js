/*!
 * Nile Crafted Studio — custom order request form.
 * Any link or button with data-quote opens it (data-category / data-occasion pre-select those fields).
 * Sending opens the visitor's own email or messages app with everything filled in;
 * nothing is sent anywhere by this site. An unfinished request is kept in this browser only (14 days),
 * so a visitor who leaves mid-way can pick up where they left off.
 * Deep link: nilecraftedstudio.com/#quote opens the form.
 */
(function () {
  'use strict';

  var CONFIG = {
    email: 'nilecraftedstudio@gmail.com',
    sms: '+18624140499',
    phoneLabel: '(862) 414-0499',
    categories: ['Bridal & Bridal Party Gifts', 'Personalized Apparel', 'Gifts & Keepsakes', 'Events & Celebrations', 'Business & Group Orders', 'Something else'],
    // same families as the apparel form; keep the quick start list in index.html in step.
    // nile-occasions.js leaves out dated ones that have passed and adds the ones coming up
    occasions: ['Wedding', 'Engagement', 'Bridal Shower', 'Bachelorette', 'Baby Shower', 'New Baby', 'Baptism / Communion', 'Birthday', 'Anniversary', 'Valentine\'s Day', 'Graduation', 'Eid', 'Holiday', 'Memorial', 'Corporate Event', 'Just Because', 'Other'],
    // same choices as nile-apparel.js; delivery is worded shorter to fit half a phone's width
    budgets: ['Under $50', '$50\u2013$100', '$100\u2013$200', '$200\u2013$400', '$400+', 'Please provide a quote'],
    delivery: ['Local pickup', 'Local delivery', 'Shipping'],
    found: ['Instagram', 'Friend or family', 'Google or web search', 'Wedding vendor or venue', 'Market or event', 'I’ve ordered before', 'Somewhere else'],
    // the occasion that goes with a collection when the card or link names none (same pills as the home page cards)
    occasionFor: { 'Bridal & Bridal Party Gifts': 'Wedding', 'Gifts & Keepsakes': 'Just Because', 'Events & Celebrations': 'Birthday', 'Business & Group Orders': 'Corporate Event' },
    draftKey: 'ncs-order-draft',
    draftDays: 14,
    // Personalization (Dec 16 2026). Line lengths are kept short so the words stay inside the real stitch / print / engrave area.
    line1Max: 24,
    line2Max: 24,
    // Price tag shown beside the optional second line, e.g. '+$5'. Empty = no price on the form (quoted with the design preview).
    line2Price: '',
    fonts: [
      { id: 'Script', css: '"Pinyon Script",cursive', note: 'flowing' },
      { id: 'Serif', css: '"Cormorant Garamond",Georgia,serif', note: 'classic' },
      { id: 'Bold sans', css: '"Jost",system-ui,sans-serif', note: 'modern' }
    ],
    colours: [
      { id: 'Gold', hex: '#b08d3e' },
      { id: 'Rose gold', hex: '#c98e80' },
      { id: 'Espresso', hex: '#3b2a1e' },
      { id: 'Black', hex: '#1d1a18' },
      { id: 'White', hex: '#ffffff' }
    ],
    accents: [
      { id: 'Floral monogram', icon: 'floral' },
      { id: 'Minimalist crest', icon: 'crest' },
      { id: 'Heart & star detail', icon: 'heart' },
      { id: 'I’ll send my logo or photo', icon: 'photo' }
    ],
    // Mockups the live preview can show; the text box is the area we can actually print / stitch / engrave (percent of the stage).
    products: [
      { id: 'Crewneck', zone: [30, 28, 40, 38] },
      { id: 'Mug', zone: [27, 26, 38, 48] },
      { id: 'Sign', zone: [22, 16, 56, 58] }
    ]
  };

  var CSS = [
    '.ncq-open{overflow:hidden}',
    '.ncq-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;overflow:clip;background:rgba(42,31,26,0);transition:background-color .25s ease}',
    '.ncq-overlay[hidden]{display:none}',
    '.ncq-overlay.is-in{background:rgba(42,31,26,.55)}',
    '@media(min-width:640px){.ncq-overlay{align-items:center;padding:24px}}',
    '.ncq-dialog{--ink:#3b2a1e;--muted:#6e5644;--gold:#7f6323;--cream:#fbf7f2;--line:#e3d5c6;background:var(--cream);color:var(--ink);width:100%;max-width:520px;max-height:92vh;box-sizing:border-box;display:flex;flex-direction:column;overflow:hidden;border-radius:20px 20px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.18);transform:translateY(calc(100% + 40px));transition:transform .28s cubic-bezier(.2,.7,.3,1);font-family:"Jost",system-ui,sans-serif}',
    '.ncq-overlay.is-in .ncq-dialog{transform:none}',
    // the window itself never scrolls or fades: it slides in solid, and only this inner part scrolls
    '.ncq-scroll{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;padding:24px 20px calc(20px + env(safe-area-inset-bottom))}',
    '.ncq-scroll::-webkit-scrollbar{width:12px}',
    '.ncq-scroll::-webkit-scrollbar-track{background:transparent;margin:18px 0}',
    '.ncq-scroll::-webkit-scrollbar-thumb{background:#d6c3ae;background-clip:content-box;border:4px solid transparent;border-radius:999px}',
    '@supports not selector(::-webkit-scrollbar){.ncq-scroll{scrollbar-width:thin;scrollbar-color:#d6c3ae transparent}}',
    '@media(min-width:640px){.ncq-dialog{border-radius:20px;transform:translateY(calc(50vh + 50% + 40px))}.ncq-scroll{padding:32px}}',
    '.ncq-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:4px}',
    '.ncq-eyebrow{font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold);margin:0 0 6px}',
    '.ncq-title{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-size:30px;line-height:1.15;font-weight:500}',
    '.ncq-sub{margin:6px 0 18px;color:var(--muted);font-size:15px;line-height:1.5}',
    '.ncq-sub a{color:var(--ink)}',
    '.ncq-share{all:unset;cursor:pointer;color:var(--ink);border-bottom:1px solid currentColor;display:inline-block;min-height:24px;line-height:24px}',
    '.ncq-share:focus-visible{outline:2px solid var(--gl-label,#7f6323);outline-offset:2px}',
    '.ncq-x{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);cursor:pointer;display:grid;place-items:center}',
    '.ncq-dialog :focus-visible{outline:2px solid var(--gold);outline-offset:2px}',
    '.ncq-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}',
    '.ncq-f{min-width:0;display:flex;flex-direction:column;justify-content:flex-end}',
    '.ncq-full{grid-column:1/-1}',
    '.ncq-f label{display:block;font-size:14px;font-weight:500;margin:0 0 6px}',
    '.ncq-f label small{font-weight:400;color:var(--muted)}',
    '.ncq-dialog input,.ncq-dialog select,.ncq-dialog textarea{width:100%;box-sizing:border-box;min-height:46px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:16px}',
    // one height for every one-line box, so side-by-side fields line up on every device
    '.ncq-f>input,.ncq-f>select{height:48px;min-width:0;max-width:100%;margin:0}',
    '.ncq-dialog textarea{min-height:110px;resize:vertical}',
    '.ncq-chips{display:flex;flex-wrap:wrap;gap:8px;border:0;margin:0;padding:0;min-width:0}',
    '.ncq-chips legend{font-size:14px;font-weight:500;margin:0 0 8px;padding:0}',
    '.ncq-chip{position:relative}',
    '.ncq-chip input{position:absolute;opacity:0;width:1px;height:1px;min-height:0;margin:0}',
    '.ncq-chip span{display:inline-flex;align-items:center;min-height:42px;padding:8px 15px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font-size:15px;cursor:pointer;transition:background .15s,border-color .15s,color .15s}',
    '.ncq-chip span:hover{border-color:var(--gold)}',
    '.ncq-chip input:checked+span{background:var(--ink);border-color:var(--ink);color:#fff}',
    '.ncq-chip input:focus-visible+span{outline:2px solid var(--gold);outline-offset:2px}',
    '.ncq-note{margin:8px 0 0;padding:10px 12px;border-radius:12px;background:#f6ece0;color:var(--ink);font-size:14px;line-height:1.45}',
    '.ncq-note[hidden],.ncq-f[hidden]{display:none}',
    '.ncq-link{all:unset;cursor:pointer;color:var(--ink);border-bottom:1px solid currentColor;display:inline-block;min-height:24px;line-height:24px}',
    '.ncq-done [data-ncq-web]{border-bottom:1px solid currentColor}',
    '.ncq-link:focus-visible{outline:2px solid var(--gold);outline-offset:2px}',
    '.ncq-err{color:#a12d2d;font-size:14px;margin:8px 0 0}',
    '.ncq-err:empty{display:none}',
    '.ncq-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}',
    '.ncq-btn{flex:1 1 180px;min-height:50px;border-radius:999px;font:inherit;font-size:13px;letter-spacing:.16em;text-transform:uppercase;cursor:pointer;border:1px solid #c98e80;background:#c98e80;color:#fff}',
    '.ncq-btn.alt{background:transparent;color:var(--ink);border-color:var(--ink)}',
    '.ncq-fine{font-size:13px;color:var(--muted);margin:12px 0 0;text-align:center}',
    '.ncq-done{text-align:center;padding:16px 0 4px}',
    '.ncq-done .ncq-title{font-size:26px}',
    '.ncq-dialog [aria-invalid=true]{border-color:#a12d2d}',
    '.ncq-hp{position:absolute!important;left:-9999px!important;width:1px!important;height:1px!important;overflow:hidden!important}',
    // Personalize it: live preview card (sticks to the top of the form while its fields are on screen, keyboard open or not)
    '.ncq-pz{display:grid;gap:14px;border-top:1px solid var(--line);padding-top:16px;margin-top:2px}',
    '.ncq-pz-h{font-family:"Cormorant Garamond",Georgia,serif;font-size:22px;font-weight:500;margin:0}',
    '.ncq-pz-h:focus{outline:none!important}',
    '.ncq-pz-h small{font-family:"Jost",system-ui,sans-serif;font-size:13px;color:var(--muted);font-weight:400}',
    '.ncq-pv{position:sticky;top:-24px;z-index:2;margin:-6px -20px 0;padding:8px 20px 12px;background:var(--cream);box-shadow:0 10px 14px -12px rgba(59,42,30,.35)}',
    '@media(min-width:640px){.ncq-pv{top:-32px;margin:-6px -32px 0;padding:8px 32px 12px}}',
    '.ncq-pv-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}',
    '.ncq-pv-lbl{font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold)}',
    '.ncq-pv-prod{display:flex;gap:4px;padding:3px;border:1px solid var(--line);border-radius:999px;background:#fff}',
    '.ncq-pv-prod button{all:unset;box-sizing:border-box;cursor:pointer;min-height:30px;padding:4px 11px;border-radius:999px;font-size:13px;color:var(--muted)}',
    '.ncq-pv-prod button[aria-pressed=true]{background:var(--ink);color:#fff}',
    '.ncq-pv-prod button:focus-visible{outline:2px solid var(--gold);outline-offset:1px}',
    '.ncq-stage{position:relative;width:100%;max-width:300px;margin:0 auto;aspect-ratio:240/150;border-radius:14px;background:radial-gradient(120% 90% at 50% 0%,#fff 0%,#f6ebe3 60%,#efdcd2 100%);overflow:hidden}',
    '.ncq-stage svg.ncq-mock{position:absolute;inset:0;width:100%;height:100%}',
    '.ncq-zone{position:absolute;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center;overflow:hidden;line-height:1.05}',
    '.ncq-zone>*{max-width:100%;white-space:nowrap;overflow-wrap:anywhere}',
    '.ncq-acc{display:block;height:24%;max-height:26px;aspect-ratio:1}',
    '.ncq-acc:empty{display:none}',
    '.ncq-acc svg{width:100%;height:100%;display:block}',
    '.ncq-t1.is-ph{opacity:.38}',
    '.ncq-t2:empty{display:none}',
    '.ncq-zone[data-font="Bold sans"] .ncq-t1,.ncq-zone[data-font="Bold sans"] .ncq-t2{font-weight:500;text-transform:uppercase;letter-spacing:.08em}',
    '.ncq-zone[data-font="Serif"] .ncq-t1{font-weight:600}',
    '.ncq-zone.is-light{text-shadow:0 0 1px rgba(59,42,30,.75),0 1px 2px rgba(59,42,30,.35)}',
    '@media(max-width:639px){.ncq-stage{max-width:270px}}',
    '@media(max-height:560px){.ncq-stage{max-width:190px}}',
    '.ncq-kb .ncq-stage{max-width:170px}',
    '.ncq-lrow{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
    '.ncq-lrow label{margin:0 0 6px}',
    '.ncq-count{font-size:13px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.ncq-count.is-near{color:#a2582f}',
    '.ncq-price{display:inline-block;margin-left:4px;padding:1px 8px;border-radius:999px;background:#f3e6c9;color:#6b531c;font-size:12px;font-weight:500}',
    '.ncq-chips.sm span{min-height:40px;padding:6px 13px;font-size:14px}',
    '.ncq-chips .f-Script{font-family:"Pinyon Script",cursive;font-size:21px}',
    '.ncq-chips .f-Serif{font-family:"Cormorant Garamond",Georgia,serif;font-size:18px;font-weight:600}',
    '.ncq-chips .f-Bold{font-weight:500;text-transform:uppercase;letter-spacing:.08em;font-size:13px}',
    '.ncq-chip b{font-weight:400}',
    '.ncq-chip i{display:inline-block;width:16px;height:16px;border-radius:50%;margin-right:7px;border:1px solid rgba(59,42,30,.25);flex:none}',
    '.ncq-chip svg{width:18px;height:18px;margin-right:6px;flex:none}',
    '.ncq-chips legend small{font-weight:400;color:var(--muted)}',
    '.ncq-hint{margin:0;padding:10px 12px;border-radius:12px;background:#f6ece0;color:var(--ink);font-size:14px;line-height:1.45}',
    '.ncq-hint[hidden]{display:none}',
    '.ncq-ok{display:flex;gap:10px;align-items:flex-start;margin:18px 0 0;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff;cursor:pointer;font-size:15px;line-height:1.4}',
    '.ncq-ok[hidden]{display:none}',
    '.ncq-ok input{flex:none;width:22px;height:22px;min-height:0;margin:0;accent-color:#3b2a1e}',
    '.ncq-ok small{display:block;color:var(--muted);font-size:13px}',
    '.ncq-ok:has(input[aria-invalid=true]){border-color:#a12d2d}',
    '.ncq-ok:has(input:checked){border-color:#9d7f39;background:#fbf4e6}',
    '@media(max-width:380px){.ncq-grid{grid-template-columns:minmax(0,1fr)}}',
    '@media(prefers-reduced-motion:reduce){.ncq-overlay,.ncq-dialog{transition:none}}'
  ].join('\n');

  // Order reference (nightly optimizer, Dec 15 2026): a short code like NCS-1215-K7QM in the subject, the message
  // and the confirmation, so Randa can find, label and match every request (email or text) and the client can quote it.
  function orderRef() {
    var abc = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', n = [], r = '', d = new Date(), i;
    try { n = Array.prototype.slice.call(crypto.getRandomValues(new Uint32Array(4))); } catch (e) { for (i = 0; i < 4; i++) n.push(Math.floor(Math.random() * 1e9)); }
    for (i = 0; i < 4; i++) r += abc.charAt(n[i] % abc.length);
    return 'NCS-' + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + r;
  }
  // Share loop (nightly optimizer, Dec 16 2026): after a request, offer to send the site to the people planning with them.
  // Uses the phone's share sheet where there is one, otherwise copies the link.
  function shareSite(btn) {
    var url = 'https://www.nilecraftedstudio.com/';
    var data = { title: 'Nile Crafted Studio', text: 'Custom gifts, apparel and wedding keepsakes from Nile Crafted Studio', url: url };
    var shown = function (t) { btn.textContent = t; };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    try { navigator.clipboard.writeText(url).then(function () { shown('Link copied'); }, function () { shown('nilecraftedstudio.com'); }); } catch (e) { shown('nilecraftedstudio.com'); }
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ---- Personalize it: live preview -------------------------------------------------------------
  var ICONS = {
    floral: '<path d="M12 21V11"/><path d="M12 16c-3 0-5-2-5-4.5 3 0 5 2 5 4.5zM12 16c3 0 5-2 5-4.5-3 0-5 2-5 4.5z"/><circle cx="12" cy="7" r="2.3"/><path d="M12 4.7V2.8M14.3 7h1.9M9.7 7H7.8M13.7 5.3l1.3-1.3M10.3 5.3L9 4"/>',
    crest: '<path d="M12 2.8l7 2.9v5.2c0 4.6-3 8-7 10.2-4-2.2-7-5.6-7-10.2V5.7z"/><path d="M12 7l3.6 1.5v2.7c0 2.4-1.5 4.2-3.6 5.4-2.1-1.2-3.6-3-3.6-5.4V8.5z"/>',
    heart: '<path d="M11 20s-7-4.4-7-9.8a4 4 0 0 1 7-2.1 4 4 0 0 1 7 2.1c0 5.4-7 9.8-7 9.8z"/><path d="M19.5 2.2l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z"/>',
    photo: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7l1.5-2.8h4L15.5 7"/><circle cx="12" cy="13.5" r="3.3"/>'
  };
  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + ICONS[name] + '</svg>';
  }
  var MOCKS = {
    Crewneck: '<path d="M90 16q30 18 60 0l36 13 36 62-24 13-26-40v78H68V64l-26 40-24-13 36-62z" fill="#f1e7d8" stroke="#d3bfa4" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<path d="M90 16q30 22 60 0" fill="none" stroke="#d3bfa4" stroke-width="5" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M70 136h100M22 95l20 10M198 95l-20 10" stroke="#d3bfa4" stroke-width="3" opacity=".7"/>',
    Mug: '<path d="M162 52c30 0 30 58 0 58" fill="none" stroke="#e3d6c4" stroke-width="10" stroke-linecap="round"/>' +
      '<path d="M56 30h108v98a12 12 0 0 1-12 12H68a12 12 0 0 1-12-12z" fill="#fffdf9" stroke="#d9cbb8" stroke-width="1.4"/>' +
      '<ellipse cx="110" cy="30" rx="54" ry="7" fill="#f4ede3" stroke="#d9cbb8" stroke-width="1.4"/>' +
      '<path d="M66 40v84" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>',
    Sign: '<rect x="44" y="12" width="152" height="114" rx="8" fill="rgba(255,255,255,.6)" stroke="#cdbca5" stroke-width="1.4"/>' +
      '<path d="M56 22l30 0-34 40zM170 116l18-22v22z" fill="#fff" opacity=".7"/>' +
      '<rect x="36" y="124" width="168" height="13" rx="3" fill="#c6a65a"/><rect x="36" y="124" width="168" height="4" rx="2" fill="#e2c988"/>'
  };
  function mock(p) { return '<svg class="ncq-mock" viewBox="0 0 240 150" aria-hidden="true" focusable="false">' + MOCKS[p] + '</svg>'; }
  function chipGroup(name, legend, items, checked, cls, render) {
    return '<fieldset class="ncq-chips sm ' + (cls || '') + '"><legend>' + legend + '</legend>' + items.map(function (it) {
      return '<label class="ncq-chip"><input type="radio" name="' + name + '" value="' + esc(it.id) + '"' + (it.id === checked ? ' checked' : '') + '><span>' + render(it) + '</span></label>';
    }).join('') + '</fieldset>';
  }
  function personalizeHTML() {
    var c = CONFIG;
    return '<div class="ncq-pz ncq-full" role="group" aria-labelledby="ncq-pz-h">' +
      '<p class="ncq-note" data-ncq-chosen style="margin:0" hidden><span data-ncq-chosensay></span> <button type="button" class="ncq-link" data-ncq-change>Change</button></p>' +
      '<h3 class="ncq-pz-h" id="ncq-pz-h" tabindex="-1">Personalize it <small>(optional)</small></h3>' +
      '<div class="ncq-pv"><div class="ncq-pv-top"><span class="ncq-pv-lbl" id="ncq-pv-lbl">Live preview</span>' +
      '<div class="ncq-pv-prod" role="group" aria-label="Show the preview on">' + c.products.map(function (p, i) {
        return '<button type="button" data-ncq-prod="' + p.id + '" aria-pressed="' + (i === 0) + '">' + p.id + '</button>';
      }).join('') + '</div></div>' +
      '<div class="ncq-stage" role="img" aria-labelledby="ncq-pv-lbl" aria-describedby="ncq-pv-say"><span data-ncq-mock></span>' +
      '<div class="ncq-zone" aria-hidden="true"><span class="ncq-acc"></span><span class="ncq-t1">Your name</span><span class="ncq-t2"></span></div></div>' +
      '<span class="sr-only" id="ncq-pv-say" aria-live="polite"></span></div>' +
      '<div class="ncq-f"><div class="ncq-lrow"><label for="ncq-l1">Line 1: name or initials</label><span class="ncq-count" id="ncq-l1-c">0 / ' + c.line1Max + '</span></div>' +
      '<input id="ncq-l1" name="line1" type="text" maxlength="' + c.line1Max + '" autocomplete="off" autocapitalize="words" spellcheck="true" placeholder="e.g. Sarah &amp; James, or S&amp;J" aria-describedby="ncq-l1-c"></div>' +
      '<div class="ncq-f"><div class="ncq-lrow"><label for="ncq-l2">Line 2: date or subtitle <small>(optional)</small>' + (c.line2Price ? '<span class="ncq-price">' + esc(c.line2Price) + '</span>' : '') + '</label><span class="ncq-count" id="ncq-l2-c">0 / ' + c.line2Max + '</span></div>' +
      '<input id="ncq-l2" name="line2" type="text" maxlength="' + c.line2Max + '" autocomplete="off" spellcheck="true" placeholder="e.g. 06.14.2027 or Bride Squad" aria-describedby="ncq-l2-c"></div>' +
      chipGroup('font', 'Font style', c.fonts, 'Serif', '', function (f) { return '<b class="f-' + f.id.split(' ')[0] + '">' + esc(f.id) + '</b>'; }) +
      chipGroup('colour', 'Thread or vinyl color', c.colours, 'Gold', '', function (k) { return '<i style="background:' + k.hex + '"></i>' + esc(k.id); }) +
      chipGroup('accent', 'Studio accent <small>(optional, tap again to clear)</small>', c.accents, '', '', function (a) { return icon(a.icon) + esc(a.id); }) +
      '<p class="ncq-hint" data-ncq-photohint hidden>When your email or text opens, attach your logo or photo before you press send, or reply with it later. Any photo straight from your phone is fine.</p>' +
      '</div>';
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }
  function val(name) { var el = form.querySelector('[name="' + name + '"]' + (form.querySelector('input[type=radio][name="' + name + '"]') ? ':checked' : '')); return el ? el.value.trim() : ''; }
  var product = CONFIG.products[0].id, productPicked = false;
  function setProduct(p) {
    product = p;
    Array.prototype.forEach.call(form.querySelectorAll('[data-ncq-prod]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ncq-prod') === p)); });
    form.querySelector('[data-ncq-mock]').innerHTML = mock(p);
    var z = byId(CONFIG.products, p).zone, zone = form.querySelector('.ncq-zone');
    zone.style.left = z[0] + '%'; zone.style.top = z[1] + '%'; zone.style.width = z[2] + '%'; zone.style.height = z[3] + '%';
    preview();
  }
  function productFor(category) {
    return /Gifts & Keepsakes/.test(category) ? 'Mug' : /Events/.test(category) ? 'Sign' : 'Crewneck';
  }
  // shrink a line until it fits the print area; past a readable minimum, let a long line wrap instead of turning to dust
  function fit(el, size, min) {
    el.style.whiteSpace = 'nowrap';
    el.style.fontSize = size + 'px';
    for (var i = 0; i < 20 && el.scrollWidth > el.clientWidth + 1 && size > min; i++) { size *= 0.92; el.style.fontSize = size + 'px'; }
    if (el.scrollWidth > el.clientWidth + 1) { el.style.whiteSpace = 'normal'; el.style.fontSize = min + 'px'; }
  }
  function preview() {
    if (!form) return;
    var l1 = val('line1'), l2 = val('line2'), font = byId(CONFIG.fonts, val('font')), col = byId(CONFIG.colours, val('colour')), acc = val('accent');
    var zone = form.querySelector('.ncq-zone'), t1 = zone.querySelector('.ncq-t1'), t2 = zone.querySelector('.ncq-t2'), a = zone.querySelector('.ncq-acc');
    zone.setAttribute('data-font', font.id);
    zone.style.fontFamily = font.css; zone.style.color = col.hex;
    zone.classList.toggle('is-light', col.id === 'White');
    t1.textContent = l1 || 'Your name'; t1.classList.toggle('is-ph', !l1);
    t2.textContent = l2;
    a.innerHTML = acc ? icon(byId(CONFIG.accents, acc).icon, acc.indexOf('photo') > -1 ? ' stroke-dasharray="2 2"' : '') : '';
    var h = zone.clientHeight || 60, scale = font.id === 'Script' ? 1.25 : font.id === 'Bold sans' ? 0.8 : 1;
    var share = (acc ? 0.62 : 0.78) / (l2 ? 1.55 : 1);
    t1.style.maxWidth = t2.style.maxWidth = zone.clientWidth + 'px';
    fit(t1, h * share * 0.74 * scale, Math.max(9, h * 0.15 * scale));
    if (l2) fit(t2, h * share * 0.44 * scale, Math.max(8, h * 0.11 * scale));
    [['line1', 'ncq-l1-c', CONFIG.line1Max], ['line2', 'ncq-l2-c', CONFIG.line2Max]].forEach(function (r) {
      var n = val(r[0]).length, c = form.querySelector('#' + r[1]);
      c.textContent = n + ' / ' + r[2]; c.classList.toggle('is-near', n >= r[2] - 3);
    });
    form.querySelector('[data-ncq-photohint]').hidden = !(acc && acc.indexOf('photo') > -1);
    var ok = form.querySelector('.ncq-ok');
    ok.hidden = !(l1 || l2);
  }
  // spoken summary for screen readers, only after typing pauses (not on every key)
  var sayTimer;
  function say() {
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () {
      var l1 = val('line1'), l2 = val('line2');
      if (!l1 && !l2) return;
      form.querySelector('#ncq-pv-say').textContent = 'Preview on ' + product.toLowerCase() + ': ' + [l1, l2].filter(Boolean).join(', ') + ', ' + val('font') + ' font, ' + val('colour') + (val('accent') ? ', ' + val('accent') : '') + '.';
    }, 900);
  }

  var overlay, dialog, scroller, form, done, lastFocus, hideTimer, fromHash = false, ref = '', sent = false, wasSent = false;

  function pick(id, name, list) {
    return '<select id="' + id + '" name="' + name + '"><option value="">Choose one</option>' + list.map(function (v) { return '<option>' + esc(v) + '</option>'; }).join('') + '</select>';
  }
  function today() { var t = new Date(); return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }

  // Tells the optional visitor statistics (nile-events.js) what happened. Never carries anything the visitor typed.
  function track(name, params) { try { document.dispatchEvent(new CustomEvent('ncs:track', { detail: { name: name, params: params || {} } })); } catch (e) {} }

  // ---- Unfinished requests, kept in this browser only ----
  // One draft per collection, so a wedding order never shows up inside a business order:
  // { v: 2, last: 'Gifts & Keepsakes', drafts: { 'Gifts & Keepsakes': { t, from, product, ref, sent, ...fields } } }
  var FIELDS = ['occasion', 'category', 'sizes', 'date', 'qty', 'line1', 'line2', 'font', 'colour', 'accent', 'notes', 'budget', 'delivery', 'where', 'name', 'contact', 'found'];
  var TYPED = /^(occasion|category|sizes|date|qty|line1|line2|accent|notes|budget|delivery|where|name|contact)$/;
  var journey = null;                          // the collection whose draft is on the form ('' = none picked yet)
  var from = '';                               // the occasion the card or link asked for, to tell it from one the visitor picked
  var asked = { category: '', occasion: '' };  // what the last card or button named, for "Start fresh"
  var displaced = null;                        // a draft covered up while the visitor changes the collection by hand
  function readStore() {
    var s = null, out = { v: 2, last: '', drafts: {} };
    try { s = JSON.parse(localStorage.getItem(CONFIG.draftKey) || 'null'); } catch (e) {}
    if (!s || typeof s !== 'object') return out;
    // before Jan 1 2027 there was a single draft for everything: file it under its own collection
    if (s.v !== 2) { var d = {}; d[typeof s.category === 'string' ? s.category : ''] = s; s = { last: s.category, drafts: d }; }
    [''].concat(CONFIG.categories).forEach(function (k) {
      var d = s.drafts && s.drafts[k];
      if (d && typeof d === 'object' && Date.now() - d.t < CONFIG.draftDays * 864e5) out.drafts[k] = d;
    });
    if (out.drafts[s.last]) out.last = s.last;
    return out;
  }
  function writeStore(s) {
    try { if (Object.keys(s.drafts).length) localStorage.setItem(CONFIG.draftKey, JSON.stringify(s)); else localStorage.removeItem(CONFIG.draftKey); } catch (e) {}
  }
  // did the visitor add anything, beyond what the card filled in for them?
  function typed(k, v, category, occasion) { return !!v && TYPED.test(k) && !(k === 'category' && v === category) && !(k === 'occasion' && v === occasion); }
  function saveDraft() {
    var s = readStore(), d = { t: Date.now(), from: from, product: productPicked ? product : '', ref: ref, sent: sent }, any = false;
    FIELDS.forEach(function (k) { d[k] = val(k); if (typed(k, d[k], asked.category, from)) any = true; });
    if (any) { s.drafts[journey] = d; s.last = journey; } else delete s.drafts[journey];
    writeStore(s);
  }
  // the visitor chose another collection on the form itself: the same order carries on under its new name,
  // and a draft already waiting there is put back if they move on again
  function moveDraft(to) {
    var s = readStore();
    if (to === journey) return;
    if (displaced) s.drafts[journey] = displaced; else delete s.drafts[journey];
    displaced = s.drafts[to] || null;
    journey = to;
    writeStore(s);
  }
  function resetForm(to) {
    form.reset();
    form.querySelector('[data-ncq-chosen]').hidden = true;
    form.querySelector('#ncq-cat').value = to;
    journey = to; from = ''; displaced = null; ref = ''; wasSent = false; productPicked = false;
    overlay.querySelector('[data-ncq-kept]').hidden = true;
    sync(); setProduct(productFor(to));
  }
  // throw this order away and begin a new one
  function freshForm(to) {
    var s = readStore(); delete s.drafts[journey]; writeStore(s);
    resetForm(to || '');
  }
  // put a collection's own draft on the form, or a clean form if it has none
  function enter(to) {
    if (to !== journey) { resetForm(to); loadDraft(); }
    var d = readStore().drafts[to];
    overlay.querySelector('[data-ncq-keptsay]').textContent = wasSent ? 'This is your last request, ' + ref + '. Change it and send again, or start a new one.' : 'We kept what you filled in last time.';
    overlay.querySelector('[data-ncq-kept]').hidden = !(d && FIELDS.some(function (k) { return typed(k, val(k), to, d.from || CONFIG.occasionFor[to]); }));
  }
  // trusted field by field: only text, only known choices, never a past date
  function loadDraft() {
    var d = readStore().drafts[journey];
    if (!d) return;
    FIELDS.forEach(function (k) {
      var v = d[k];
      if (typeof v !== 'string' || !v) return;
      if (k === 'date' && !(/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= today())) return;
      var radios = form.querySelectorAll('input[type=radio][name="' + k + '"]');
      if (radios.length) Array.prototype.forEach.call(radios, function (r) { if (r.value === v) r.checked = true; });
      else {
        var el = form.querySelector('[name="' + k + '"]');
        el.value = el.maxLength > 0 ? v.slice(0, el.maxLength) : v;
      }
    });
    if (typeof d.from === 'string') from = d.from;
    if (CONFIG.products.some(function (p) { return p.id === d.product; })) { product = d.product; productPicked = true; }
    // already handed to their email or messages app once: say so, and keep its reference if they send it again
    if (/^NCS-\d{4}-[A-Z2-9]{4}$/.test(d.ref)) { ref = d.ref; wasSent = d.sent === true; }
  }
  // everything on the form that follows from another answer
  function sync() {
    dateLabel(); soonNote(); whereField();
    var apparel = val('category') === 'Personalized Apparel';
    form.querySelector('[data-ncq-app]').hidden = !(apparel && window.NileApparel);
    form.querySelector('[data-ncq-sizes]').hidden = !apparel;
  }
  function soonNote() {
    var v = val('date'), n = v ? Math.round((new Date(v + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5) : -1;
    var el = form.querySelector('[data-ncq-soon]'), show = n >= 0 && n < 14;
    var t = show ? 'That’s ' + (n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'in ' + n + ' days') + '. Send it anyway and Randa will let you know if it can be done in time.' : '';
    if (el.textContent !== t) el.textContent = t;
    el.hidden = !show;
  }
  function whereField() {
    var v = val('delivery'), box = form.querySelector('[data-ncq-where]');
    box.hidden = !v || /pickup/i.test(v);
    form.querySelector('[data-ncq-wherelabel]').textContent = /Shipping/.test(v) ? 'ZIP code, or city and country' : 'Neighborhood or ZIP code';
  }
  function build() {
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    var min = today();

    overlay = document.createElement('div');
    overlay.className = 'ncq-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="ncq-dialog" role="dialog" aria-modal="true" aria-labelledby="ncq-title"><div class="ncq-scroll">' +
      ' <div class="ncq-head"><div><p class="ncq-eyebrow">Custom order</p><h2 class="ncq-title" id="ncq-title">Start a custom order</h2></div>' +
      '  <button type="button" class="ncq-x" data-ncq-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      ' <p class="ncq-sub">Tell us a little about your piece and we’ll reply with a design preview and price.</p>' +
      ' <p class="ncq-note" data-ncq-kept style="margin:-6px 0 16px" hidden><span data-ncq-keptsay>We kept what you filled in last time.</span> <button type="button" class="ncq-link" data-ncq-fresh>Start fresh</button></p>' +
      ' <form novalidate>' +
      '  <div class="ncq-grid">' +
      '   <fieldset class="ncq-chips ncq-full"><legend>What’s the occasion?</legend>' +
            (window.NileOccasions ? NileOccasions.offer(CONFIG.occasions) : CONFIG.occasions).map(function (o) { return '<label class="ncq-chip"><input type="radio" name="occasion" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</fieldset>' +
      '   <div class="ncq-f ncq-full"><label for="ncq-cat">What are you looking for?</label><select id="ncq-cat" name="category" required><option value="">Choose one</option>' +
            CONFIG.categories.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>' +
            '<p class="ncq-note" data-ncq-app hidden>Several sizes, or pajamas? Our apparel form goes size by size. <button type="button" class="ncq-link" data-ncq-toapp>Use it instead</button></p></div>' +
      '   <div class="ncq-f ncq-full" data-ncq-sizes hidden><label for="ncq-sizes">Sizes needed <small>(optional)</small></label><input id="ncq-sizes" name="sizes" type="text" autocomplete="off" maxlength="160" placeholder="e.g. 2 Adult M, 1 Adult XL, 1 Youth S"></div>' +
      '   <div class="ncq-f"><label for="ncq-date"><span data-ncq-datelabel>Event date</span> <small>(or need-by)</small></label><input id="ncq-date" name="date" type="date" min="' + min + '"></div>' +
      '   <div class="ncq-f"><label for="ncq-qty">Quantity or guests <small>(optional)</small></label><input id="ncq-qty" name="qty" type="number" inputmode="numeric" min="1" max="5000" placeholder="e.g. 1, 25, 120"></div>' +
      '   <p class="ncq-note ncq-full" data-ncq-soon role="status" style="margin:0" hidden></p>' +
      '   ' + personalizeHTML() +
      '   <div class="ncq-f ncq-full"><label for="ncq-notes">Anything else? <small>(optional)</small></label><textarea id="ncq-notes" name="notes" maxlength="2000" placeholder="Theme, wording for more pieces, or a design you loved. Anything that helps us picture it."></textarea></div>' +
      '   <div class="ncq-f"><label for="ncq-budget">Budget <small>(optional)</small></label>' + pick('ncq-budget', 'budget', CONFIG.budgets) + '</div>' +
      '   <div class="ncq-f"><label for="ncq-delivery">Getting it to you <small>(optional)</small></label>' + pick('ncq-delivery', 'delivery', CONFIG.delivery) + '</div>' +
      '   <div class="ncq-f ncq-full" data-ncq-where hidden><label for="ncq-where"><span data-ncq-wherelabel>ZIP code</span> <small>(so we can price it)</small></label><input id="ncq-where" name="where" type="text" autocomplete="postal-code" maxlength="120"></div>' +
      '   <div class="ncq-f"><label for="ncq-name">Your name</label><input id="ncq-name" name="name" type="text" autocomplete="name" maxlength="80" required></div>' +
      '   <div class="ncq-f"><label for="ncq-contact">Phone or email</label><input id="ncq-contact" name="contact" type="text" autocomplete="email" maxlength="120" required></div>' +
      '   <div class="ncq-f ncq-full"><label for="ncq-found">How did you find us? <small>(optional)</small></label>' + pick('ncq-found', 'found', CONFIG.found) + '</div>' +
      '   <div class="ncq-hp" aria-hidden="true"><label for="ncq-web">Leave empty</label><input id="ncq-web" name="website" type="text" tabindex="-1" autocomplete="off"></div>' +
      '  </div>' +
      '  <label class="ncq-ok" hidden><input type="checkbox" name="proofed" id="ncq-ok" value="yes"><span>Spelling &amp; preview confirmed<small>I checked every letter above. Randa still sends a design proof before anything is made.</small></span></label>' +
      '  <p class="ncq-err" role="alert"></p>' +
      '  <div class="ncq-actions"><button type="submit" class="ncq-btn" data-via="email">Send by email</button><button type="submit" class="ncq-btn alt" data-via="sms">Send by text</button></div>' +
      '  <p class="ncq-fine">Opens your email or messages app with everything filled in, ready to send.<br>Nothing is made until you approve your design. If it arrives damaged or incorrect, send photos and we’ll make it right.<br>We accept Venmo and Zelle<sup>\u00ae</sup>.</p>' +
      ' </form>' +
      '</div></div>';
    document.body.appendChild(overlay);

    dialog = overlay.querySelector('.ncq-dialog');
    scroller = overlay.querySelector('.ncq-scroll');
    form = overlay.querySelector('form');

    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-ncq-close]')) close();
    });
    overlay.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') trapTab(e);
    });
    form.addEventListener('submit', onSubmit);
    form.addEventListener('change', function (e) {
      if (/^(occasion|category|date|delivery)$/.test(e.target.name)) sync();
      if (e.target.name === 'category') moveDraft(e.target.value);
      if (e.target.name === 'category' && !productPicked) setProduct(productFor(e.target.value));
      if (/^(font|colour|accent)$/.test(e.target.name)) { preview(); say(); }
      saveDraft();
    });
    form.addEventListener('input', saveDraft);
    form.addEventListener('input', function (e) {
      if (e.target.name !== 'line1' && e.target.name !== 'line2') return;
      var ok = form.querySelector('#ncq-ok');
      if (ok.checked) ok.checked = false; // wording changed: confirm the new spelling again
      preview(); say();
    });
    form.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ncq-prod]');
      if (b) { productPicked = true; setProduct(b.getAttribute('data-ncq-prod')); saveDraft(); }
    });
    // Studio accent is optional: tapping the chosen accent again clears it
    var accWas = null;
    function accDown(e) { var r = e.target.closest('.ncq-chip') && e.target.closest('.ncq-chip').querySelector('input[name=accent]'); accWas = r && r.checked ? r : null; }
    form.addEventListener('pointerdown', accDown);
    form.addEventListener('keydown', function (e) { if (e.key === ' ') accDown(e); });
    form.addEventListener('click', function (e) {
      var r = e.target.closest('input[name=accent]');
      if (r && r === accWas) { r.checked = false; accWas = null; preview(); say(); saveDraft(); }
    });
    overlay.querySelector('[data-ncq-fresh]').addEventListener('click', function () {
      // start this card's order over: its own collection and occasion stay picked
      freshForm(asked.category);
      if (asked.occasion) setOccasion(asked.occasion);
      from = asked.occasion;
      sync(); form.querySelector('#ncq-cat').focus();
    });
    overlay.querySelector('[data-ncq-change]').addEventListener('click', function () {
      form.querySelector('[data-ncq-chosen]').hidden = true;
      scroller.scrollTop = 0; form.querySelector('#ncq-cat').focus({ preventScroll: true });
    });
    overlay.querySelector('[data-ncq-toapp]').addEventListener('click', function () {
      var from = { occasion: val('occasion'), date: val('date'), place: 'order form' };
      lastFocus = null; close();
      window.NileApparel.start(from);
    });
    window.addEventListener('resize', function () { if (isOpen()) preview(); });
    if (window.visualViewport) visualViewport.addEventListener('resize', function () {
      dialog.classList.toggle('ncq-kb', visualViewport.height < window.innerHeight * 0.75);
      if (isOpen()) preview();
    });
  }

  // "Wedding date", "Birthday date"... follows the chosen occasion
  function dateLabel() {
    var o = form.querySelector('input[name=occasion]:checked');
    var v = o && o.value;
    form.querySelector('[data-ncq-datelabel]').textContent = (v && v !== 'Other' && v !== 'Just Because') ? (/Day$/.test(v) ? v : v.split(' / ')[0] + ' date') : 'Event date';
  }

  function setOccasion(v) {
    Array.prototype.forEach.call(form.querySelectorAll('input[name=occasion]'), function (r) { r.checked = (r.value === v); });
    dateLabel();
  }

  function trapTab(e) {
    var list = Array.prototype.filter.call(dialog.querySelectorAll('button,input,select,textarea,a[href]'), function (el) {
      return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
    });
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function offered(v) { return Array.prototype.some.call(form.querySelectorAll('input[name=occasion]'), function (r) { return r.value === v; }); }

  // category, occasion: what the card or link stands for. chosen: the visitor picked the occasion themselves (quick start bar)
  function open(category, date, occasion, chosen) {
    if (!overlay) build();
    if (done) { done.remove(); done = null; form.hidden = overlay.querySelector('.ncq-sub').hidden = false; }
    if (CONFIG.categories.indexOf(category) < 0) category = '';
    if (occasion && !offered(occasion)) occasion = CONFIG.occasionFor[category] || ''; // its season has passed
    if (sent) { sent = false; freshForm(); } // the last request was handed to their email or messages app: start clean
    // a plain "Start an order" button names nothing: carry on with what is there, or with the latest draft
    enter(category || (journey == null ? readStore().last : journey));
    // back after sending one request, and now tapping something in particular: that's a new order, not a change to the old one
    if (wasSent && category) freshForm(category);
    asked = { category: category || '', occasion: occasion || '' };
    form.querySelector('#ncq-date').min = today(); // the page may have been left open overnight
    form.querySelector('.ncq-err').textContent = '';
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (f) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); });
    var sel = form.querySelector('#ncq-cat');
    // keep a mockup the buyer picked by hand when a draft is reopened
    setProduct(productPicked ? product : productFor(sel.value));
    if (date) form.querySelector('#ncq-date').value = date;
    // the same card again keeps the occasion the visitor picked; a card for another occasion sets its own
    if (occasion) {
      if (chosen || !val('occasion') || occasion !== (from || CONFIG.occasionFor[category])) setOccasion(occasion);
      from = occasion;
    }
    sync();
    track('order_form_open', { category: sel.value || 'none' });
    if (overlay.hidden) {
      lastFocus = document.activeElement;
      // a link inside the gift box: that box closes now, so come back to the button that opened it
      var box = lastFocus && lastFocus.closest && lastFocus.closest('dialog[id]');
      if (box) lastFocus = document.querySelector('[aria-controls="' + box.id + '"]') || lastFocus;
    }
    var opening = overlay.hidden;
    clearTimeout(hideTimer);
    overlay.hidden = false;
    if (opening) scroller.scrollTop = 0; // works only once it is shown
    document.documentElement.classList.add('ncq-open');
    requestAnimationFrame(function () { overlay.classList.add('is-in'); preview(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(preview);
    // the quick start bar already asked the first questions: say what we have and go on from there
    var ready = !!(date && sel.value), chosen = form.querySelector('[data-ncq-chosen]');
    chosen.hidden = !ready;
    if (ready) form.querySelector('[data-ncq-chosensay]').textContent = [val('occasion'), sel.value, new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })].filter(Boolean).join(' \u00b7 ');
    setTimeout(function () {
      if (!ready) {
        // the window is still sliding in: focus without letting the browser scroll it, then bring the field into view ourselves
        var cat = form.querySelector('#ncq-cat'); cat.focus({ preventScroll: true });
        scroller.scrollTop += Math.max(0, cat.getBoundingClientRect().bottom + 16 - scroller.getBoundingClientRect().bottom);
        return;
      }
      form.querySelector('#ncq-pz-h').focus({ preventScroll: true });
      scroller.scrollTop += form.querySelector('.ncq-pz').getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    }, 60);
  }

  function isOpen() { return overlay && !overlay.hidden && overlay.classList.contains('is-in'); }

  function close() {
    fromHash = false;
    overlay.classList.remove('is-in');
    document.documentElement.classList.remove('ncq-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { overlay.hidden = true; }, 280);
    if (location.hash === '#quote') history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function onSubmit(e) {
    e.preventDefault();
    var via = (e.submitter && e.submitter.getAttribute('data-via')) || 'email';
    var d = new FormData(form);
    var err = form.querySelector('.ncq-err');
    if ((d.get('website') || '').length) return; // bots fill hidden fields
    var name = (d.get('name') || '').trim(), contact = (d.get('contact') || '').trim();
    // one clear message at a time, on the first field that needs attention
    var qty = (d.get('qty') || '').trim(), date = d.get('date') || '', min = form.querySelector('#ncq-date').min;
    var l1 = (d.get('line1') || '').trim(), l2 = (d.get('line2') || '').trim(), accent = d.get('accent') || '';
    var isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact), digits = contact.replace(/\D/g, '').length;
    var problem =
      date && date < min ? ['#ncq-date', 'That date has passed. Choose today or a later date, or leave it blank.'] :
      qty && !(/^\d+$/.test(qty) && +qty >= 1 && +qty <= 5000) ? ['#ncq-qty', 'Quantity should be a whole number from 1 to 5,000, or leave it blank.'] :
      !d.get('category') ? ['#ncq-cat', 'Please choose what you’re looking for, or pick \u201cSomething else\u201d.'] :
      !name ? ['#ncq-name', 'Please add your name so we know who the order is for.'] :
      !contact ? ['#ncq-contact', 'Please add a phone number or email so we can reply.'] :
      !isEmail && (contact.indexOf('@') > -1 || digits < 7) ? ['#ncq-contact', 'That doesn’t look like a phone number or email. Check it so we can reply.'] :
      (l1 || l2) && !d.get('proofed') ? ['#ncq-ok', 'Check the spelling in the live preview, then tick \u201cSpelling & preview confirmed\u201d.'] : null;
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (f) { f.removeAttribute('aria-invalid'); f.removeAttribute('aria-describedby'); });
    if (problem) {
      var f = form.querySelector(problem[0]);
      err.id = 'ncq-err'; err.textContent = problem[1];
      f.setAttribute('aria-invalid', 'true'); f.setAttribute('aria-describedby', 'ncq-err'); f.focus();
      return;
    }
    err.textContent = '';

    var dateTxt = d.get('date') ? new Date(d.get('date') + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' }) : 'Not set';
    if (!ref) ref = orderRef(); // kept while they edit and resend, so Randa sees one request, not two
    var where = (d.get('where') || '').trim(), delivery = d.get('delivery') || '';
    var body = [
      'Hi Randa! I’d like to start a custom order.',
      'Order reference: ' + ref,
      '',
      'Occasion: ' + (d.get('occasion') || 'Not set'),
      'Looking for: ' + d.get('category'),
      'Date: ' + dateTxt,
      'Quantity / guests: ' + (qty || 'N/A')
    ].concat(d.get('category') === 'Personalized Apparel' ? ['Sizes: ' + ((d.get('sizes') || '').trim() || 'Not set')] : []).concat(l1 || l2 || accent ? [
      '',
      '--- Personalization ---',
      'Line 1 (name / initials): ' + (l1 || '-'),
      'Line 2 (date / subtitle): ' + (l2 ? l2 + (CONFIG.line2Price ? ' (' + CONFIG.line2Price + ' add-on)' : '') : '-'),
      'Font: ' + d.get('font'),
      'Thread / vinyl color: ' + d.get('colour'),
      'Studio accent: ' + (accent || 'None'),
      'Previewed on: ' + product,
      'Spelling & preview confirmed: ' + (l1 || l2 ? 'Yes' : 'N/A')
    ].concat(accent.indexOf('photo') > -1 ? ['Logo / photo: attached to this message, or I’ll reply with it.'] : []) : []).concat([
      '',
      'Anything else: ' + ((d.get('notes') || '').trim() || '-'),
      'Budget: ' + (d.get('budget') || 'Not set'),
      'Pickup / delivery: ' + (delivery ? delivery + (where && !/pickup/i.test(delivery) ? ' (' + where + ')' : '') : 'Not set'),
      '',
      'Name: ' + name,
      'Contact: ' + contact
    ], d.get('found') ? ['Found us through: ' + d.get('found')] : []).join('\n');
    var subject = 'Custom order ' + ref + ': ' + (d.get('occasion') ? d.get('occasion') + ' \u2013 ' : '') + d.get('category') + ' (' + name + ')';
    function link(v) {
      return v === 'sms'
        ? 'sms:' + CONFIG.sms + (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(body)
        : 'mailto:' + CONFIG.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    }
    window.location.href = link(via);
    sent = true;
    saveDraft(); // in case the phone closes this tab while they are in the other app
    track('order_request', { form: 'custom', method: via, category: d.get('category'), occasion: d.get('occasion') || 'none', budget: d.get('budget') || 'none', delivery: delivery || 'none', found_us: d.get('found') || 'none' });

    // "Didn't open?": webmail on a computer, where mailto: often does nothing, and the other app everywhere
    var web = matchMedia('(hover:hover) and (pointer:fine)').matches ? '<a data-ncq-web="gmail" target="_blank" rel="noopener noreferrer" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=' + encodeURIComponent(CONFIG.email) + '&amp;su=' + encodeURIComponent(subject) + '&amp;body=' + encodeURIComponent(body) + '">Open it in Gmail<span class="sr-only"> (opens in a new tab)</span></a> or <a data-ncq-web="outlook" target="_blank" rel="noopener noreferrer" href="https://outlook.live.com/mail/0/deeplink/compose?to=' + encodeURIComponent(CONFIG.email) + '&amp;subject=' + encodeURIComponent(subject) + '&amp;body=' + encodeURIComponent(body) + '">Outlook.com<span class="sr-only"> (opens in a new tab)</span></a>, or ' : '';
    var other = via === 'sms' ? 'email' : 'sms';

    form.hidden = true;
    overlay.querySelector('.ncq-sub').hidden = true;   // "tell us about your piece" no longer applies
    done = document.createElement('div');
    done.className = 'ncq-done';
    done.innerHTML = '<h3 class="ncq-title">Almost there</h3>' +
      '<p class="ncq-sub">Your ' + (via === 'sms' ? 'messages' : 'email') + ' app should open with your request. Tap send and we’ll be in touch.</p>' +
      (accent.indexOf('photo') > -1 ? '<p class="ncq-hint">Don’t forget your logo or photo: attach it before you tap send, or reply with it in the same ' + (via === 'sms' ? 'text thread' : 'email thread') + '.</p>' : '') +
      '<p class="ncq-sub ncq-ref">Your reference: <b>' + ref + '</b></p>' +
      '<p class="ncq-sub">Didn’t open? ' + web + '<button type="button" class="ncq-link" data-ncq-other>' + (other === 'sms' ? (web ? 'send' : 'Send') + ' it by text instead' : (web ? 'send' : 'Send') + ' it by email instead') + '</button>. You can also call or text <a href="tel:' + CONFIG.sms + '">' + CONFIG.phoneLabel + '</a> or email <a href="mailto:' + CONFIG.email + '">' + CONFIG.email + '</a>.</p>' +
      '<p class="ncq-sub ncq-next">Planning with family or friends? <button type="button" class="ncq-share" data-ncq-share>Send them our site</button><br>See our latest pieces on <a href="https://www.instagram.com/nilecraftedstudio/" target="_blank" rel="noopener noreferrer">Instagram<span class="sr-only"> (opens in a new tab)</span></a>.</p>' +
      '<div class="ncq-actions"><button type="button" class="ncq-btn" data-ncq-copy>Copy my request</button><button type="button" class="ncq-btn alt" data-ncq-edit>Change something</button></div>' +
      '<p class="ncq-sub" style="margin:14px 0 0"><button type="button" class="ncq-link" data-ncq-close>Close</button></p>';
    scroller.appendChild(done);
    // the submit button just disappeared with the form: move focus into the confirmation so Esc and Tab keep working
    var h = done.querySelector('h3'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
    var sh = done.querySelector('[data-ncq-share]');
    sh.addEventListener('click', function () { shareSite(sh); });
    var cp = done.querySelector('[data-ncq-copy]');
    cp.addEventListener('click', function () {
      var fail = function () { cp.textContent = 'Copy not available'; };
      try { navigator.clipboard.writeText(body).then(function () { cp.textContent = 'Copied'; }, fail); } catch (x) { fail(); }
    });
    done.querySelector('[data-ncq-other]').addEventListener('click', function () {
      window.location.href = link(other);
      track('order_resend', { method: other });
    });
    done.addEventListener('click', function (e) {
      var w = e.target.closest('[data-ncq-web]');
      if (w) track('order_resend', { method: w.getAttribute('data-ncq-web') });
    });
    // back to the filled-in form, same reference
    done.querySelector('[data-ncq-edit]').addEventListener('click', function () {
      done.remove(); done = null; sent = false; form.hidden = overlay.querySelector('.ncq-sub').hidden = false; saveDraft(); preview();
      form.querySelector('#ncq-cat').focus();
    });
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-quote]');
    if (!a) return;
    e.preventDefault();
    var c = a.getAttribute('data-category');
    open(c, null, a.getAttribute('data-occasion') || CONFIG.occasionFor[c] || '');
  });

  // Quick start bar under the hero: carries the chosen category and date into the form
  document.addEventListener('submit', function (e) {
    var q = e.target.closest && e.target.closest('[data-quickstart]');
    if (!q) return;
    e.preventDefault();
    var c = q.querySelector('[name=qs-cat]'), d = q.querySelector('[name=qs-date]'), o = q.querySelector('[name=qs-occasion]');
    var ap = document.getElementById('apparel');
    if (ap && c && c.value === 'Personalized Apparel') {
      ap.scrollIntoView({ behavior: 'smooth' });
      if (window.NileApparel) window.NileApparel.start({ occasion: o && o.value, date: d && d.value, place: 'quick start' });
      return;
    }
    open(c && c.value, d && d.value, o && o.value, true);
  });

  // #quote opens the form; going Back past #quote closes it again instead of leaving it open over the page
  function checkHash() {
    if (location.hash === '#quote') { if (!isOpen()) { open(); fromHash = true; } }
    else if (fromHash && isOpen()) close();
  }
  window.addEventListener('hashchange', checkHash);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', checkHash); else checkHash();

  window.NileQuote = { open: open };
})();
