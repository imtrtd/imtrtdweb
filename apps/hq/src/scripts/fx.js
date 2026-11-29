/* imtrtd.space effects: sound, accent switch, starfield, WebGL hero, preview frames. Bundled by Astro (hashed, immutable). */
(function(){
'use strict';
var EMAIL='admin@imtrtd.space', KEY='imtrtd-accent', ACCENTS={lime:'#d8ff00',violet:'#b28dff',magenta:'#ff2bd6',cyan:'#2ee9ff'};
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
/* the colour being switched TO (the CSS value glides, so reading it mid-transition would give the old one) */
function signal(){var a=document.documentElement.dataset.accent;if(a==='custom'&&customHex())return customHex();return ACCENTS[a]||getComputedStyle(document.documentElement).getPropertyValue('--color-signal').trim()||'#b28dff'}
function rgb(hex){var m=String(hex).match(/rgba?\(([^)]+)\)/);if(m)return m[1].split(/[ ,\/]+/).slice(0,3).map(function(v){return Math.round(parseFloat(v))});hex=hex.replace('#','');if(hex.length===3)hex=hex.replace(/./g,'$&$&');var n=parseInt(hex,16);return [(n>>16)&255,(n>>8)&255,n&255]}

/* ---------- Sound: NES-style 8-bit engine, one original track per accent, crossfaded ----------
   Only what the console had: two pulse channels (lead + harmony/echo), a triangle bass and a noise drum
   channel. All four tracks are original compositions in the spirit of 8-bit platformer music. */
var VOLKEY='imtrtd-volume';
var Audio_={ctx:null,on:false,master:null,waves:{},noise:null,timer:0,players:[],out:null,vol:.6,
  init:function(){if(this.ctx)return;var C=window.AudioContext||window.webkitAudioContext;if(!C)return;var c=this.ctx=new C();
    this.master=c.createGain();this.master.gain.value=this.curve(this.vol);var hp=c.createBiquadFilter();hp.type='highpass';hp.frequency.value=40;
    var comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=3;this.master.connect(hp);hp.connect(comp);comp.connect(c.destination);
    this.fx=c.createGain();this.fx.gain.value=1;this.fx.connect(this.master);this.an=c.createAnalyser();this.an.fftSize=512;comp.connect(this.an);this.abuf=new Float32Array(this.an.fftSize);this.beats=[];
    var self=this;[.125,.25,.5].forEach(function(d){var n=64,re=new Float32Array(n),im=new Float32Array(n);for(var k=1;k<n;k++)im[k]=2/(k*Math.PI)*Math.sin(k*Math.PI*d);self.waves[d]=c.createPeriodicWave(re,im)});
    /* 4-bit-ish triangle like the console's (stepped), softer than a pure sine-y triangle */
    var tn=32,tre=new Float32Array(tn),tim=new Float32Array(tn);for(var k2=1;k2<tn;k2+=2)tim[k2]=8/(Math.PI*Math.PI*k2*k2)*((k2-1)/2%2?-1:1);this.waves.tri=c.createPeriodicWave(tre,tim);
    var b=c.createBuffer(1,c.sampleRate,c.sampleRate),dd=b.getChannelData(0),r=1;for(var i=0;i<dd.length;i++){r^=r<<13;r^=r>>17;r^=r<<5;dd[i]=((r>>>0)%2)?.8:-.8}this.noise=b},
  unlock:function(){var c=this.ctx;if(!c)return;if(c.resume)c.resume();var s=c.createBufferSource();s.buffer=c.createBuffer(1,1,22050);s.connect(c.destination);s.start(0)},
  curve:function(v){return .55*v*v},
  setVolume:function(v){this.vol=v;try{localStorage.setItem(VOLKEY,String(v))}catch(e){}if(this.ctx)this.master.gain.setTargetAtTime(this.curve(v),this.ctx.currentTime,.06)},
  hz:function(m){return 440*Math.pow(2,(m-69)/12)},
  /* pulse note with a short NES-like envelope: full attack, quick drop to sustain, cut at the end */
  pulse:function(m,t,dur,vol,duty,slide,vib){var c=this.ctx,o=c.createOscillator(),g=c.createGain();o.setPeriodicWave(this.waves[duty||.5]);o.frequency.setValueAtTime(this.hz(m),t);if(slide)o.frequency.exponentialRampToValueAtTime(this.hz(m+slide),t+dur);
    if(vib&&dur>.25){var l=c.createOscillator(),lg=c.createGain();l.frequency.value=6;lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(this.hz(m)*.012,t+dur*.7);l.connect(lg);lg.connect(o.frequency);l.start(t);l.stop(t+dur+.02)}
    g.gain.setValueAtTime(vol,t);g.gain.linearRampToValueAtTime(vol*.72,t+Math.min(.06,dur*.4));g.gain.setValueAtTime(vol*.72,t+dur*.85);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g);g.connect(this.out||this.fx);o.start(t);o.stop(t+dur+.02)},
  tri:function(m,t,dur,vol,slide){var c=this.ctx,o=c.createOscillator(),g=c.createGain();o.setPeriodicWave(this.waves.tri);o.frequency.setValueAtTime(this.hz(m),t);if(slide)o.frequency.exponentialRampToValueAtTime(this.hz(m+slide),t+dur);
    g.gain.setValueAtTime(vol,t);g.gain.setValueAtTime(vol,t+dur*.9);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g);g.connect(this.out||this.fx);o.start(t);o.stop(t+dur+.02)},
  hit:function(t,dur,vol,f,type){var c=this.ctx,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=this.noise;s.playbackRate.value=type==='hp'?1:.35;fl.type=type==='hp'?'highpass':'lowpass';fl.frequency.value=f;
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(1e-4,t+dur);s.connect(fl);fl.connect(g);g.connect(this.out||this.fx);s.start(t,Math.random()*.5);s.stop(t+dur+.02)},
  /* NES drums: triangle pitch-drop kick, short noise snare, tiny noise hat */
  kick:function(t,v){this.tri(45,t,.09,v||.3,-24)},
  snare:function(t,v){v=v||.2;this.hit(t,.09,v,3200,'lp');this.hit(t,.05,v*.5,6000,'hp')},
  hat:function(t,v){this.hit(t,.022,v||.035,9500,'hp')},
  /* lead row: n>0 note, -1 hold, 0 rest; returns the note length in steps */
  lead:function(T,bar,s,t,q,duty,vol,oct,vib,rows){var row=(rows||T.lead)[bar%(rows||T.lead).length],n=row[s];if(!(n>0))return 0;var len=1;while(s+len<row.length&&row[s+len]===-1)len++;this.pulse(n+(oct||0),t,q*len*.88,vol,duty,0,vib);return len},
  /* the classic NES trick: pulse 2 repeats the lead a few steps late, quieter and thinner */
  echo:function(T,st,steps,t,q,vol,duty){var L=T.len||16,bars=T.lead.length,k=(st-steps+bars*L*8)%(bars*L),bar=Math.floor(k/L),s=k%L;this.lead(T,bar,s,t,q,duty||.25,vol,0,false)},
  play:function(name){var c=this.ctx,P=pulseTrack(),T=P||TRACKS[name]||TRACKS.violet,now=c.currentTime,self=this;
    /* a Pulse song does not change with the accent: keep it running */
    if(P&&this.players.some(function(p){return !p.stopAt&&p.name==='pulse'}))return;if(P)name='pulse';
    this.players.forEach(function(p){if(p.stopAt)return;p.stopAt=now+1.6;p.gain.gain.cancelScheduledValues(now);p.gain.gain.setValueAtTime(p.gain.gain.value,now);p.gain.gain.linearRampToValueAtTime(0,now+1.5)});
    var g=c.createGain();g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(1,now+1.2);g.connect(this.master);
    this.players.push({T:T,name:name,gain:g,next:now+.06,step:0,stopAt:0});
    if(!this.timer)this.timer=setInterval(function(){self.pump()},25)},
  pump:function(){var c=this.ctx,now=c.currentTime,self=this;
    this.players=this.players.filter(function(p){if(p.stopAt&&now>p.stopAt){p.gain.disconnect();return false}return true});
    this.players.forEach(function(p){var q=60/p.T.bpm/4,L=p.T.len||16;self.out=p.gain;while(p.next<now+.15){if(!p.stopAt||p.next<p.stopAt){p.T.tick(self,p.next,p.step,q);if(p.step%4===0&&!p.stopAt)self.beats.push({t:p.next,w:p.step%L===0?1:.7,q:q})}p.next+=q;p.step++}});if(this.beats.length>64)this.beats.splice(0,this.beats.length-64);self.out=null;
    if(!this.players.length){clearInterval(this.timer);this.timer=0}},
  stopAll:function(){var now=this.ctx.currentTime;this.players.forEach(function(p){if(!p.stopAt){p.stopAt=now+.5;p.gain.gain.cancelScheduledValues(now);p.gain.gain.setValueAtTime(p.gain.gain.value,now);p.gain.gain.linearRampToValueAtTime(0,now+.45)}})},
  blip:function(steps,gap){if(!this.on||!this.ctx)return;var t=this.ctx.currentTime+.01,self=this;this.out=null;steps.forEach(function(s,i){self.pulse(72+s,t+gap/1000*i,.07,.08,.25,s>=0?2:-2)})},
  sting:function(steps,gap){this.blip(steps,Math.min(gap,90))},
  /* beat envelope from the real schedule (AudioContext clock) + RMS amplitude from an AnalyserNode */
  levels:function(){if(!this.ctx||!this.an)return{beat:0,amp:0};var c=this.ctx,now=c.currentTime-(c.outputLatency||c.baseLatency||0),b=null;
    for(var i=this.beats.length-1;i>=0;i--){if(this.beats[i].t<=now){b=this.beats[i];break}}
    var beat=0;if(b){var dt=now-b.t,dec=Math.max(.12,b.q*2.2);beat=b.w*Math.min(1,dt/.025)*Math.exp(-dt/dec*2.5)}
    this.an.getFloatTimeDomainData(this.abuf);var sum=0;for(var j=0;j<this.abuf.length;j++)sum+=this.abuf[j]*this.abuf[j];
    return{beat:beat,amp:Math.min(1,Math.sqrt(sum/this.abuf.length)*4)}}
};
/* Once the Pulse app (/apps/pulse) has been played, the background sound plays the song saved there
   (localStorage "imtrtd-pulse") instead of the accent tracks. Same 4 channels: 2 pulses, triangle, noise. */
function pulseTrack(){var d;try{d=JSON.parse(localStorage.getItem('imtrtd-pulse')||'null')}catch(e){return null}
  if(!d||!d.played||!d.song||!Array.isArray(d.song.bars)||d.song.bars.length!==4)return null;var S=d.song,any=false;
  S.bars.forEach(function(b){b.forEach(function(r){r.forEach(function(v){if(v)any=true})})});if(!any)return null;
  var lv=S.level||[1,1,1,1],mu=S.mute||[],du=S.duty||[.5,.25],VOL=[.15,.1,.17,1];
  function len(row,s){var n=1;while(n<4&&s+n<16&&!row[s+n])n++;return n}
  return {bpm:S.bpm||120,len:16,lead:[[0]],
    tick:function(A,t,st,q){var b=S.bars[Math.floor(st/16)%4],s=st%16;
      for(var ch=0;ch<4;ch++){var v=b[ch][s];if(!v||mu[ch])continue;var vol=VOL[ch]*(lv[ch]==null?1:lv[ch]);
        if(ch===3){if(v===1)A.kick(t,.3*vol);else if(v===2)A.snare(t,.18*vol);else A.hat(t,.03*vol)}
        else if(ch===2)A.tri(v,t,len(b[ch],s)*q*.92,vol);
        else A.pulse(v,t,len(b[ch],s)*q*.9,vol,du[ch])}}}}
var TRACKS={
  /* VIOLET (default): "Brick Run" — C major, 150 bpm. Bouncy overworld-style level: staccato lead,
     off-beat chord stabs, root-fifth triangle bass. Second time round pulse 2 echoes the lead. */
  violet:{bpm:150,
    ch:[[60,64,67],[60,65,69],[60,64,67],[59,62,67],[60,64,69],[60,65,69],[59,62,67],[60,64,67]],bass:[48,41,48,43,45,41,43,48],
    lead:[[72,0,76,0,79,-1,0,76,0,74,0,72,-1,0,67,0],[69,0,72,0,77,-1,0,76,0,74,-1,0,72,0,69,0],
      [72,0,76,0,79,-1,0,81,0,79,0,76,-1,0,72,0],[74,-1,0,71,0,74,0,79,-1,-1,0,0,77,0,74,0],
      [76,0,72,0,69,-1,0,72,0,76,0,81,-1,0,79,0],[77,-1,0,76,0,74,0,72,-1,0,74,0,77,0,81,0],
      [79,-1,0,77,0,76,0,74,0,72,0,71,-1,0,74,0],[72,-1,-1,0,67,0,72,0,76,-1,0,0,0,0,0,0]],
    tick:function(A,t,st,q){var bar=Math.floor(st/16)%8,s=st%16,c=this.ch[bar],r=this.bass[bar],second=Math.floor(st/128)%2;
      A.lead(this,bar,s,t,q,.5,.168);
      if(second)A.echo(this,st,3,t,q,.06,.25);else if(s%4===2)c.forEach(function(n){A.pulse(n,t,q*.75,.048,.25)});
      if(s%4===0)A.tri(s%8===0?r:r+7,t,q*1.7,.15);
      if(s===0||s===8)A.kick(t);if(s===4||s===12)A.snare(t,.16);if(s%2===0)A.hat(t,.025)}},
  /* LIME: "Coin Rush" — G major, 168 bpm. Fast run: scale runs and jumps, octave-bouncing bass. */
  lime:{bpm:168,
    ch:[[67,71,74],[64,67,72],[66,69,74],[67,71,74]],bass:[43,48,50,43],
    lead:[[79,0,83,0,86,0,83,0,79,-1,0,76,0,79,0,81],[84,0,81,0,79,0,76,-1,0,79,0,81,-1,0,79,0],
      [78,0,81,0,86,-1,0,84,0,81,0,78,0,81,0,83],[79,-1,0,0,74,0,79,0,83,0,86,-1,-1,0,0,0]],
    tick:function(A,t,st,q){var bar=Math.floor(st/16)%4,s=st%16,c=this.ch[bar],r=this.bass[bar],sec=Math.floor(st/64)%2;
      A.lead(this,bar,s,t,q,sec?.25:.5,.156);
      if(sec)A.echo(this,st,2,t,q,.053,.125);else A.pulse(c[s%3]+12,t,q*.6,.031,.125);
      if(s%2===0)A.tri(r+(s%4===2?12:0),t,q*.9,.14);
      if(s%4===0)A.kick(t,.252);if(s===4||s===12)A.snare(t,.17);if(s%2===1)A.hat(t,.02)}},
  /* MAGENTA: "Down the Pipe" — D minor, 132 bpm. Underground-style: sparse thin lead, walking staccato bass. */
  magenta:{bpm:132,
    ch:[[62,65,69],[62,65,70],[62,67,70],[61,64,69]],bass:[[38,38,45,50],[34,34,41,46],[43,43,38,43],[45,45,40,45]],
    lead:[[74,0,0,77,0,0,81,0,80,0,81,0,0,0,77,0],[74,0,0,77,0,0,82,0,81,0,77,0,74,0,0,0],
      [70,0,0,74,0,0,79,0,77,0,74,0,70,0,74,0],[73,-1,0,76,0,79,0,81,-1,-1,-1,0,0,0,0,0]],
    tick:function(A,t,st,q){var bar=Math.floor(st/16)%4,s=st%16,sec=Math.floor(st/64)%2;
      A.lead(this,bar,s,t,q,sec?.25:.125,.18);
      if(sec)A.echo(this,st,4,t,q,.048,.125);
      if(s%4===0)A.tri(this.bass[bar][s/4],t,q*1.2,.16);if(s%4===2)A.tri(this.bass[bar][(s-2)/4]+12,t,q*.6,.08);
      if(s===0||s===10)A.kick(t,.238);if(s===8)A.snare(t,.13);if(s%4===2)A.hat(t,.02)}},
  /* CYAN: "Cloud Waltz" — F major 3/4, 138 bpm, 12 steps a bar. Floating vibrato lead, oom-pah-pah. */
  cyan:{bpm:138,len:12,
    ch:[[65,69,72],[62,65,69],[62,65,70],[64,67,72]],bass:[41,38,46,48],
    lead:[[72,-1,-1,-1,77,-1,81,-1,-1,-1,79,-1],[77,-1,-1,-1,74,-1,-1,-1,69,-1,-1,-1],
      [70,-1,-1,-1,74,-1,77,-1,-1,-1,82,-1],[81,-1,-1,-1,79,-1,-1,-1,0,0,0,0],
      [72,-1,-1,-1,77,-1,81,-1,-1,-1,84,-1],[82,-1,-1,-1,81,-1,-1,-1,77,-1,-1,-1],
      [79,-1,-1,-1,76,-1,72,-1,-1,-1,76,-1],[77,-1,-1,-1,-1,-1,-1,-1,0,0,0,0]],
    tick:function(A,t,st,q){var bar=Math.floor(st/12)%8,s=st%12,c=this.ch[bar%4],r=this.bass[bar%4],sec=Math.floor(st/96)%2;
      A.lead(this,bar,s,t,q,.5,.144,0,true);
      if(sec)A.echo(this,st,6,t,q,.048,.25);
      if(s===0)A.tri(r,t,q*3.6,.16);if(s===4||s===8)c.forEach(function(n){A.pulse(n,t,q*1.4,.041,.25)});
      if(s===0)A.kick(t,.182);if(s===4||s===8)A.hat(t,.025);if(s===8&&bar%2)A.snare(t,.08)}}
};
/* UI sounds: main buttons only (primary CTAs, brief send/open, Preview). Nav, logo, mail, colour switcher and planet clicks are silent. */
var FX_MAIN=[['[data-fx=explore]',[[0,4,7,12],40]],['[data-fx=send],form button[type=submit],.lx-dlg button[type=submit]',[[0,7,12,19],45]],['[data-lx-open],[data-ct-brief]',[[0,7,12],45]],['a[href^="/work/"],a.btn-primary',[[7,12],50]]];
document.addEventListener('pointerdown',function(e){if(!Audio_.on||!e.target.closest)return;for(var i=0;i<FX_MAIN.length;i++){if(e.target.closest(FX_MAIN[i][0])){Audio_.blip(FX_MAIN[i][1][0],FX_MAIN[i][1][1]);return}}},true);
window.addEventListener('imtrtd-accent',function(){if(Audio_.on&&Audio_.ctx)Audio_.play(currentAccent())});

function initSound(){try{var v=parseFloat(localStorage.getItem(VOLKEY));if(v>=0&&v<=1)Audio_.vol=v}catch(e){}
  $$('[data-sound]').forEach(function(b){
    var wrap=document.createElement('label');wrap.className='vol-wrap';wrap.title='Music volume';
    wrap.innerHTML='<span class="sr-only">Music volume</span><input class="vol" type="range" min="0" max="1" step="0.01" aria-label="Music volume">';
    var r=wrap.querySelector('input');r.value=Audio_.vol;function paint(){r.style.setProperty('--v',(r.value*100)+'%')}paint();
    r.addEventListener('input',function(){Audio_.setVolume(parseFloat(r.value));paint()});
    b.parentNode.insertBefore(wrap,b.nextSibling);
    b.addEventListener('click',function(){Audio_.init();if(!Audio_.ctx)return;Audio_.unlock();Audio_.on=!Audio_.on;b.setAttribute('aria-pressed',String(Audio_.on));document.documentElement.classList.toggle('sound-on',Audio_.on);
      if(Audio_.on){Audio_.blip([0,4,7,12],45);Audio_.play(currentAccent())}else{Audio_.stopAll();Audio_.out=null;Audio_.pulse(84,Audio_.ctx.currentTime,.15,.08,.5,-24)}})})}

/* ---------- Colour switcher ---------- */
var HEXKEY='imtrtd-accent-hex';
function customHex(){try{var h=localStorage.getItem(HEXKEY);return /^#[0-9a-f]{6}$/i.test(h||'')?h:''}catch(e){return ''}}
function currentAccent(){var a=document.documentElement.dataset.accent;return ACCENTS[a]||a==='custom'?a:'violet'}
function setAccent(a,hex){var h=document.documentElement;
  if(a==='custom'){hex=hex||customHex();if(!hex)return;h.dataset.accent='custom';h.style.setProperty('--color-signal',hex);try{localStorage.setItem(HEXKEY,hex)}catch(e){}}
  else{h.style.removeProperty('--color-signal');if(a==='violet')delete h.dataset.accent;else h.dataset.accent=a}
  try{localStorage.setItem(KEY,a)}catch(e){}
  /* shared with admin.imtrtd.space; a custom colour travels as c-rrggbb */
  try{document.cookie=KEY+'='+(a==='custom'?'c-'+hex.slice(1):a)+';domain=.imtrtd.space;path=/;max-age=31536000;samesite=lax'}catch(e){}
  paintSwitcher();window.dispatchEvent(new Event('imtrtd-accent'))}
function paintSwitcher(){var cur=currentAccent(),hex=customHex();$$('[aria-label="Site colour"] [role=radio]').forEach(function(b){var id=b.getAttribute('data-fx'),on=id===cur,sw=b.firstElementChild,col=id==='custom'?hex:ACCENTS[id];b.setAttribute('aria-checked',String(on));if(!sw)return;
  sw.style.background=col||'conic-gradient(#ff2bd6,#d8ff00,#2ee9ff,#b28dff,#ff2bd6)';sw.style.boxShadow=on&&col?'0 0 12px '+col:'none';sw.className=on?'size-3.5 ring-2 ring-paper ring-offset-2 ring-offset-ink':'size-3.5 opacity-80'})}
function initSwitcher(){$$('[aria-label="Site colour"] [role=radio]').forEach(function(b){var id=b.getAttribute('data-fx');
  if(id==='custom'){var inp=b.parentNode.querySelector('input[type=color]');if(!inp)return;
    /* the transparent picker input lies over this swatch, so the tap reaches it directly and the native
       picker opens (iOS ignores a scripted click on a hidden input). A saved colour that is not on yet
       is switched on with that tap instead of reopening the picker. */
    inp.value=customHex()||'#b28dff';
    inp.addEventListener('click',function(e){if(customHex()&&currentAccent()!=='custom'){e.preventDefault();setAccent('custom')}});
    var pick=function(){setAccent('custom',inp.value.toLowerCase())};inp.addEventListener('input',pick);inp.addEventListener('change',pick);return}
  b.addEventListener('click',function(){setAccent(id)})});paintSwitcher()}

/* ---------- One shared rAF loop for every canvas ----------
   Each job has its own frame interval (fps cap) and a want() test; the loop stops entirely when no job
   wants frames (tab hidden, canvas off-screen, reduced motion) and is restarted with Loop.go(). */
var small=window.matchMedia('(max-width: 767px), (pointer: coarse)');
function dprCap(){return Math.min(window.devicePixelRatio||1,small.matches?1.25:1.5)}
var Loop={jobs:[],raf:0,
  add:function(j){j.last=-1e9;Loop.jobs.push(j);Loop.go()},
  go:function(){if(!Loop.raf&&!document.hidden)Loop.raf=requestAnimationFrame(Loop.tick)},
  tick:function(t){Loop.raf=0;var more=false;
    for(var i=0;i<Loop.jobs.length;i++){var j=Loop.jobs[i];if(!j.want())continue;more=true;
      if(t-j.last>=j.iv-4){var f=Math.min(6,(t-j.last)/16.667);j.last=t;j.run(t,f)}}
    if(more)Loop.go()}};
document.addEventListener('visibilitychange',function(){Loop.go()});
if(reduce.addEventListener)reduce.addEventListener('change',function(){Loop.go()});
/* fade a canvas in once its first frame is drawn (CSS: .fx-canvas -> .is-on), so layers arrive smoothly, not with a pop */
/* hero, desktop: the free space right of the copy (headline + lead), measured from the text itself, so the
   scene sits beside the words at any width instead of behind them. Re-measured at most twice a second. */
var HS={c:0,s:0,t:0};function heroSpace(){var n=performance.now();if(HS.s&&n-HS.t<500)return HS;HS.t=n;var W=innerWidth,r=0;
  ['#hero-title','.pulse-stage .lead','.pulse-stage .label'].forEach(function(q){document.querySelectorAll(q).forEach(function(e){var g=document.createRange();g.selectNodeContents(e);var b=g.getBoundingClientRect();if(b.width)r=Math.max(r,b.right)})});
  var gap=Math.max(24,W*.03),L=r?r+gap:W*.34,sp=Math.min(W*.66,Math.max(W*.3,W-L-W*.015));HS.c=Math.min(W-sp*.5,L+sp*.5);HS.s=sp;return HS}
function shown(c){if(c&&!c.classList.contains('is-on'))requestAnimationFrame(function(){c.classList.add('is-on')})}
/* start canvas work after the first paint and load, when the main thread is idle */
function whenIdle(fn){function go(){(window.requestIdleCallback||function(f){return setTimeout(f,50)})(fn,{timeout:1000})}
  if(document.readyState==='complete')go();else addEventListener('load',go,{once:true})}

/* stable viewport height: on touch devices ignore height-only resizes (mobile address bar) */
var coarse=window.matchMedia('(pointer: coarse)'),_vh=innerHeight,_vw=innerWidth;
function stableVH(){if(!coarse.matches||innerWidth!==_vw||Math.abs(innerHeight-_vh)>innerHeight*.35){_vw=innerWidth;_vh=innerHeight}return _vh}

/* ---------- Background starfield (ported from the original cosmos-field) ----------
   30 fps, DPR capped (1.25 on phones, 1.5 elsewhere), motion scaled by elapsed time; one static frame with reduced motion. */
function initCosmos(){var t=$('.cosmos-field');if(!t)return;var n=t.getContext('2d',{alpha:false});if(!n)return;
  var stars=Array.from({length:small.matches?180:260},function(){return{x:Math.random(),y:Math.random(),z:Math.random(),w:.4+Math.random()*1.4,tint:Math.random()}});
  var acc=rgb(signal()),dirty=true;function redraw(){dirty=true;Loop.go()}
  window.addEventListener('imtrtd-accent',function(){acc=rgb(signal());redraw()});addEventListener('resize',redraw);
  if(reduce.addEventListener)reduce.addEventListener('change',redraw);
  function frame(e,fr){var c=dprCap(),l=Math.max(2,Math.round(innerWidth*c)),u=Math.max(2,Math.round(stableVH()*c));
    if(t.width!==l||t.height!==u){t.width=l;t.height=u}
    n.fillStyle='#0a0a0f';n.fillRect(0,0,l,u);var d=e*.001*(reduce.matches?.3:1);
    var f=l*(.78+Math.sin(d*.07)*.03),p=u*(.58+Math.cos(d*.05)*.02),m=n.createRadialGradient(f,p,0,f,p,l*.28);
    m.addColorStop(0,'rgba('+acc+',0.26)');m.addColorStop(.35,'rgba(90,40,160,0.12)');m.addColorStop(1,'rgba(10,10,15,0)');n.fillStyle=m;n.fillRect(0,0,l,u);
    var h=n.createLinearGradient(0,u*.42,0,u);h.addColorStop(0,'rgba(20,10,32,0)');h.addColorStop(.45,'rgba(40,20,70,0.18)');h.addColorStop(1,'rgba(14,12,36,0.28)');n.fillStyle=h;n.fillRect(0,0,l,u);
    var g=u*(.62+Math.sin(d*.04)*.01);n.strokeStyle='rgba(178,141,255,0.09)';n.lineWidth=c;var _=d*40%48;
    for(var i=0;i<9;i++){var y=g+i*i*3.2*c+i/8*_;n.globalAlpha=.35+i*.05;n.beginPath();n.moveTo(0,y);n.lineTo(l,y);n.stroke()}
    n.globalAlpha=1;var v=l*.5;n.strokeStyle='rgba('+acc+',0.07)';n.beginPath();for(i=-6;i<=6;i++){n.moveTo(v,g);n.lineTo(v+i*l*.16,u)}n.stroke();
    var sp=(reduce.matches?0:.0034)*fr,b=l*.5,x=u*.46;
    stars.forEach(function(s){s.z-=sp;if(s.z<.02){s.z=1;s.x=Math.random();s.y=Math.random()}var k=1-s.z,r=b+(s.x-.5)*l*(.2+k*1.55),a=x+(s.y-.5)*u*(.2+k*1.45),
      col=s.tint>.82?acc.join(','):s.tint>.64?'123,92,255':'243,239,250',al=k*.75;
      if(!reduce.matches&&k>.62){var dx=r-b,dy=a-x,len=Math.hypot(dx,dy)||1,dd=k*k*36*c;n.strokeStyle='rgba('+col+','+al+')';n.lineWidth=Math.max(1,s.w*k*c);n.beginPath();n.moveTo(r,a);n.lineTo(r-dx/len*dd,a-dy/len*dd);n.stroke()}
      else{n.fillStyle='rgba('+col+','+al+')';var sz=s.w*(.5+k*1.8)*c;n.fillRect(r,a,sz,sz)}})}
  frame(performance.now(),0);dirty=false;shown(t);
  /* while the page scrolls, the starfield drops to 15 fps: the main thread goes to scrolling and the reveal transitions */
  var job={iv:1000/30,want:function(){return !reduce.matches||dirty},run:function(e,fr){dirty=false;frame(e,fr)}},idle=0;
  addEventListener('scroll',function(){job.iv=1000/15;clearTimeout(idle);idle=setTimeout(function(){job.iv=1000/30},180)},{passive:true});
  Loop.add(job)}

/* ---------- Scroll-pinned hero (same maths as original: fold = progress/.68, open > .62) ---------- */
var fold={v:0,on:null};
function initHero(){var st=$('.pulse-stage');if(!st)return;var raf=0;
  function upd(){
    var e=st.offsetHeight-stableVH(),i=e<=0?0:-st.getBoundingClientRect().top/e,a=Math.min(1,Math.max(0,i/.68));if(a!==fold.v){fold.v=a;if(fold.on)fold.on()}st.style.setProperty('--fold',a.toFixed(4));st.dataset.open=a>.62?'1':'0'}
  function q(){cancelAnimationFrame(raf);raf=requestAnimationFrame(upd)}
  addEventListener('scroll',q,{passive:true});addEventListener('resize',q);upd();
  var ex=$('[data-fx=explore]');if(ex)ex.addEventListener('click',function(ev){var w=$('#work');if(w){ev.preventDefault();w.scrollIntoView({behavior:reduce.matches?'auto':'smooth'})}});
  /* Tab into the brief panel while it is still folded away (desktop, top of page: opacity 0, no pointer events)
     -> scroll the pinned hero to where the panel is fully shown, so keyboard users see what they type. */
  var bp=$('.brief-panel');if(bp)bp.addEventListener('focusin',function(){if(parseFloat(getComputedStyle(bp).opacity)>=.99)return;var e=st.offsetHeight-stableVH();if(e<=0)return;scrollTo({top:st.getBoundingClientRect().top+scrollY+e*.6,behavior:'auto'});upd()});
  /* brief form submit is handled by assets/site-api.js (POST to admin API, mailto fallback) */
  whenIdle(function(){if(!initSolar())initFigure()})}

/* ---------- Hero figure: lightweight 2D take on the original pulse shader ---------- */
function initFigure(){var cv=$('.pulse-shader');if(!cv)return;var x=cv.getContext('2d');if(!x)return;var ptr={x:.5,y:.5,e:0},pulse=0,vis=true,dirty=true;
  function redraw(){dirty=true;Loop.go()}
  cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect();ptr.x=(e.clientX-r.left)/r.width;ptr.y=(e.clientY-r.top)/r.height;ptr.e=1});
  cv.addEventListener('pointerdown',function(){pulse=1;redraw()});
  window.addEventListener('imtrtd-accent',function(){pulse=1;redraw()});fold.on=redraw;
  if(window.ResizeObserver)new ResizeObserver(redraw).observe(cv);
  new IntersectionObserver(function(en){vis=en[0].isIntersecting;if(vis)Loop.go()}).observe(cv);
  function draw(t,fr){var dpr=dprCap(),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);if(!w||!h)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    var s=t*.001,c=rgb(signal()).join(','),R=Math.min(w,h)*.34*(1-fold.v*.25),cx=w*(.5+(ptr.x-.5)*.08),dk2=innerWidth>=1024,hs=dk2?heroSpace():0;if(dk2){R=Math.min(R,hs.s*.36*dpr);cx=(hs.c-cv.getBoundingClientRect().left)*dpr+(ptr.x-.5)*R*.2}var cy=h*(.5+(ptr.y-.5)*.08);
    if(reduce.matches){s=4;pulse=0;ptr.e=0}ptr.e*=Math.pow(.96,fr);pulse*=Math.pow(.93,fr);x.clearRect(0,0,w,h);
    var g=x.createRadialGradient(cx-R*.25,cy-R*.3,R*.05,cx,cy,R*1.05);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.22,'rgba('+c+',.9)');g.addColorStop(.6,'rgba(40,20,80,.9)');g.addColorStop(1,'rgba(10,10,15,0)');
    x.fillStyle=g;x.beginPath();x.arc(cx,cy,R*(1+Math.sin(s*1.85)*.03+pulse*.08),0,7);x.fill();
    x.lineWidth=dpr;for(var i=0;i<3;i++){var ph=((s/3.4)+i/3)%1;x.strokeStyle='rgba('+c+','+(.5*(1-ph))+')';x.beginPath();x.arc(cx,cy,R*(1+ph*.7),0,7);x.stroke()}
    x.strokeStyle='rgba('+c+',.35)';for(i=0;i<14;i++){var yy=cy+(i-6.5)*R*.13,k=Math.sqrt(Math.max(0,1-Math.pow((yy-cy)/R,2)))*R;var wob=Math.sin(s*2+i*.6)*(4+ptr.e*10+pulse*14)*dpr;x.beginPath();x.moveTo(cx-k,yy+wob);x.quadraticCurveTo(cx,yy-wob*1.5,cx+k,yy+wob);x.stroke()}}
  Loop.add({iv:1000/30,want:function(){return vis&&(dirty||!reduce.matches)},run:function(t,fr){dirty=false;draw(t,fr);shown(cv)}})}

/* ---------- Hero: WebGL solar system (vanilla, one fragment shader, analytic sphere impostors) ---------- */
var SOLAR_FS=[
'#ifdef GL_FRAGMENT_PRECISION_HIGH',
'precision highp float;',
'#else',
'precision mediump float;',
'#endif',
'uniform vec2 R;uniform float T,P,F;uniform vec3 A;uniform vec2 M;',
'uniform vec4 S[7];uniform vec2 O[6];uniform vec2 C0;uniform float K;uniform float B;uniform float D;uniform float Y;uniform float SC;',
'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}',
'float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
' return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
/* band-limited fbm: octaves fade out once their feature size drops under ~3 px (px = sphere radius in pixels) */
'float fbm(vec3 p,float base,float px){float v=0.,a=.5,f=base,tot=0.;for(int i=0;i<5;i++){float w=clamp(px/(f*3.)-1.,0.,1.);v+=a*w*n3(p*f);tot+=a*w;p+=vec3(1.7,9.2,3.1);f*=2.;a*=.5;}return tot>0.?v/tot:.5;}',
'vec3 rotY(vec3 n,float a){float c=cos(a),s=sin(a);return vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);}',
'vec3 pal(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}',
'vec3 hotc(){return mix(A,vec3(1.),.45);}',
'vec3 shade(int id,vec3 n,vec3 L,float px,float t){',
' float nl=dot(n,L),lam=smoothstep(-.2,.75,nl),rim=pow(1.-n.z,2.5);vec3 hot=hotc();',
' if(id==0){vec3 q=rotY(n,t*.05);float w=fbm(q+vec3(0.,t*.03,0.),2.,px);float pl=fbm(q+w*.9+vec3(t*.02),3.,px);',
'  vec3 c=mix(A*.55,hot,smoothstep(.35,.7,pl));c=mix(c,vec3(1.,.98,.94),smoothstep(.62,.85,pl));float limb=.65+.35*pow(n.z,.5);return c*limb*(1.15+P*.5)+rim*hot*.6;}',
' if(id==1){vec3 q=rotY(n,t*.35);float lon=atan(q.x,q.z),lat=asin(clamp(q.y,-1.,1.));', /* soft posterised "low-poly" planet + AA graticule */
'  float steps=4.,lv=lam*steps;lv=(floor(lv)+smoothstep(.35,.65,fract(lv)))/steps;',
'  float lw=1.2/px;float gl1=1.-smoothstep(0.,lw*6.,abs(sin(lat*6.))),gl2=1.-smoothstep(0.,lw*6.,abs(sin(lon*5.))*max(cos(lat),.15));',
'  vec3 base=mix(vec3(.07,.06,.11),mix(A,vec3(.9),.15),lv);return base+max(gl1,gl2)*A*(.25+.55*lam)+rim*A*.35*lam;}',
' if(id==2){vec3 q=rotY(n,t*.18);float warp=fbm(q*vec3(1.,.3,1.)+vec3(t*.01,0.,0.),2.,px)-.5;float lat=q.y+warp*.18;', /* gas giant */
'  float b=.5+.5*sin(lat*14.),b2=.5+.5*sin(lat*33.+warp*4.);float fine=clamp(px/40.,0.,1.);',
'  vec3 c=mix(vec3(.93,.85,.76),mix(A,vec3(.95,.7,.55),.25),b);c=mix(c,vec3(.32,.18,.38),b2*.3*fine);',
'  vec2 sp=vec2(atan(q.x,q.z)-1.,q.y+.32)*vec2(.55,1.4);c=mix(c,mix(hot,vec3(1.,.6,.5),.3),smoothstep(.2,.1,length(sp))*.85);',
'  return c*(.08+lam*1.)+rim*mix(A,vec3(1.),.3)*.45*smoothstep(-.3,.4,nl);}',
' if(id==3){float fr=pow(1.-n.z,3.);vec3 H=normalize(L+vec3(0,0,1));float sp=pow(max(dot(n,H),0.),80.);', /* glass */
'  vec3 rd=refract(vec3(0,0,-1),n,.75);float inner=fbm(rd*1.5+vec3(t*.05),2.,px);',
'  vec3 body=vec3(.02,.02,.05)+A*.35*smoothstep(.35,.8,inner)*(1.-fr);float env=.5+.5*n.y;',
'  return body+mix(A*.8,vec3(1.),.35+.3*env)*fr*1.2+sp*1.4+A*.15*lam;}',
' if(id==4){vec3 q=rotY(n,t*.2);float fr=1.-n.z;float film=fr*1.4+fbm(q,1.5,px)*.5+t*.03;', /* iridescent thin film */
'  vec3 c=mix(pal(film),A,.25);return c*(.25+.85*lam)+pow(fr,3.)*vec3(.9)+pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),40.)*.6;}',
' if(id==5){vec3 q=rotY(n,t*.1);float st=fbm(q*vec3(1.,4.,1.),1.5,px);vec3 c=mix(vec3(.58,.54,.64),mix(A,vec3(.8),.3),st);return c*(.06+lam)+rim*A*.5*lam;}', /* ringed */
' vec3 q=rotY(n,t*.3);float cr=fbm(q,3.,px);float pits=smoothstep(.55,.65,n3(q*7.))*clamp(px/25.,0.,1.);vec3 c=vec3(.62,.62,.68)*(.65+cr*.5)-pits*.18;return c*(.03+lam)+rim*A*.2;', /* moon */
'}',
/* day / night: the side facing away from the sun goes dark; a warm twilight band sits on the terminator;
   two planets show city lights (accent) on their night side, turning with the planet */
'vec3 dn(int id,vec3 c,vec3 n,vec3 L,float px,float t){float nl=dot(n,L);float day=smoothstep(-.06,.24,nl);',
' float lights=0.;if(id==1||id==4){vec3 q=rotY(n,t*(id==1?.35:.2));float g=n3(q*13.)*.65+n3(q*31.)*.35;lights=smoothstep(.6,.72,g)*clamp(px/16.,0.,1.)*(1.-day);}',
' vec3 night=c*.1+mix(A,vec3(1.,.85,.6),.35)*lights*1.1;float tw=exp(-nl*nl/.0045)*.5;',
/* back-lit atmosphere: a planet between us and the sun keeps a lit crescent on the sun side of its rim */
' float rim=pow(1.-n.z,1.7)*smoothstep(-.75,.1,nl)*(1.-day*.6);',
' return mix(night,c,day)+mix(A,vec3(1.,.55,.35),.55)*tw*.32+mix(A,vec3(1.),.35)*rim*1.35;}',
'void main(){vec2 fc=gl_FragCoord.xy;float u=.5*min(R.x,R.y);vec2 p=(fc-.5*R)/u;float pxu=1./u;float t=mod(T,600.);',
' vec3 col=vec3(0.);float a=0.;float zbest=1e9;vec3 hot=hotc();vec3 of=vec3(0.);float ofa=0.;int ib=-1;',
' if(D>.5){vec2 q=p-C0;float neb=exp(-dot(q,q)*1.9)*.085+exp(-dot(q*vec2(.95,2.2),q*vec2(.95,2.2))*1.4)*.045;col+=mix(A,vec3(.48,.36,1.),.35)*neb;}',
' vec4 rs=S[5];vec2 rd=(p-rs.xy)/vec2(rs.w,rs.w*K*1.3);float rr=length(rd);float raa=pxu/rs.w*1.5;',
' float ring=smoothstep(1.4-raa,1.4+raa,rr)*(1.-smoothstep(2.25-raa,2.25+raa,rr));',
' ring*=.45+.35*sin(rr*16.)+.2*sin(rr*41.)*clamp(rs.w/pxu/50.,0.,1.);ring*=1.-.55*smoothstep(1.75,1.85,rr)*(1.-smoothstep(1.9,2.,rr));',
' bool ringFront=rd.y*Y<0.;',
' vec3 sun3=vec3(S[0].x,S[0].y,S[0].z);',
' for(int i=0;i<7;i++){vec4 s=S[i];vec2 d=(p-s.xy)/s.w;float r=length(d);float aa=1.5*pxu/s.w;',
'  if(i>0&&r>1.35+aa)continue;float px=s.w*u;', /* far from this planet: no halo, no surface -> skip the lighting maths */
'  vec2 wp=vec2((s.x-sun3.x)/SC,s.z);vec3 Ld=normalize(vec3(-wp.x,-Y*wp.y*K,wp.y*sqrt(max(1.-K*K,0.)))+vec3(0.,0.,.0001));',
'  if(i==0&&r>1.&&r<8.){float ang=atan(d.y,d.x);float cn=n3(vec3(cos(ang)*1.6,sin(ang)*1.6,t*.15));float cg=exp(-(r-1.)*(2.4-cn*.6-B*.5))*1.2*(1.+B*.5);',
'   col+=hot*cg*(.85+P);a=max(a,min(cg,1.)*.9);}',
'  else if(r>1.&&r<1.35&&s.z<zbest+.0){float lit=clamp(dot(normalize(vec3(d,0.)),Ld)*.5+.5,0.,1.);float halo=exp(-(r-1.)*(14.-B*4.))*(.35+B*.3)*lit;col+=mix(A,vec3(1.),.3)*halo;a=max(a,halo);}',
'  if(r<1.+aa&&s.z<zbest){float dd=min(dot(d,d),1.);vec3 n=vec3(d,sqrt(1.-dd));',
'   float edge=1.-smoothstep(1.-aa,1.+aa,r);vec3 c=shade(i,n,Ld,px,t);if(i>0)c=dn(i,c,n,Ld,px,t);col=mix(col,c,edge);a=max(a,edge);if(edge>.5){zbest=s.z;ib=i;}}',
' }',
' for(int i=0;i<6;i++){vec2 o=O[i];if(o.x<=0.)continue;vec2 d=p-C0;vec2 e=d/vec2(o.x,o.x*K);float r=length(e);',
'  float dist=abs(r-1.)*o.x*K;if(dist>pxu*12.)continue;float ang=atan(e.y,e.x);float lag=mod(o.y-ang,6.2832);float trail=exp(-lag*1.3);',
'  float wdt=pxu*(.5+trail*.75);float line=exp(-dist*dist/(wdt*wdt))*(.16+trail*.85*(1.+B*.6));vec3 lc=mix(A,vec3(1.),trail*.35)*line;',
'  float lz=e.y*Y*o.x/SC;if(lz<zbest){col+=lc;a+=line*.6;}}', /* depth-tested: far half hides behind sun/planets, near half passes in front */
' bool ringVis=ib==5?ringFront:(ringFront?rs.z-.02<zbest:rs.z+.02<zbest);',
' if(ring>0.&&ringVis&&(ib!=5||ringFront)){col+=mix(A,vec3(1.),.45)*ring*.55;a=max(a,ring*.6);}',
' if(D>.5){vec2 uv=fc/R;float vg=smoothstep(0.,.22,uv.x)*smoothstep(1.,.86,uv.x)*smoothstep(0.,.16,uv.y)*smoothstep(1.,.84,uv.y);col*=vg;a*=vg;}',
' a=clamp(a,0.,1.);gl_FragColor=vec4(min(col,vec3(1.)),a);}'
].join('\n');
function initSolar(){var cv=$('.pulse-shader');if(!cv)return false;var gl,soft=false;
  /* antialias off: the shader already smooths every edge itself (smoothstep over 1.5 px), MSAA only adds fill cost.
     failIfMajorPerformanceCaveat: a null context here means a software rasteriser (no GPU) */
  var ca={premultipliedAlpha:true,antialias:false,alpha:true,powerPreference:'low-power'};
  try{gl=cv.getContext('webgl',Object.assign({failIfMajorPerformanceCaveat:true},ca));if(!gl){soft=true;gl=cv.getContext('webgl',ca)||cv.getContext('experimental-webgl',ca)}}catch(e){}
  if(!gl)return false;
  try{var rn=String(gl.getParameter(gl.RENDERER));if(/^webkit/i.test(rn)){var ri=gl.getExtension('WEBGL_debug_renderer_info');if(ri)rn=String(gl.getParameter(ri.UNMASKED_RENDERER_WEBGL))}
    if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn))soft=true}catch(e){}
  /* compile two frames later: the new canvas is presented once, and that present would otherwise wait for the compile */
  requestAnimationFrame(function(){requestAnimationFrame(function(){if(!setup()){cv.dataset.fallback='1';shown(cv)}})});cv.dataset.webgl='1';return true;
  function setup(){
  function sh(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}return s}
  var vs=sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'),fs=sh(gl.FRAGMENT_SHADER,SOLAR_FS);if(!vs||!fs)return false;
  function prog(v,f){var q=gl.createProgram();gl.attachShader(q,v);gl.attachShader(q,f);gl.bindAttribLocation(q,0,'p');gl.linkProgram(q);return gl.getProgramParameter(q,gl.LINK_STATUS)?q:null}
  var pr=prog(vs,fs);if(!pr)return false;gl.useProgram(pr);
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.disable(gl.BLEND);
  var U={};['R','T','P','F','A','M','S','O','C0','K','B','D','Y','SC'].forEach(function(k){U[k]=gl.getUniformLocation(pr,k)});
  // planets: id, orbit a, radius, speed, phase  (id5 ringed, id6 moon of gas giant id2)
  var PL=[[1,.4,.082,0,0],[2,.6,.162,0,2.1],[3,.78,.105,0,4.2],[4,.93,.094,0,1.0],[5,1.1,.115,0,3.3]];
  /* orbital speed by Kepler's third law (period ~ a^1.5): inner planets visibly overtake outer ones; ORBIT sets the overall pace */
  var ORBIT=.5;PL.forEach(function(q){q[3]=ORBIT*Math.pow(PL[0][1]/q[1],1.5)});var beatS=0,ampS=0;
  var ptr={x:0,y:0,tx:0,ty:0},pulse=0,vis=true,dirty=true,acc=rgb(signal()),t0=performance.now();
  /* static frame (no animation loop) with reduced motion, or when WebGL runs on the CPU: every frame of this shader
     would then cost hundreds of ms of main-thread time. The frame is redrawn only on resize / scroll / accent changes. */
  function still(){return soft||reduce.matches}
  var T_STILL=4.2,BAND_PX=small.matches?1.2e4:3e4,BAND_MS=3;
  /* software path: presenting a WebGL frame makes the compositor read the canvas back and wait (ReadPixels) until the
     CPU rasteriser has finished the whole shader - that wait was the ~0.3-0.75 s main-thread task (x4 under Lighthouse's
     mobile CPU throttling = ~1.2 s). So the still frame is rendered offscreen in horizontal bands, one band (~12k px on phones, ~30k px otherwise) per 40 ms;
     a 1-pixel readPixels makes each band rasterise on its own (a few ms) instead of all at once on present (ANGLE keeps
     the render pass open otherwise, and finish() is only a flush in Chrome); a 1-pixel warm-up draw first lets the one-off shader compile finish in the background, and the canvas is only resized at the final copy (a resize forces a present, which would wait for it). Then one cheap copy
     to the canvas. Same image, no long task. */
  var fb=null,tex=null,bp=null,band=0,bw=0,bh=0,tw=0,th=0,warm=false,px1=new Uint8Array(4);
  if(soft){var bvs=sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}'),
      bfs=sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform sampler2D X;varying vec2 v;void main(){gl_FragColor=texture2D(X,v);}');
    bp=bvs&&bfs?prog(bvs,bfs):null;if(bp){tex=gl.createTexture();fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);
      ['TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER'].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,gl[k],gl.NEAREST)});
      ['TEXTURE_WRAP_S','TEXTURE_WRAP_T'].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,gl[k],gl.CLAMP_TO_EDGE)})}}
  function banded(){return !!bp&&still()}
  function redraw(){dirty=true;Loop.go()}
  /* desktop (>=1024px): camera above the plane (far side up, planets pass behind/in front of the sun), steeper tilt, nebula glow, near orbit arcs over the sun */
  var desk=window.matchMedia('(min-width:1024px)');var MOY=-.2;if(desk.addEventListener)desk.addEventListener('change',redraw);
  var lw=0,lh=0;if(window.ResizeObserver)new ResizeObserver(function(){if(cv.clientWidth!==lw||cv.clientHeight!==lh)redraw()}).observe(cv);
  window.addEventListener('imtrtd-accent',function(){acc=rgb(signal());pulse=1;redraw()});
  fold.on=function(){if(still())redraw()};
  cv.addEventListener('pointermove',function(e){var r=cv.getBoundingClientRect();ptr.tx=(e.clientX-r.left)/r.width-.5;ptr.ty=(e.clientY-r.top)/r.height-.5});
  cv.addEventListener('pointerleave',function(){ptr.tx=ptr.ty=0});
  cv.addEventListener('pointerdown',function(){pulse=1});
  new IntersectionObserver(function(en){vis=en[0].isIntersecting;if(vis)Loop.go()}).observe(cv);
  if(reduce.addEventListener)reduce.addEventListener('change',redraw);
  function prep(t,fr){var st=still(),dpr=dprCap(),cw=lw=cv.clientWidth,ch=lh=cv.clientHeight,bud=small.matches||soft?1e6:1.6e6;
    if(cw*ch*dpr*dpr>bud)dpr=Math.max(Math.min(1,dpr),Math.sqrt(bud/(cw*ch)));
    var w=Math.round(cw*dpr),h=Math.round(ch*dpr);if(!w||!h)return false;tw=w;th=h;if(!banded()&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);
    /* easing is scaled by elapsed frames (fr), so the 30 fps cap keeps the same speed as the old 60 fps loop */
    var dk=desk.matches,ys=1,T=st?T_STILL:(t-t0)/1000;
    if(st){ptr.x=ptr.y=0;pulse=0}else{ptr.x+=(ptr.tx-ptr.x)*(1-Math.pow(.94,fr));ptr.y+=(ptr.ty-ptr.y)*(1-Math.pow(.94,fr));pulse*=Math.pow(.94,fr)}
    var K=(dk?.5:.47)+ptr.y*(dk?.08:.1),uu=.5*Math.min(w,h),oa=dk?.1:0,sr=dk?.34:.28,fit=dk?Math.min(heroSpace().s*(1-fold.v*.3)*dpr*.5/1.62*1.36,(h*.5)/(K*1.2+.3))/uu:Math.min(Math.min(cw*.45,252)*dpr,(h*.5)/(K*1.1+.42))/uu;
    var lv=Audio_.on&&!st?Audio_.levels():{beat:0,amp:0},rm=reduce.matches?.4:1;
    beatS+=((lv.beat)-beatS)*(1-Math.pow(1-(lv.beat>beatS?.6:.18),fr));ampS+=(lv.amp-ampS)*(1-Math.pow(1-(lv.amp>ampS?.25:.06),fr));
    var B=(beatS*.75+ampS*.45)*rm+(Audio_.on?0:(.5+.5*Math.sin(T*1.1))*.12*rm);
    var ox=0;if(dk){var br=cv.getBoundingClientRect();ox=((heroSpace().c+innerWidth*fold.v*.07-br.left)*dpr-w*.5)/uu}
    var sc=fit*(1+pulse*.04),cx=ox+ptr.x*.12,cy=-ptr.y*.06+(dk?0:MOY),bs=1+B*.035;
    var S=[cx,cy,0,sr*sc*(1+pulse*.15)*bs],O=[],pos={};
    // orbit angle in ellipse-normalized space: angle of (x,-z) since e=d/(a,aK)
    PL.forEach(function(q){var qa=q[1]+oa*(1-q[1]*.35),th=q[4]+T*q[3],x=Math.cos(th)*qa,z=Math.sin(th)*qa,persp=1-z*.18;pos[q[0]]=[cx+x*sc,cy+ys*z*K*sc,z,q[2]*sc*persp*(1+B*.02)];S.push.apply(S,pos[q[0]]);O.push(qa*sc,Math.atan2(ys*Math.sin(th),Math.cos(th)))});O.push(0,0);
    var g=pos[2],mt=T*1.1,m=[g[0]+Math.cos(mt)*g[3]*1.9,g[1]+ys*Math.sin(mt)*g[3]*1.9*K,g[2]+Math.sin(mt)*.05,.04*sc];S.push.apply(S,m);
    gl.useProgram(pr);
    gl.uniform2f(U.R,w,h);gl.uniform1f(U.T,T*.75);gl.uniform1f(U.P,pulse);gl.uniform1f(U.F,fold.v);gl.uniform3f(U.A,acc[0]/255,acc[1]/255,acc[2]/255);gl.uniform2f(U.M,ptr.x,ptr.y);
    gl.uniform4fv(U.S,S);gl.uniform2fv(U.O,O);gl.uniform2f(U.C0,cx,cy);gl.uniform1f(U.K,K);gl.uniform1f(U.B,B);gl.uniform1f(U.D,dk?1:0);gl.uniform1f(U.Y,ys);gl.uniform1f(U.SC,sc);return true}
  function draw(t,fr){if(!prep(t,fr))return;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);shown(cv)}
  /* band = next row to render (0 = no pass in flight); rows per band follow BAND_PX, which adapts to the measured band time */
  function drawBand(){var w=tw,h=th,y0=band,y1=Math.min(h,y0+Math.max(1,Math.round(BAND_PX/w)));
    if(!warm){y1=y0+1}
    if(band===0&&(bw!==w||bh!==h)){bw=w;bh=h;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(pr);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,y0,w,y1-y0);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
    if(!warm){warm=true;dirty=true;gl.flush();return 300}var b0=performance.now();gl.readPixels(0,y0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px1);
    /* adaptive band size: aim for ~3 ms of GPU wait per band, so the whole rAF task (starfield + band) stays well under the 50 ms long-task line even at 4x CPU slowdown */
    var bt=performance.now()-b0;if(bt>.5)BAND_PX=Math.max(2e3,Math.min(6e4,BAND_PX*Math.max(.5,Math.min(1.5,BAND_MS/bt))));
    band=y1;if(band<h)return 0;band=0;gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);gl.useProgram(bp);gl.bindTexture(gl.TEXTURE_2D,tex);gl.drawArrays(gl.TRIANGLES,0,3);shown(cv);return 0}
  /* 30 fps while animating; a still frame is redrawn only when something changed (banded on the software path) */
  var job={iv:1000/30,want:function(){return vis&&(dirty||band>0||!still())},run:function(t,fr){
    if(banded()){job.iv=24;
      /* a pass in flight is finished and shown first; changes made meanwhile start the next pass (no restarts while scrolling) */
      if(band===0&&dirty){dirty=false;if(!prep(t,fr))return}job.last+=drawBand();return}
    job.iv=1000/30;band=0;dirty=false;draw(t,fr)}};
  Loop.add(job);if(soft)cv.dataset.soft='1';return true}}

/* ---------- Project preview frames: "Opening …" label fades on load ---------- */
function initFrames(){$$('iframe.preview-frame').forEach(function(f){var lbl=f.parentNode.querySelector('.opening-label');function done(){f.classList.add('is-loaded');if(lbl)lbl.classList.add('is-hidden')}f.addEventListener('load',done);try{if(f.contentDocument&&f.contentDocument.readyState==='complete'&&f.contentDocument.body&&f.contentDocument.body.childNodes.length)done()}catch(e){done()}setTimeout(done,2500)})}

function boot(){initSwitcher();initSound();initCosmos();initHero();initFrames()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
