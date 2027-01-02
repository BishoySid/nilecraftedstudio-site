/*!
 * Nile Crafted Studio — custom order request form.
 * Any link or button with data-quote opens it (data-category / data-occasion pre-select those fields).
 * Sending opens the visitor's own email or messages app with everything filled in;
 * nothing is sent anywhere by this site. An unfinished request is kept in this browser only (14 days),
 * so a visitor who leaves mid-way can pick up where they left off.
 * Deep link: nilecraftedstudio.com/#quote opens the form.
 * Each category has its own menu (pieces, colors, questions): edit those in nile-menus.js. The 3D preview is nile-mock3d.js.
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
    // weight, scale and caps: how the 3D preview letters it
    fonts: [
      { id: 'Script', css: '"Pinyon Script",cursive', note: 'flowing', weight: 400, scale: 1.25, thin: .022 },
      { id: 'Brush script', css: '"Pacifico","Pinyon Script",cursive', note: 'bold and rounded', weight: 400, scale: .86 },
      { id: 'Serif', css: '"Cormorant Garamond",Georgia,serif', note: 'classic', weight: 600, scale: 1.1, thin: .008 },
      { id: 'Bold sans', css: '"Jost",system-ui,sans-serif', note: 'modern', weight: 500, scale: .8, caps: true }
    ],
    colours: [
      { id: 'Gold', hex: '#b08d3e' },
      { id: 'Rose gold', hex: '#c98e80' },
      { id: 'Espresso', hex: '#3b2a1e' },
      { id: 'Black', hex: '#1d1a18' },
      { id: 'White', hex: '#ffffff' },
      { id: 'Soft pink', hex: '#f2b8c2' },
      { id: 'Bright blue', hex: '#3f9be8' }
    ],
    // the line around the letters, as on the studio's zip pouches
    finishes: ['Plain', 'Outlined'],
    accents: [
      { id: 'Floral monogram', icon: 'floral' },
      { id: 'Minimalist crest', icon: 'crest' },
      { id: 'Heart & star detail', icon: 'heart' },
      { id: 'I’ll send my logo or photo', icon: 'photo' }
    ],
    // Flat drawings for browsers that can't show 3D; the text box is the area we can actually print / stitch / engrave (percent of the stage).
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
    '.ncq-chips .f-Brush{font-family:"Pacifico","Pinyon Script",cursive;font-weight:400;font-size:16px;line-height:1.3}',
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
    // one menu per category: piece buttons, colors, and the 3D stage beside them on a wide screen
    '.ncq-dialog{--tone:#f6ebe3;--tone-line:#d9b48f}',
    '.ncq-dialog[data-tone=bridal]{--tone:#f6e7df;--tone-line:#d3a08f}.ncq-dialog[data-tone=party]{--tone:#f7e4ee;--tone-line:#cf98b8}.ncq-dialog[data-tone=apparel]{--tone:#e3edf7;--tone-line:#8fb6d6}.ncq-dialog[data-tone=gifts]{--tone:#fae9dc;--tone-line:#dba47e}.ncq-dialog[data-tone=business]{--tone:#eaf2df;--tone-line:#a0c080}',
    '.ncq-title:focus{outline:none!important}',
    '.ncq-switch{margin:0 0 16px;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:0 12px}.ncq-switch>label{margin:0}.ncq-switch>.ncq-note{grid-column:1/-1}.ncq-switch>select{height:48px}',
    '@media(min-width:640px){.ncq-switch>select{max-width:360px}}',
    '.ncq-pieces{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px;border:0;margin:0;padding:0;min-width:0}',
    '.ncq-pieces legend{font-size:14px;font-weight:500;margin:0 0 8px;padding:0}',
    '.ncq-piece{position:relative;display:block}',
    '.ncq-piece input{position:absolute;opacity:0;width:1px;height:1px;min-height:0;margin:0}',
    '.ncq-piece span{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:100%;min-height:76px;padding:8px 4px;box-sizing:border-box;border:1px solid var(--line);border-radius:14px;background:#fff;font-size:13px;line-height:1.2;text-align:center;cursor:pointer;transition:background .15s,border-color .15s}',
    '.ncq-piece svg{width:28px;height:28px;flex:none}',
    '.ncq-piece span:hover{border-color:var(--gold)}',
    '.ncq-piece input:checked+span{background:var(--tone);border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}',
    '.ncq-piece input:focus-visible+span{outline:2px solid var(--gold);outline-offset:2px}',
    '.ncq-opts{display:grid;gap:16px;min-width:0;align-content:start}',
    '.ncq-opts>[hidden],.ncq-details>[hidden]{display:none}',
    '.ncq-stage{max-width:none;height:min(236px,34vh);aspect-ratio:auto;background:radial-gradient(110% 90% at 50% 12%,#fff 0%,var(--tone) 78%);border:1px solid var(--tone-line);box-sizing:border-box}',
    '.ncq-flat{position:absolute;left:50%;top:0;height:100%;aspect-ratio:240/150;max-width:100%;transform:translateX(-50%)}',
    '.ncq-stage.is-3d .ncq-flat,.ncq-stage.is-wait .ncq-flat{display:none}',
    '.ncq-stage.is-wait::after{content:"Setting up your preview\u2026";position:absolute;inset:0;display:grid;place-items:center;font-size:14px;color:var(--muted)}',
    '.nm3{position:absolute;inset:0;cursor:grab;touch-action:pan-y;border-radius:13px}.nm3:active{cursor:grabbing}.nm3 canvas{display:block;width:100%;height:100%}',
    '.ncq-dialog .nm3:focus-visible{outline-offset:-3px}',
    '.ncq-pv-btns{display:flex;gap:6px}',
    '.ncq-pv-btns button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;min-height:36px;padding:4px 13px;border:1px solid var(--line);border-radius:999px;background:#fff;font-size:13px;color:var(--ink)}',
    '.ncq-pv-btns button:hover{border-color:var(--gold)}.ncq-pv-btns button:focus-visible{outline:2px solid var(--gold);outline-offset:1px}',
    '.ncq-pv-btns[hidden],.ncq-pv-tip[hidden]{display:none}',
    '.ncq-pv-tip{margin:6px 0 0;font-size:13px;color:var(--muted);text-align:center}',
    '.ncq-logo{display:grid;gap:8px;padding:14px;border:1px dashed var(--tone-line);border-radius:14px;background:#fff}',
    '.ncq-logo b{font-weight:500;font-size:14px}.ncq-logo p{margin:0;font-size:14px;line-height:1.45;color:var(--muted)}',
    '.ncq-logo .ncq-file{position:relative;display:inline-flex;align-items:center;justify-self:start;min-height:42px;padding:8px 16px;border:1px solid var(--ink);border-radius:999px;font-size:14px;cursor:pointer;margin:0}',
    '.ncq-logo .ncq-file input{position:absolute;inset:0;opacity:0;width:100%;height:100%;min-height:0;cursor:pointer;padding:0}',
    '.ncq-logo .ncq-file:focus-within{outline:2px solid var(--gold);outline-offset:2px}',
    '.ncq-logo-on{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:14px}.ncq-logo-on[hidden]{display:none}',
    '.ncq-logo-on label{display:inline-flex;gap:8px;align-items:center;min-height:32px;cursor:pointer}.ncq-logo-on input{width:20px;height:20px;min-height:0;accent-color:#3b2a1e}',
    '.ncq-logo .ncq-logoerr{color:#a12d2d}.ncq-logoerr:empty{display:none}',
    '.ncq-logofirst .ncq-logo{order:-1}',
    '.ncq-chip[hidden]{display:none}.ncq-chips.sm legend span{min-height:0;padding:0;font-size:inherit}',
    '.ncq-details{display:grid;gap:16px;border-top:1px solid var(--line);margin-top:20px;padding-top:18px}',
    '@media(max-width:639px){.ncq-stage{max-width:none}.ncq-kb .ncq-stage{max-width:none;height:128px}.ncq-kb .ncq-pv-tip{display:none}}',
    '@media(max-height:560px){.ncq-stage{max-width:none}}',
    '@media(min-width:900px){.ncq-dialog{max-width:1020px}.ncq-pz{grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:20px 28px}.ncq-pz>.ncq-full{grid-column:1/-1}.ncq-pieces{grid-template-columns:repeat(7,minmax(0,1fr))}',
    '.ncq-pv{align-self:start;margin:0;padding:0;top:0;box-shadow:none;background:none}.ncq-stage{height:min(440px,48vh)}.ncq-grid{gap:16px 28px}}',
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
  function mock2d(p) { return '<svg class="ncq-mock" viewBox="0 0 240 150" aria-hidden="true" focusable="false">' + MOCKS[p] + '</svg>'; }
  function chipGroup(name, legend, items, checked, cls, render) {
    return '<fieldset class="ncq-chips sm ' + (cls || '') + '"><legend>' + legend + '</legend>' + items.map(function (it) {
      return '<label class="ncq-chip"><input type="radio" name="' + name + '" value="' + esc(it.id) + '"' + (it.id === checked ? ' checked' : '') + '><span>' + render(it) + '</span></label>';
    }).join('') + '</fieldset>';
  }
  function personalizeHTML() {
    var c = CONFIG;
    return '<div class="ncq-pz" role="group" aria-labelledby="ncq-pz-h">' +
      '<p class="ncq-note ncq-full" data-ncq-chosen style="margin:0" hidden><span data-ncq-chosensay></span> <button type="button" class="ncq-link" data-ncq-change>Change</button></p>' +
      '<fieldset class="ncq-pieces ncq-full" data-ncq-pieces></fieldset>' +
      '<div class="ncq-pv"><div class="ncq-pv-top"><span class="ncq-pv-lbl" id="ncq-pv-lbl">Live preview</span>' +
      '<div class="ncq-pv-btns" data-ncq-3d hidden><button type="button" data-ncq-flip>Turn around</button><button type="button" data-ncq-save>Save picture</button></div></div>' +
      '<div class="ncq-stage is-wait"><div class="ncq-flat" aria-hidden="true"><span data-ncq-mock></span>' +
      '<div class="ncq-zone"><span class="ncq-acc"></span><span class="ncq-t1">Your name</span><span class="ncq-t2"></span></div></div></div>' +
      '<p class="ncq-pv-tip" data-ncq-3d hidden>Drag to turn. <span data-ncq-dots>The dotted line is roughly where the design can go. </span>A guide only: you approve Randa\u2019s real design.</p>' +
      '<span class="sr-only" id="ncq-pv-say" aria-live="polite"></span></div>' +
      '<div class="ncq-opts">' +
      '<h3 class="ncq-pz-h" id="ncq-pz-h" tabindex="-1">Personalize it <small>(optional)</small></h3>' +
      '<div data-ncq-look style="display:contents"></div>' +
      '<div class="ncq-f"><div class="ncq-lrow"><label for="ncq-l1" data-ncq-l1>Line 1: name or initials</label><span class="ncq-count" id="ncq-l1-c">0 / ' + c.line1Max + '</span></div>' +
      '<input id="ncq-l1" name="line1" type="text" maxlength="' + c.line1Max + '" autocomplete="off" autocapitalize="words" spellcheck="true" aria-describedby="ncq-l1-c"></div>' +
      '<div class="ncq-f"><div class="ncq-lrow"><label for="ncq-l2"><span data-ncq-l2>Line 2</span> <small>(optional)</small>' + (c.line2Price ? '<span class="ncq-price">' + esc(c.line2Price) + '</span>' : '') + '</label><span class="ncq-count" id="ncq-l2-c">0 / ' + c.line2Max + '</span></div>' +
      '<input id="ncq-l2" name="line2" type="text" maxlength="' + c.line2Max + '" autocomplete="off" spellcheck="true" aria-describedby="ncq-l2-c"></div>' +
      chipGroup('font', 'Font style', c.fonts, 'Serif', '', function (f) { return '<b class="f-' + f.id.split(' ')[0] + '">' + esc(f.id) + '</b>'; }) +
      chipGroup('colour', '<span data-ncq-inkask>Lettering color</span>', c.colours, 'Gold', '', function (k) { return '<i style="background:' + k.hex + '"></i>' + esc(k.id); }) +
      plain('finish', 'Lettering look', c.finishes, 'Plain') +
      '<p class="ncq-hint" data-ncq-faint role="status" hidden></p>' +
      chipGroup('accent', 'Studio accent <small>(optional, tap again to clear)</small>', c.accents, '', '', function (a) { return icon(a.icon) + esc(a.id); }) +
      '<div class="ncq-logo" data-ncq-logo hidden><b id="ncq-logo-h">See your logo or photo on it</b><p>It stays on your device. Attach it to your email or text before you press send, or reply with it later.</p>' +
      '<label class="ncq-file"><span data-ncq-filesay>Choose a picture</span><input type="file" accept="image/*" data-ncq-file aria-describedby="ncq-logo-h"></label>' +
      '<div class="ncq-logo-on" data-ncq-logoon hidden><label><input type="checkbox" data-ncq-clearbg> Hide the white background</label><button type="button" class="ncq-link" data-ncq-nologo>Remove picture</button></div>' +
      '<p class="ncq-logoerr" data-ncq-logoerr role="alert"></p></div>' +
      '</div></div>';
  }
  function swatches(name, legend, list, checked) { return chipGroup(name, legend, list.map(function (k) { return { id: k[0], hex: k[1] }; }), checked, '', function (k) { return '<i style="background:' + k.hex + '"></i>' + esc(k.id); }); }
  function plain(name, legend, list, checked) { return chipGroup(name, legend, list.map(function (v) { return { id: v }; }), checked, '', function (v) { return esc(v.id); }); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return list[0]; }
  function val(name) { var el = form.querySelector('[name="' + name + '"]' + (form.querySelector('input[type=radio][name="' + name + '"]') ? ':checked' : '')); return el ? el.value.trim() : ''; }

  // ---------- one menu per category ----------
  var ANY = 'Something else', menu = null, pieceId = '', piecePicked = false, inkPicked = false, colorPicked = false, placePicked = false, stylePicked = false, logo = null, logoRaw = null, mock = null, mockState = '';
  function menuFor(category) { return NileMenus.menus[category] ? category : ANY; }
  function piece() { return NileMenus.piece(menu, pieceId); }
  function $(q) { return form.querySelector(q); }
  function setMenu(category, want) {
    var name = menuFor(category), m = NileMenus.menus[name];
    if (menu !== name) {
      menu = name;
      dialog.setAttribute('data-tone', m.tone);
      overlay.querySelector('.ncq-eyebrow').textContent = name === ANY ? 'Custom order' : m.label || name;
      overlay.querySelector('#ncq-title').textContent = m.title;
      overlay.querySelector('.ncq-sub').textContent = m.sub + ' We\u2019ll reply with a design preview and price.';
      form.classList.toggle('ncq-logofirst', !!m.logoFirst);
      $('[data-ncq-pieces]').innerHTML = '<legend>Which piece?</legend>' + m.pieces.map(function (id) {
        return '<label class="ncq-piece"><input type="radio" name="piece" value="' + id + '"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + NileMenus.icons[id] + '</svg>' + esc(NileMenus.piece(name, id).name) + '</span></label>';
      }).join('');
      $('[data-ncq-asks]').innerHTML = (m.asks || []).map(function (a, i) { return plain('ask' + (i + 1), esc(a[0]) + ' <small>(optional)</small>', a[1], ''); }).join('') +
        (m.text ? '<div class="ncq-f"><label for="ncq-detail">' + esc(m.text[0]) + ' <small>(optional)</small></label><input id="ncq-detail" name="detail" type="text" maxlength="120" autocomplete="off" placeholder="' + esc(m.text[1]) + '"></div>' : '');
      $('[data-ncq-asks]').hidden = !((m.asks || []).length || m.text);
      $('[data-ncq-occask]').textContent = m.occasionAsk || 'What\u2019s the occasion?';
      $('[data-ncq-qtyask]').textContent = m.qty[0]; $('#ncq-qty').placeholder = m.qty[1];
      $('#ncq-notes').placeholder = m.notes;
      pieceId = ''; piecePicked = false;
    }
    offerOccasions();
    setPiece(m.pieces.indexOf(want) > -1 ? want : pieceId || m.pieces[0]);
  }
  // only the occasions that suit this menu; a chosen one always stays in sight
  function offerOccasions() {
    var few = NileMenus.menus[menu].occasions;
    Array.prototype.forEach.call(form.querySelectorAll('input[name=occasion]'), function (r) { r.closest('.ncq-chip').hidden = !!few && few.indexOf(r.value) < 0 && !r.checked; });
  }
  function setPiece(id) {
    if (id !== pieceId) {
      var was = { itemcolor: val('itemcolor'), place: val('place'), style: val('style') };
      pieceId = id;
      var p = piece(), has = function (list, v) { return list.indexOf(v) > -1 ? v : list[0]; };
      $('input[name=piece][value=' + id + ']').checked = true;
      $('[data-ncq-look]').innerHTML =
        (p.colors.length ? swatches('itemcolor', p.colorAsk || 'Color of the ' + p.one, p.colors, has(p.colors.map(function (k) { return k[0]; }), colorPicked ? was.itemcolor : '')) : '') +
        (p.style ? plain('style', p.style[0], p.style[1], has(p.style[1], stylePicked ? was.style : '')) : '') +
        (p.place ? plain('place', 'Where should it go?', p.place, has(p.place, placePicked ? was.place : '')) : '');
      $('[data-ncq-l1]').textContent = p.l1[0]; $('#ncq-l1').placeholder = p.l1[1];
      $('[data-ncq-l2]').textContent = p.l2[0]; $('#ncq-l2').placeholder = p.l2[1];
      $('[data-ncq-inkask]').textContent = p.inkAsk || 'Lettering color';
      if (!inkPicked) $('input[name=colour][value="' + (p.ink || 'Gold') + '"]').checked = true;
      $('[data-ncq-dots]').hidden = id === 'topper' || id === 'elephant'; // cut out, or on the ears: no frame to show
      // flat drawing, for browsers that can't show 3D
      var f = p.flat || (/robe|tee/.test(id) ? 'Crewneck' : 'Sign'), z = byId(CONFIG.products, f).zone, zone = $('.ncq-zone');
      $('[data-ncq-mock]').innerHTML = mock2d(f);
      zone.style.left = z[0] + '%'; zone.style.top = z[1] + '%'; zone.style.width = z[2] + '%'; zone.style.height = z[3] + '%';
    }
    preview();
  }
  function hexOf(list, id) { for (var i = 0; i < list.length; i++) if (list[i][0] === id) return list[i][1]; return '#ffffff'; }
  // the 3D part is fetched the first time the form opens; until then, or where 3D can't run, the flat drawing does the job
  function start3d() {
    if (mockState) return;
    mockState = 'wait';
    var flat = function () { mockState = 'flat'; $('.ncq-stage').classList.remove('is-wait', 'is-3d'); each3d(true); if (mock) { mock.el.remove(); mock = null; } preview(); };
    var s = document.createElement('script'); s.src = 'nile-mock3d.js?v=20270102w';
    s.onerror = flat;
    s.onload = function () {
      if (!window.NileMock3D || !NileMock3D.can()) return flat();
      mock = NileMock3D.create(); mock.fail(flat);
      mock.el.setAttribute('aria-describedby', 'ncq-pv-say');
      $('.ncq-stage').appendChild(mock.el);
      draw3d().then(function () { if (!mock) return; mockState = '3d'; $('.ncq-stage').classList.remove('is-wait'); $('.ncq-stage').classList.add('is-3d'); each3d(false); }, flat);
    };
    document.head.appendChild(s);
  }
  function each3d(hide) { Array.prototype.forEach.call(form.querySelectorAll('[data-ncq-3d]'), function (e) { e.hidden = hide; }); }
  function draw3d() {
    var p = piece(), acc = val('accent'), col = byId(CONFIG.colours, val('colour'));
    mock.el.setAttribute('aria-label', '3D preview of your ' + p.one + '. Use the left and right arrow keys to turn it.');
    return mock.show(pieceId, {
      line1: val('line1'), line2: val('line2'), font: byId(CONFIG.fonts, val('font')), ink: col.hex, logo: logo, ghost: NileMenus.menus[menu].ghost,
      color: hexOf(p.colors, val('itemcolor')), place: val('place'), style: val('style'), finish: val('finish'), guide: true,
      icon: acc ? '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 24 24" fill="none" stroke="' + col.hex + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ICONS[byId(CONFIG.accents, acc).icon] + '</svg>' : ''
    });
  }
  // lettering that would vanish on the chosen color: say so before they order it
  function faint() {
    var p = piece(), el = $('[data-ncq-faint]'), ink = val('colour'), bg = val('itemcolor');
    var lum = function (h) { return [1, 3, 5].reduce(function (a, i, n) { var c = parseInt(h.substr(i, 2), 16) / 255; return a + [.2126, .7152, .0722][n] * (c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); }, 0); };
    var a = lum(byId(CONFIG.colours, ink).hex), b = lum(hexOf(p.colors, bg)), low = val('finish') !== 'Outlined' && pieceId !== 'topper' && pieceId !== 'glass' && (Math.max(a, b) + .05) / (Math.min(a, b) + .05) < 1.45;
    if (pieceId === 'cross' && /^Gold flakes/.test(val('style')) && val('finish') !== 'Outlined' && /gold/i.test(ink)) { low = true; bg = 'gold flakes'; }
    var t = low ? ink + ' lettering is hard to see on ' + (bg ? bg.toLowerCase() : 'white') + '. Try another color.' : '';
    if (el.textContent !== t) el.textContent = t;
    el.hidden = !low;
  }

  // ---------- their logo or photo, on the preview only ----------
  function logoError(t) { $('[data-ncq-logoerr]').textContent = t; }
  function takeLogo(file) {
    logoError('');
    if (!file) return;
    if (!/^image\//.test(file.type) || file.size > 25e6) return logoError('That file won\u2019t show here. Try a JPG or PNG, or just attach it to your message.');
    var rd = new FileReader();
    rd.onerror = function () { logoError('We couldn\u2019t open that file. You can still attach it to your message.'); };
    rd.onload = function () {
      var im = new Image();
      im.onerror = rd.onerror;
      im.onload = function () {
        var k = Math.min(1, 900 / Math.max(im.naturalWidth || 900, im.naturalHeight || 900)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round((im.naturalWidth || 900) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 900) * k));
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        logoRaw = c;
        var d = c.getContext('2d'), white = [[1, 1], [c.width - 2, 1], [1, c.height - 2], [c.width - 2, c.height - 2]].every(function (q) { var x = d.getImageData(Math.max(0, q[0]), Math.max(0, q[1]), 1, 1).data; return x[3] > 250 && x[0] > 238 && x[1] > 238 && x[2] > 238; });
        $('[data-ncq-clearbg]').checked = white;
        $('input[name=accent][value*=photo]').checked = true;
        dressLogo(); saveDraft();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function dressLogo() {
    if (logoRaw && $('[data-ncq-clearbg]').checked) {
      var c = document.createElement('canvas'), g; c.width = logoRaw.width; c.height = logoRaw.height; g = c.getContext('2d'); g.drawImage(logoRaw, 0, 0);
      var d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (var i = 0; i < p.length; i += 4) { var m = Math.min(p[i], p[i + 1], p[i + 2]); if (m > 225) p[i + 3] = Math.round(p[i + 3] * (255 - m) / 30); }
      g.putImageData(d, 0, 0); logo = c;
    } else logo = logoRaw;
    $('[data-ncq-logoon]').hidden = !logo; $('[data-ncq-filesay]').textContent = logo ? 'Choose another picture' : 'Choose a picture';
    preview();
  }
  function dropLogo() { logo = logoRaw = null; $('[data-ncq-file]').value = ''; logoError(''); dressLogo(); }
  function savePicture() {
    mock.picture(function (blob) {
      if (!blob) return;
      var name = 'my-' + piece().one.replace(/\s+/g, '-').toLowerCase() + '.png', file = null;
      try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
      if (file && /iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).catch(function () {}); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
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
    t1.textContent = l1 || NileMenus.menus[menu].ghost || 'Your name'; t1.classList.toggle('is-ph', !l1);
    t2.textContent = l2;
    a.innerHTML = acc ? icon(byId(CONFIG.accents, acc).icon, acc.indexOf('photo') > -1 ? ' stroke-dasharray="2 2"' : '') : '';
    var h = zone.clientHeight || 60, scale = font.id === 'Script' ? 1.25 : font.id === 'Bold sans' ? 0.8 : font.id === 'Brush script' ? 0.86 : 1;
    var share = (acc ? 0.62 : 0.78) / (l2 ? 1.55 : 1);
    t1.style.maxWidth = t2.style.maxWidth = zone.clientWidth + 'px';
    fit(t1, h * share * 0.74 * scale, Math.max(9, h * 0.15 * scale));
    if (l2) fit(t2, h * share * 0.44 * scale, Math.max(8, h * 0.11 * scale));
    [['line1', 'ncq-l1-c', CONFIG.line1Max], ['line2', 'ncq-l2-c', CONFIG.line2Max]].forEach(function (r) {
      var n = val(r[0]).length, c = form.querySelector('#' + r[1]);
      c.textContent = n + ' / ' + r[2]; c.classList.toggle('is-near', n >= r[2] - 3);
    });
    $('[data-ncq-logo]').hidden = !(NileMenus.menus[menu].logoFirst || (acc && acc.indexOf('photo') > -1));
    faint();
    if (mock) draw3d().catch(function () {});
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
      form.querySelector('#ncq-pv-say').textContent = 'Preview on ' + piece().one + ': ' + [l1, l2].filter(Boolean).join(', ') + ', ' + val('font') + ' font, ' + val('colour') + (val('accent') ? ', ' + val('accent') : '') + '.';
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
  // { v: 2, last: 'Gifts & Keepsakes', drafts: { 'Gifts & Keepsakes': { t, from, piece, ink, tint, ref, sent, ...fields } } }
  var FIELDS = ['occasion', 'category', 'itemcolor', 'style', 'place', 'ask1', 'ask2', 'detail', 'sizes', 'date', 'qty', 'line1', 'line2', 'font', 'colour', 'finish', 'accent', 'notes', 'budget', 'delivery', 'where', 'name', 'contact', 'found'];
  var TYPED = /^(occasion|category|ask1|ask2|detail|sizes|date|qty|line1|line2|accent|notes|budget|delivery|where|name|contact)$/;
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
    var s = readStore(), d = { t: Date.now(), from: from, piece: pieceId, ink: inkPicked, tint: colorPicked, spot: placePicked, look: stylePicked, ref: ref, sent: sent }, any = piecePicked || colorPicked || placePicked || stylePicked;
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
    journey = to; from = ''; displaced = null; ref = ''; wasSent = false; inkPicked = colorPicked = placePicked = stylePicked = false; menu = null; dropLogoQuiet();
    overlay.querySelector('[data-ncq-kept]').hidden = true;
    setMenu(to); sync();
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
    if (typeof d.piece === 'string') setMenu(journey, d.piece); // the piece first: it brings its own questions
    inkPicked = d.ink === true || (d.ink === undefined && !!d.colour);
    colorPicked = d.tint === true;
    placePicked = d.spot === true;
    stylePicked = d.look === true;
    FIELDS.forEach(function (k) {
      var v = d[k];
      if (typeof v !== 'string' || !v) return;
      if (k === 'date' && !(/^\d{4}-\d{2}-\d{2}$/.test(v) && v >= today())) return;
      var radios = form.querySelectorAll('input[type=radio][name="' + k + '"]');
      if (radios.length) Array.prototype.forEach.call(radios, function (r) { if (r.value === v) r.checked = true; });
      else {
        var el = form.querySelector('[name="' + k + '"]');
        if (!el) return; // a question this menu doesn't ask
        el.value = el.maxLength > 0 ? v.slice(0, el.maxLength) : v;
      }
    });
    if (typeof d.from === 'string') from = d.from;
    // already handed to their email or messages app once: say so, and keep its reference if they send it again
    if (/^NCS-\d{4}-[A-Z2-9]{4}$/.test(d.ref)) { ref = d.ref; wasSent = d.sent === true; }
  }
  // everything on the form that follows from another answer
  function sync() {
    dateLabel(); soonNote(); whereField(); if (menu) offerOccasions();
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
  function dropLogoQuiet() { logo = logoRaw = null; $('[data-ncq-logoon]').hidden = true; $('[data-ncq-filesay]').textContent = 'Choose a picture'; logoError(''); }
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
      ' <div class="ncq-head"><div><p class="ncq-eyebrow">Custom order</p><h2 class="ncq-title" id="ncq-title" tabindex="-1">Start a custom order</h2></div>' +
      '  <button type="button" class="ncq-x" data-ncq-close aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      ' <p class="ncq-sub">Tell us a little about your piece and we’ll reply with a design preview and price.</p>' +
      ' <p class="ncq-note" data-ncq-kept style="margin:-6px 0 16px" hidden><span data-ncq-keptsay>We kept what you filled in last time.</span> <button type="button" class="ncq-link" data-ncq-fresh>Start fresh</button></p>' +
      ' <form novalidate>' +
      '  <div class="ncq-f ncq-switch"><label for="ncq-cat">Looking for</label><select id="ncq-cat" name="category" required><option value="">Choose one</option>' +
            CONFIG.categories.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select>' +
            '<p class="ncq-note" data-ncq-app hidden>Several sizes, or pajamas? Our apparel form goes size by size. <button type="button" class="ncq-link" data-ncq-toapp>Use it instead</button></p></div>' +
      '  ' + personalizeHTML() +
      '  <div class="ncq-details"><h3 class="ncq-pz-h">A few details</h3><div data-ncq-asks style="display:grid;gap:16px"></div>' +
      '  <div class="ncq-grid">' +
      '   <fieldset class="ncq-chips ncq-full"><legend data-ncq-occask>What’s the occasion?</legend>' +
            (window.NileOccasions ? NileOccasions.offer(CONFIG.occasions) : CONFIG.occasions).map(function (o) { return '<label class="ncq-chip"><input type="radio" name="occasion" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') + '</fieldset>' +
      '   <div class="ncq-f ncq-full" data-ncq-sizes hidden><label for="ncq-sizes">Sizes needed <small>(optional)</small></label><input id="ncq-sizes" name="sizes" type="text" autocomplete="off" maxlength="160" placeholder="e.g. 2 Adult M, 1 Adult XL, 1 Youth S"></div>' +
      '   <div class="ncq-f"><label for="ncq-date"><span data-ncq-datelabel>Event date</span> <small>(or need-by)</small></label><input id="ncq-date" name="date" type="date" min="' + min + '"></div>' +
      '   <div class="ncq-f"><label for="ncq-qty"><span data-ncq-qtyask>How many?</span> <small>(optional)</small></label><input id="ncq-qty" name="qty" type="number" inputmode="numeric" min="1" max="5000" placeholder="e.g. 1, 25, 120"></div>' +
      '   <p class="ncq-note ncq-full" data-ncq-soon role="status" style="margin:0" hidden></p>' +
      '   <div class="ncq-f ncq-full"><label for="ncq-notes">Anything else? <small>(optional)</small></label><textarea id="ncq-notes" name="notes" maxlength="2000" placeholder="Theme, wording for more pieces, or a design you loved. Anything that helps us picture it."></textarea></div>' +
      '   <div class="ncq-f"><label for="ncq-budget">Budget <small>(optional)</small></label>' + pick('ncq-budget', 'budget', CONFIG.budgets) + '</div>' +
      '   <div class="ncq-f"><label for="ncq-delivery">Getting it to you <small>(optional)</small></label>' + pick('ncq-delivery', 'delivery', CONFIG.delivery) + '</div>' +
      '   <div class="ncq-f ncq-full" data-ncq-where hidden><label for="ncq-where"><span data-ncq-wherelabel>ZIP code</span> <small>(so we can price it)</small></label><input id="ncq-where" name="where" type="text" autocomplete="postal-code" maxlength="120"></div>' +
      '   <div class="ncq-f"><label for="ncq-name">Your name</label><input id="ncq-name" name="name" type="text" autocomplete="name" maxlength="80" required></div>' +
      '   <div class="ncq-f"><label for="ncq-contact">Phone or email</label><input id="ncq-contact" name="contact" type="text" autocomplete="email" maxlength="120" required></div>' +
      '   <div class="ncq-f ncq-full"><label for="ncq-found">How did you find us? <small>(optional)</small></label>' + pick('ncq-found', 'found', CONFIG.found) + '</div>' +
      '   <div class="ncq-hp" aria-hidden="true"><label for="ncq-web">Leave empty</label><input id="ncq-web" name="website" type="text" tabindex="-1" autocomplete="off"></div>' +
      '  </div></div>' +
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
      var n = e.target.name;
      if (n === 'category') { moveDraft(e.target.value); setMenu(e.target.value); }
      if (n === 'piece') { piecePicked = true; setPiece(e.target.value); say(); track('order_piece', { piece: e.target.value, category: menu }); }
      if (n === 'colour') inkPicked = true;
      if (n === 'itemcolor') colorPicked = true;
      if (n === 'style') stylePicked = true;
      if (n === 'place') placePicked = true; // a robe starts on the back; a shirt chosen after it still starts on the front
      if (n === 'accent' && logo && !/photo/.test(e.target.value)) dropLogo();
      if (/^(font|colour|finish|accent|itemcolor|style|place)$/.test(n)) { preview(); say(); }
      if (e.target.hasAttribute('data-ncq-file')) takeLogo(e.target.files[0]);
      if (e.target.hasAttribute('data-ncq-clearbg')) dressLogo();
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
      if (e.target.closest('[data-ncq-flip]') && mock) mock.flip();
      if (e.target.closest('[data-ncq-save]') && mock) savePicture();
      if (e.target.closest('[data-ncq-nologo]')) { dropLogo(); $('[data-ncq-file]').focus(); }
    });
    // Studio accent is optional: tapping the chosen accent again clears it
    var accWas = null;
    function accDown(e) { var r = e.target.closest('.ncq-chip') && e.target.closest('.ncq-chip').querySelector('input[name=accent]'); accWas = r && r.checked ? r : null; }
    form.addEventListener('pointerdown', accDown);
    form.addEventListener('keydown', function (e) { if (e.key === ' ') accDown(e); });
    form.addEventListener('click', function (e) {
      var r = e.target.closest('input[name=accent]');
      if (r && r === accWas) { r.checked = false; accWas = null; if (logo) dropLogo(); preview(); say(); saveDraft(); }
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
    // the title takes focus when the form opens; it sits before the first button, so going back from it wraps round too
    if (e.shiftKey && (document.activeElement === first || document.activeElement.id === 'ncq-title')) { e.preventDefault(); last.focus(); }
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
    setMenu(sel.value);
    start3d();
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
        if (category) { overlay.querySelector('#ncq-title').focus({ preventScroll: true }); return; }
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

  // what was chosen on this menu, in the menu's own words
  function pieceLines(d) {
    var p = piece(), m = NileMenus.menus[menu], out = ['Piece: ' + p.name], add = function (k, label) { var v = (d.get(k) || '').trim(); if (v) out.push(label.replace(/\?$/, '') + ': ' + v); };
    add('itemcolor', p.colorAsk || 'Color'); add('style', p.style ? p.style[0] : ''); if (p.place) add('place', 'Placement');
    (m.asks || []).forEach(function (a, i) { add('ask' + (i + 1), a[0]); });
    if (m.text) add('detail', m.text[0]);
    return out;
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
      'Looking for: ' + d.get('category')
    ].concat(pieceLines(d), [
      'Date: ' + dateTxt,
      'Quantity: ' + (qty || 'N/A')
    ]).concat(d.get('category') === 'Personalized Apparel' ? ['Sizes: ' + ((d.get('sizes') || '').trim() || 'Not set')] : []).concat(l1 || l2 || accent ? [
      '',
      '--- Personalization ---',
      'Line 1 (name / initials): ' + (l1 || '-'),
      'Line 2 (date / subtitle): ' + (l2 ? l2 + (CONFIG.line2Price ? ' (' + CONFIG.line2Price + ' add-on)' : '') : '-'),
      'Font: ' + d.get('font'),
      'Lettering color: ' + d.get('colour'),
      'Lettering look: ' + d.get('finish'),
      'Studio accent: ' + (accent || 'None'),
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
    track('order_request', { form: 'custom', method: via, piece: pieceId, category: d.get('category'), occasion: d.get('occasion') || 'none', budget: d.get('budget') || 'none', delivery: delivery || 'none', found_us: d.get('found') || 'none' });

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
