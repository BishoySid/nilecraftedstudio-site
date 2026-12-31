"use strict";
{
const S='fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const ICON={
 music:`<svg viewBox="0 0 64 64" ${S}><ellipse cx="32" cy="44" rx="22" ry="7"/><path d="M10 44v6c0 4 10 7 22 7s22-3 22-7v-6M32 37C24 30 22 20 32 9c10 11 8 21 0 28zM32 37c-8-2-14-8-15-16 7 0 12 4 15 9M32 37c8-2 14-8 15-16-7 0-12 4-15 9"/></svg>`,
 shop:`<svg viewBox="0 0 64 64" ${S}><path d="M20 10l-12 8 5 9 5-3v28h28V24l5 3 5-9-12-8c-2 5-6 7-12 7s-10-2-12-7z"/></svg>`,
 wed:`<svg viewBox="0 0 64 64" ${S}><circle cx="32" cy="36" r="20"/><path d="M18 26l7 20 7-16 7 16 7-20M26 12l6-6 6 6-6 4z"/></svg>`,
 carriage:`<svg viewBox="0 0 64 64" ${S}><path d="M14 40c0-14 8-24 18-24s18 10 18 24zM32 16v-6M28 10h8M26 26h12v10H26zM8 40h48"/><circle cx="18" cy="48" r="6"/><circle cx="46" cy="48" r="6"/></svg>`,
 portrait:`<svg viewBox="0 0 64 64" ${S}><path d="M14 8h36v48H14zM18 12h28v40H18z"/><circle cx="32" cy="27" r="7"/><path d="M21 50c1-9 6-13 11-13s10 4 11 13"/></svg>`,
 book:`<svg viewBox="0 0 64 64" ${S}><path d="M32 18c-6-5-15-6-24-4v36c9-2 18-1 24 4 6-5 15-6 24-4V14c-9-2-18-1-24 4zM32 18v36M44 6l1.5 4 4 1.5-4 1.5L44 17l-1.5-4-4-1.5 4-1.5z"/></svg>`,
 star:`<svg viewBox="0 0 64 64" ${S}><path d="M32 6l7 17 18 1-14 12 5 18-16-10-16 10 5-18L7 24l18-1z"/></svg>`,
 fire:`<svg viewBox="0 0 64 64" ${S}><path d="M32 32V6M32 32l18-18M32 32h26M32 32l18 18M32 32v26M32 32L14 50M32 32H6M32 32L14 14"/></svg>`
};
const RED='#9e1a2c',GRN='#1d5a3f',LAP='#1f3f8a',BLK='#1c2230';
const G=[
 {day:1,c:RED,icon:'music',img:'/mark-lotus.webp',t:'The Lotus Egg music box',p:'Our Lotus Egg music box plays the soundtrack of the season. Tap the music button in the corner and turn your sound on.'},
 {day:5,c:GRN,icon:'shop',img:'/logo-shop-name.webp',t:'The Nile Crafted Studio Shop',p:'Custom T-shirts, mugs, gifts and more, all year round.'},
 {day:9,c:LAP,icon:'wed',img:'/mark-weddings.webp',t:'Weddings by Nile Crafted Studio',p:'Our wedding house gets its own crest.'},
 {day:13,c:BLK,icon:'carriage',t:'The golden carriage',p:'Step inside for wedding gift planning.'},
 {day:17,c:GRN,icon:'portrait',img:'/randa-portrait.jpg',cls:'portrait',t:'Meet Randa',p:'The founder and the hands behind every piece.'},
 {day:21,c:RED,icon:'book',t:'The magical storybook',p:'Open the book and turn the pages of Randa’s work.'},
 {day:25,c:LAP,icon:'star',t:'Merry Christmas',p:'Thank you for counting down with us.'},
 {day:31,c:RED,icon:'fire',t:'Happy New Year',p:'Nile Crafted Studio and Weddings by Nile Crafted Studio are open. Come in, and find the New Year lotus just above these doors.',enter:1}
];
// wreath: a ring of leaves with berries and a red bow
const WREATH=(()=>{let s='<svg class="wreath" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="33" fill="none" stroke="#14452f" stroke-width="16"/>';
 for(let i=0;i<24;i++){const a=i/24*6.283,x=50+33*Math.cos(a),y=50+33*Math.sin(a),d=a*57.3+(i%2?40:-40);
  s+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="9" ry="4" fill="${i%3?'#2f7a55':'#1d6a44'}" transform="rotate(${d.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`}
 for(let i=0;i<9;i++){const a=i/9*6.283+.3;s+=`<circle cx="${(50+30*Math.cos(a)).toFixed(1)}" cy="${(50+30*Math.sin(a)).toFixed(1)}" r="3.4" fill="${i%3?'#d02a40':'#e9c46a'}"/>`}
 return s+'<path d="M50 84l-16 8 4-14zM50 84l16 8-4-14z" fill="#c21d33"/><path d="M50 84C40 74 28 76 30 86s14 2 20-2zM50 84c10-10 22-8 20 2s-14 2-20-2z" fill="#d6283f"/><circle cx="50" cy="84" r="4" fill="#a3142a"/></svg>'})();

const LAUNCH=Date.parse('2026-12-31T00:00:00-05:00'),BASE=Date.parse('2026-11-30T00:00:00-05:00'),DAY=864e5;
const MIDNIGHT=Date.parse('2027-01-01T00:00:00-05:00'),BLOOM=MIDNIGHT+7*DAY; // January 8: the New Year greeting is over, the lotus stays
const NY=window.NileNewYear||{render(){},burst(){}};
const at=d=>Date.parse(`2026-12-${String(d).padStart(2,'0')}T00:00:00-05:00`);
const fmt=t=>new Date(t).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'America/New_York'});
let off=null,all=false,cur=null,opened=[];
try{const o=JSON.parse(localStorage.getItem('ncs-doors2')||'[]');if(Array.isArray(o))opened=o.filter(d=>G.some(g=>g.day===d))}catch(e){}
const save=()=>{try{localStorage.setItem('ncs-doors2',JSON.stringify(opened))}catch(e){}};
let night=null; // preview tool: seconds before midnight, running
const now=()=>night!==null?MIDNIGHT-8e3+(Date.now()-night):off===null?Date.now():BASE+off*DAY+DAY/2;
const el=id=>document.getElementById(id);

function render(){
 const t=now(),live=t>=LAUNCH;
 // on launch day every door is open but the last one, which each visitor opens for themselves; from January 1 all are
 if(live)for(const g of G)if((!g.enter||t>=MIDNIGHT)&&!opened.includes(g.day))opened.push(g.day);
 const last=G.length-1,seen=opened.includes(G[last].day);
 if(live&&seen&&cur===null)cur=last;
 el('title').textContent=!live?'Something magical opens on New Year’s Eve':t<MIDNIGHT?'We’re open! Count down to midnight with us':t<BLOOM?'We’re open! Happy New Year':'The New Year lotus is in full bloom';
 document.title=(t<MIDNIGHT?'Countdown to New Year’s Eve':t<BLOOM?'Happy New Year 2027':'The New Year Lotus')+' | Nile Crafted Studio';
 if(t>=MIDNIGHT)el('share').textContent='Share this page';
 el('clock').hidden=el('clockSay').hidden=t>=MIDNIGHT;el('dl').parentNode.hidden=live;el('cta').hidden=live;
 NY.render(t,live&&seen);
 el('sub').textContent=live?'From Staten Island to the Nile: thank you for counting down with us.':'From Staten Island to the Nile: our last door opens December 31, and at midnight the New Year begins.';
 el('doors').innerHTML=G.map((g,i)=>{
  const ready=all||t>=at(g.day),open=ready&&opened.includes(g.day);
  return `<button class="door ${ready?(open?'open':'ready'):'locked'}" data-i="${i}" style="--c:${g.c}" aria-label="Dec ${g.day}: ${open?g.t:ready?'ready to open':'opens '+fmt(at(g.day))}">
   <span class="transom">Dec ${g.day}</span>
   <span class="room">${ICON[g.icon]}</span>
   <span class="panel">${WREATH}<span class="knob"></span></span></button>`}).join('');
 const fresh=G.filter(x=>(all||t>=at(x.day))&&!opened.includes(x.day)).pop();
 const nx=G.find(x=>t<at(x.day));
 if(cur===null&&live&&!seen){el('reveal').innerHTML='<small>December 31</small><h2>The last door is ready</h2><p>Tap the glowing door to open it.</p><a class="btn line" href="/">Go straight to the site</a>';return}
 if(cur===null&&fresh&&!live){el('reveal').innerHTML=`<small>New door ready</small><h2>December ${fresh.day} is waiting</h2><p>Tap the door with the glowing window to open it.${nx?' The next one opens '+fmt(at(nx.day))+'.':''}</p>`;return}
 const g=cur!==null?G[cur]:G.filter(x=>(all||t>=at(x.day))&&opened.includes(x.day)).pop();
 el('reveal').innerHTML=g?`${g.img?`<img class="pic ${g.cls||''}" src="${g.img}" alt="">`:''}<small>December ${g.day}</small><h2>${g.t}</h2><p>${g.p}</p>${g.enter&&(all||t>=LAUNCH)?'<a class="btn gold" href="/">Enter the site</a>':''}`
  :`<small>Coming soon</small><h2>${nx?'The next door opens '+fmt(at(nx.day)):'Knock on a glowing door'}</h2><p>Tap a door with a glowing window when its day arrives.</p>`;
}
el('doors').addEventListener('click',e=>{
 const b=e.target.closest('.door');if(!b)return;const i=+b.dataset.i;
 if(b.classList.contains('locked')){cur=null;el('reveal').innerHTML=`<small>Door ${i+1} is still locked</small><h2>Opens ${fmt(at(G[i].day))}</h2><p>Come back then. Something new from the studio is waiting behind it.</p>`;b.animate([{transform:'translateX(0)'},{transform:'translateX(-4px)'},{transform:'translateX(4px)'},{transform:'translateX(0)'}],{duration:300});return}
 if(!opened.includes(G[i].day)){opened.push(G[i].day);save()}
 const first=b.classList.contains('ready');
 cur=i;b.classList.replace('ready','open');setTimeout(render,800);
 if(first&&G[i].enter)NY.burst(4);
});
let lastDay=-1,was=now();
function tick(){const n=now(),d=Math.ceil(Math.max(0,MIDNIGHT-n)/1e3)*1e3,dk=Math.floor((now()-BASE)/DAY);if(lastDay!==-1&&dk!==lastDay)render();lastDay=dk;
 if(was<MIDNIGHT&&n>=MIDNIGHT&&n-was<5e3)NY.burst(14);was=n; // the page was open at midnight
 el('dl').textContent=Math.floor(d/DAY)===1?'day':'days';
 [d/DAY,d/36e5%24,d/6e4%60,d/1e3%60].forEach((n,i)=>el('dhms'[i]).textContent=String(Math.floor(n)).padStart(2,'0'))}
setInterval(tick,1000);tick();

if(location.hash==='#preview')el('tool').hidden=false;
const ti=Math.max(0,Math.min(39,Math.floor((Date.now()-BASE)/DAY)));el('sim').value=ti;
el('sim').addEventListener('input',e=>{off=+e.target.value;night=null;all=false;cur=null;el('simLabel').textContent=fmt(BASE+off*DAY+DAY/2);render();tick()});
el('today').addEventListener('click',()=>{off=night=null;all=false;cur=null;el('sim').value=ti;el('simLabel').textContent='Today';render();tick()});
el('all').addEventListener('click',()=>{all=true;off=night=null;opened=G.map(x=>x.day);save();cur=G.length-1;render()});
// preview only: the last eight seconds of the year, and a clean slate
el('midnight').addEventListener('click',()=>{off=null;all=false;cur=null;night=Date.now();was=now();el('simLabel').textContent='Dec 31, 11:59 PM';render();tick();scrollTo(0,0)});
el('again').addEventListener('click',()=>{try{['ncs-doors2','ncs-petals','ncs-wish'].forEach(k=>localStorage.removeItem(k))}catch(e){}location.reload()});

// share the countdown
el('share').addEventListener('click',async()=>{const b=el('share'),url='https://www.nilecraftedstudio.com/countdown.html',ny=now()>=MIDNIGHT,label=ny?'Share this page':'Share the countdown',text=ny?'The New Year lotus from Nile Crafted Studio: seven petals, each with a small surprise.':'Something magical opens on New Year’s Eve: Nile Crafted Studio’s countdown.';
 try{if(navigator.share){await navigator.share({title:ny?'The New Year lotus':'Nile Crafted Studio countdown',text,url});return}await navigator.clipboard.writeText(url);b.textContent='Link copied';setTimeout(()=>b.textContent=label,2200)}catch(e){}});

// garland with twinkling bulbs
{const cols=['#ff4d5e','#ffd166','#5fd38d','#7cc4ff','#fff3d6'];const P='M0 12 Q112 62 225 22 T450 22 T675 22 T900 12';
 let s=`<path d="${P}" fill="none" stroke="#1d5a3f" stroke-width="10" stroke-linecap="round"/><path d="${P}" fill="none" stroke="#2f7a55" stroke-width="3" stroke-dasharray="2 6"/>`;
 const y=x=>{const k=Math.floor(x/225),u=(x%225)/225,ys=[[12,62,22],[22,-18,22],[22,62,22],[22,-18,12]][Math.min(k,3)];return (1-u)**2*ys[0]+2*(1-u)*u*ys[1]+u*u*ys[2]};
 for(let i=0;i<24;i++){const x=18+i*37,yy=y(x),c=cols[i%5];s+=`<g class="bulb"><rect x="${x-3}" y="${yy+2}" width="6" height="5" fill="#777"/><ellipse cx="${x}" cy="${yy+13}" rx="5" ry="8" fill="${c}" style="filter:drop-shadow(0 0 4px ${c})"/></g>`}
 el('garland').innerHTML=s}

// NYC skyline, big tree, small trees, and the Nile with lotus
{let s='';
 const B=[[-300,140,50],[-246,110,44],[-198,160,48],[-146,120,40],[-102,150,46],[-52,100,50],[900,120,48],[952,155,44],[1000,100,50],[1054,140,42],[1100,115,48],[1150,150,50],[0,150,60],[55,120,50],[100,170,40],[136,95,46],[178,140,38],[560,130,44],[600,90,40],[636,150,50],[682,110,46],[724,160,40],[760,125,52],[808,150,44],[848,105,52]];
 for(const[x,y,w]of B){s+=`<rect x="${x}" y="${y}" width="${w}" height="${236-y}" fill="#13265a"/>`;
  for(let wy=y+10;wy<224;wy+=14)for(let wx=x+6;wx<x+w-6;wx+=10)if((wx*7+wy*3)%5<2)s+=`<rect x="${wx}" y="${wy}" width="4" height="6" fill="#f6d27a" opacity=".8"/>`}
 // a stepped art-deco tower with spire
 s+='<path d="M222 236V120h12V96h8V70h6V30h2V70h6v26h8v24h12v116z" fill="#1a3170"/><circle cx="249" cy="28" r="3" fill="#ff5d6c"/>';
 s+='<path d="M500 236V110l22-30 22 30v126z" fill="#1a3170"/><path d="M509 108l13-18 13 18M513 120l9-12 9 12" stroke="#e9c46a" stroke-width="2" fill="none"/><path d="M522 80V52" stroke="#c9d2e6" stroke-width="2"/>';
 // big tree
 const tier=(y,w,h,c)=>`<path d="M450 ${y}l${w} ${h}h-${w*2}z" fill="${c}"/>`;
 s+='<rect x="440" y="214" width="20" height="24" fill="#5b3424"/>'+tier(150,82,70,'#14452f')+tier(110,64,62,'#1d5a3f')+tier(72,46,54,'#247048')+tier(42,28,40,'#2f7a55');
 const L=[[430,70],[468,82],[418,104],[452,112],[484,124],[404,140],[440,150],[476,160],[500,176],[390,182],[424,192],[460,196],[494,204],[410,210]];
 const lc=['#ffd166','#ff4d5e','#7cc4ff','#fff3d6'];L.forEach(([x,y],i)=>s+=`<circle class="tl" cx="${x}" cy="${y}" r="3.6" fill="${lc[i%4]}" style="filter:drop-shadow(0 0 3px ${lc[i%4]})"/>`);
 s+='<path d="M450 18l5 12 13 1-10 8 4 13-12-7-12 7 4-13-10-8 13-1z" fill="#e9c46a" style="filter:drop-shadow(0 0 8px #e9c46a)"/>';
 const small=(x,sc)=>`<g transform="translate(${x} 236) scale(${sc})"><rect x="-4" y="-12" width="8" height="12" fill="#5b3424"/><path d="M0-90l26 40h-14l20 38h-64l20-38h-14z" fill="#1d5a3f"/><circle cx="-8" cy="-40" r="3" fill="#ffd166"/><circle cx="10" cy="-26" r="3" fill="#ff4d5e"/><circle cx="0" cy="-60" r="3" fill="#7cc4ff"/><path d="M0-96l3 6h6l-5 4 2 6-6-4-6 4 2-6-5-4h6z" fill="#e9c46a"/></g>`;
 s+=small(330,.9)+small(372,.7)+small(570,.75)+small(612,.95);
 // snow on the ground, then the Nile
 s+='<rect x="-300" y="232" width="1500" height="8" fill="#e8eef8"/><rect x="-300" y="240" width="1500" height="60" fill="#163a85"/>';
 for(let r=0;r<3;r++){let d='';for(let i=-4;i<12;i++)d+=`M${i*120} ${254+r*15}q30 -8 60 0t60 0`;s+=`<path class="wave" style="animation-duration:${6+r*2}s" d="${d}" fill="none" stroke="${['#e9c46a99','#7ea6e8aa','#e9c46a55'][r]}" stroke-width="2"/>`}
 const lotus=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="0" cy="6" rx="22" ry="5" fill="#2f7a55"/><path d="M0 2C-6-8-5-18 0-26 5-18 6-8 0 2z" fill="#f4c6cf"/><path d="M0 2C-10-2-16-10-16-18-8-16-3-10 0 2zM0 2C10-2 16-10 16-18 8-16 3-10 0 2z" fill="#e9a3b4"/><path d="M0 2C-4-6-3-14 0-19 3-14 4-6 0 2z" fill="#e9c46a"/></g>`;
 s+=lotus(-160,278,.7)+lotus(1060,272,.7)+lotus(120,270,.75)+lotus(300,284,.6)+lotus(640,276,.7)+lotus(800,288,.6);
 const pap=x=>`<g stroke-width="2.5" fill="none"><path d="M${x} 300V246" stroke="#2f7a55"/><path d="M${x} 246l-12-10M${x} 246l-5-14M${x} 246l5-14M${x} 246l12-10" stroke="#4f9a6a"/></g>`;
 s+=pap(-280)+pap(-258)+pap(20)+pap(40)+pap(860)+pap(882)+pap(1160)+pap(1182);
 el('scene').innerHTML=s}

render();

const c=el('snow'),x=c.getContext('2d');
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let W,H;const sz=()=>{W=c.width=innerWidth;H=c.height=innerHeight};sz();addEventListener('resize',sz);
 const f=Array.from({length:80},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*2.2+.6,v:Math.random()*.6+.3,w:Math.random()*6}));
 const loop=()=>{x.clearRect(0,0,W,H);x.fillStyle=now()>=LAUNCH?'rgba(233,196,106,.9)':'rgba(255,255,255,.75)';
  for(const p of f){p.y+=p.v;p.w+=.01;p.x+=Math.sin(p.w)*.4;if(p.y>H){p.y=-4;p.x=Math.random()*W}x.beginPath();x.arc(p.x,p.y,p.r,0,6.28);x.fill()}
  requestAnimationFrame(loop)};loop();
}
}
