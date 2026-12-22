/* v260 Wonderland Plus (2026-12-22, owner: "make it more fun and advanced").
   For the 9 classic Wonderland games (stars, shapes, letters, words, space, ocean, dino, paint, music):
   - 3 levels in every game, each harder than the last and with something new
     (numbered and moving stars, moving butterflies, small letters, picture words, end and middle sounds,
      counting moons, take-away and missing numbers, swimming fish, fruit colours, colour mixing,
      copy-the-plan towers, more fossil pairs, longer and faster tunes).
   - Fun layer: sparkle bursts and a Pip hop on every right answer, a wobble on a wrong one,
     "in a row" streaks, a level-up card with a fanfare, confetti at the end.
   - Level 1 is free; levels 2 and 3 need a plan (same rule as the rest of the site).
   Loads after worlds.js and before bridge.js. The unicorn games (unicorn/u2-*) are not touched. */
(function(){
'use strict';
var CLASSIC = ['stars','letters','words','space','ocean','paint','shapes','dino','music'];
var P = null; try{ if(window.parent!==window && window.parent.__v210) P = window.parent.__v210; }catch(e){}
var QS = location.search;
function paidNow(){ try{ if(P && P.paid) return !!P.paid(); }catch(e){} return !/[?&]free=1/.test(QS); }
var PL = {id:null, level:1};
var MAX = {}; try{ MAX = JSON.parse(localStorage.getItem('ffk-wl-plus')||'{}')||{}; }catch(e){ MAX = {}; }
function saveMax(k, l){ if((MAX[k]||1) < l){ MAX[k] = l; try{ localStorage.setItem('ffk-wl-plus', JSON.stringify(MAX)); }catch(e){} } }
var m0 = /[?&]lvl=([123])/.exec(QS); if(m0 && paidNow()) PL.level = +m0[1];
function isC(s){ return s && !s.preview && CLASSIC.indexOf(s.kind)>=0 && s.level; }
function A(){ return progress.age==='2-3' ? 0 : progress.age==='6-8' ? 2 : 1; }
function D(s){ return Math.min(4, A() + (s.level||1) - 1); }
function rint(a,b){ return a + Math.floor(Math.random()*(b-a+1)); }
function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
function reduced(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }

/* ---------- little sounds ---------- */
function ctx(){ try{ soundContext = soundContext || new (window.AudioContext||window.webkitAudioContext)(); soundContext.resume(); return soundContext; }catch(e){ return null; } }
function tone(f, at, dur, type, vol){ if(!progress.sound) return; var c = ctx(); if(!c) return; try{ var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (at||0);
  o.type = type||'triangle'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol||.12, t); g.gain.exponentialRampToValueAtTime(.001, t + (dur||.25));
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + (dur||.25) + .02); }catch(e){} }
function sparkleSound(){ tone(1046, 0, .14, 'sine', .07); tone(1318, .06, .14, 'sine', .07); tone(1568, .12, .2, 'sine', .07); }
function boop(){ tone(330, 0, .14, 'triangle', .08); tone(247, .1, .2, 'triangle', .08); }
function fanfare(){ [523, 659, 784, 1046].forEach(function(f, i){ tone(f, i*.12, .26, 'triangle', .11); }); tone(1046, .5, .5, 'sine', .08); tone(1318, .5, .5, 'sine', .06); }

/* ---------- DOM bits: level pill, picture bubble, level-up card, confetti ---------- */
var css = document.createElement('style');
css.textContent =
 '.plus-pill{display:flex;align-items:center;gap:6px;background:#fff;border:2px solid #E6DCFF;border-radius:999px;padding:5px 10px 5px 12px;font:900 14px/1 var(--display);color:#4B3A8C;box-shadow:0 3px 0 #E0D4FF;white-space:nowrap}'+
 '.plus-pill[hidden]{display:none}'+
 '.plus-pill button{width:26px;height:26px;border-radius:50%;border:0;padding:0;font:900 13px/26px var(--display);background:#EEE8FF;color:#9A8CC8;cursor:default}'+
 '.plus-pill button.on{background:linear-gradient(180deg,#FFE680,#FFC83A);color:#6B4A00;box-shadow:0 2px 0 #D9A21A}'+
 '.plus-pill button.can{cursor:pointer;color:#4B3A8C}'+
 '.plus-pill button.lock{font-size:11px}'+
 '.plus-pic{position:absolute;right:14px;bottom:86px;width:92px;height:92px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:54px;line-height:1;box-shadow:0 5px 0 rgba(122,79,208,.2),0 10px 24px rgba(60,40,120,.22);border:4px solid #fff;z-index:3;animation:plusBob 2.4s ease-in-out infinite}'+
 '.plus-pic[hidden]{display:none}'+
 '@keyframes plusBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}'+
 '.plus-lv{position:absolute;inset:0;display:grid;place-items:center;background:rgba(59,44,122,.38);z-index:20;padding:16px}'+
 '.plus-lv[hidden]{display:none}'+
 '.plus-lv-card{max-width:420px;width:100%;text-align:center;border-radius:32px;border:4px solid #fff;background:linear-gradient(180deg,#FFFFFF,#FFF6D8);box-shadow:0 12px 0 rgba(91,61,168,.25);padding:22px 22px 20px;animation:plusPop .45s cubic-bezier(.3,1.6,.5,1)}'+
 '.plus-lv-card .st{font-size:46px;letter-spacing:4px}'+
 '.plus-lv-card h2{margin:6px 0 4px;font:900 34px/1.05 var(--display);color:#E8771F}'+
 '.plus-lv-card p{margin:0 0 14px;font:600 16px/1.4 var(--body);color:#5F5A86}'+
 '.plus-lv-card .bar{height:12px;border-radius:99px;background:#F1E7C8;overflow:hidden;margin:0 20px 16px}'+
 '.plus-lv-card .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#FFC83A,#FF8A3D);transition:width 2.6s linear}'+
 '@keyframes plusPop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}'+
 '.plus-conf{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:30}'+
 '.plus-conf i{position:absolute;top:-20px;width:10px;height:14px;border-radius:3px;animation:plusFall 2.4s cubic-bezier(.2,.6,.4,1) forwards}'+
 '@keyframes plusFall{0%{transform:translate3d(0,0,0) rotate(0)}100%{transform:translate3d(var(--dx),110vh,0) rotate(var(--r))}}'+
 '.plus-more{margin:2px 0 12px;padding:10px 12px;border-radius:18px;background:#FFF4D6;font:700 15px/1.35 var(--body);color:#6B4A00}'+
 '.plus-more[hidden]{display:none}'+
 '.wl-embed .action.unlock{background:linear-gradient(180deg,#FFE680,#FFC83A);color:#6B4A00;box-shadow:0 5px 0 #D9A21A}'+
 '.plus-streak{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font:900 clamp(28px,5vw,46px)/1 var(--display);color:#FF7A1A;text-shadow:0 3px 0 #fff,0 -3px 0 #fff,3px 0 0 #fff,-3px 0 0 #fff,0 8px 16px rgba(120,60,0,.3);pointer-events:none;z-index:15;animation:plusStreak 1.3s ease-out forwards}'+
 '@keyframes plusStreak{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}20%{transform:translate(-50%,-50%) scale(1.15);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-90%) scale(1);opacity:0}}'+
 '@media(max-width:620px){.plus-pic{width:70px;height:70px;font-size:40px;bottom:78px}.plus-lv-card h2{font-size:28px}}'+
 '@media(prefers-reduced-motion:reduce){.plus-pic,.plus-lv-card,.plus-streak{animation:none}}';
document.head.appendChild(css);
var stage = $('stage'), header = document.querySelector('.game-header');
var pill = document.createElement('div'); pill.className = 'plus-pill'; pill.id = 'lvPill'; pill.hidden = true;
var score = document.querySelector('.game-score'); if(header && score) header.insertBefore(pill, score);
var pic = document.createElement('div'); pic.className = 'plus-pic'; pic.id = 'plusPic'; pic.hidden = true; pic.setAttribute('aria-hidden', 'true'); stage.appendChild(pic);
var lv = document.createElement('div'); lv.className = 'plus-lv'; lv.id = 'lvUp'; lv.hidden = true;
lv.innerHTML = '<div class="plus-lv-card" role="dialog" aria-live="polite"><div class="st" id="lvStars">⭐</div><h2 id="lvTitle">Level 1 done!</h2><p id="lvText">Get ready for level 2.</p><div class="bar"><i id="lvBar"></i></div><button class="action gold" id="lvGo" type="button">Go to level 2 ▶</button></div>';
stage.appendChild(lv);
var fc = document.querySelector('.finish-card'), more = document.createElement('div'); more.className = 'plus-more'; more.id = 'plusMore'; more.hidden = true;
var unlockBtn = document.createElement('button'); unlockBtn.className = 'action unlock'; unlockBtn.type = 'button'; unlockBtn.id = 'plusUnlock'; unlockBtn.hidden = true; unlockBtn.textContent = '🔓 Unlock levels 2 and 3';
if(fc){ var ft = $('finishText'); fc.insertBefore(more, ft ? ft.nextSibling : null); var nb = $('nextGame'); fc.insertBefore(unlockBtn, nb || null); }
unlockBtn.addEventListener('click', function(){ try{ if(P && P.unlock) P.unlock(gameOpenID); }catch(e){} });

function confetti(n){ if(reduced()) return; var box = document.createElement('div'); box.className = 'plus-conf'; var cs = ['#FF5E8A','#FFC83A','#3DBE3F','#16A0EE','#9A55EE','#FF8A3D'];
  for(var i=0;i<(n||60);i++){ var c = document.createElement('i'); c.style.left = (Math.random()*100)+'%'; c.style.background = cs[i%cs.length];
    c.style.setProperty('--dx', (Math.random()*160-80)+'px'); c.style.setProperty('--r', (Math.random()*900-450)+'deg'); c.style.animationDelay = (Math.random()*.5)+'s'; box.appendChild(c); }
  stage.appendChild(box); setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 3200); }
function streakPop(t){ var e = document.createElement('div'); e.className = 'plus-streak'; e.textContent = t; stage.appendChild(e); setTimeout(function(){ if(e.parentNode) e.parentNode.removeChild(e); }, 1400); }

function drawPill(s){
  if(!isC(s)){ pill.hidden = true; return; }
  var paid = paidNow(), mx = Math.max(MAX[s.kind]||1, s.level), h = '<span>Level</span>';
  for(var i=1;i<=3;i++){ var can = paid && i<=mx && i!==s.level, lock = !paid && i>1;
    h += '<button type="button" data-plv="'+i+'" class="'+(i===s.level?'on ':'')+(can?'can ':'')+(lock?'lock':'')+'" aria-label="Level '+i+(lock?' (needs a plan)':'')+'"'+(i===s.level?' aria-current="step"':'')+'>'+(lock?'🔒':i)+'</button>'; }
  pill.innerHTML = h; pill.hidden = false;
}
pill.addEventListener('click', function(e){ var b = e.target.closest('[data-plv]'); if(!b || !current) return; var n = +b.getAttribute('data-plv');
  if(!paidNow() && n>1){ try{ if(P && P.unlock) P.unlock(gameOpenID); }catch(_){} return; }
  if(b.classList.contains('can')){ PL.level = n; startGame(gameOpenID); } });

/* ---------- 3D fun: sparkle bursts, wobble, hop, wandering things (run just before each frame is drawn) ---------- */
var FX = [], LAST = null, PGEO = null, PMATS = null, lastT = 0;
function pmats(){ if(!PMATS) PMATS = [0xFFD430,0xFF6BA7,0x45D1AA,0x44B9FA,0xFFFFFF,0xB98BFF].map(function(c){ return new T.MeshBasicMaterial({color:c}); }); return PMATS; }
function burst(s, pos){
  if(!pos || reduced()) return; PGEO = PGEO || new T.OctahedronGeometry(.13, 0); var ms = pmats();
  for(var i=0;i<18;i++){ var m = new T.Mesh(PGEO, ms[i%ms.length]); m.position.set(pos.x, pos.y + .9, pos.z); s.scene.add(m);
    var a = Math.random()*Math.PI*2, sp = 2.5 + Math.random()*3.2;
    FX.push({type:'p', o:m, s:s, t:0, life:.85 + Math.random()*.3, v:new T.Vector3(Math.cos(a)*sp, 3.5 + Math.random()*3.5, Math.sin(a)*sp)}); }
}
function hop(s){ if(s.pip) FX.push({type:'hop', o:s.pip, s:s, t:0, life:.55}); }
function pulse(o, s){ if(o) FX.push({type:'pulse', o:o, s:s, t:0, life:.4, k:o.scale.x}); }
function wobble(o, s){ if(o) FX.push({type:'wob', o:o, s:s, t:0, life:.5, rz:o.rotation.z}); }
function fxTick(){
  var s = current, now = performance.now(), dt = Math.min(.05, lastT ? (now - lastT)/1000 : 0); lastT = now;
  if(!s || !s.level) return;
  var tt = s.time || 0;
  /* wandering butterflies, fish, litter and stars */
  (s.wand||[]).forEach(function(o){ var w = o.userData.wander; if(!w || !o.parent) return;
    var px = o.position.x; o.position.x = w.hx + Math.sin(tt*w.sp + w.ph)*w.amp; o.position.z = w.hz + Math.cos(tt*w.sp*.8 + w.ph)*w.amp*(w.zf||.35);
    if(w.fish){ o.position.y = Math.sin(tt*1.2 + w.ph)*.17; var dir = o.position.x - px; if(Math.abs(dir) > 1e-4) o.rotation.y = dir > 0 ? 0 : Math.PI; }
    if(w.bob) o.position.y = (w.by||0) + Math.sin(tt*1.6 + w.ph)*.12; });
  if(s.kind==='stars' && s.starList && s.pip && !s.finished){
    var want = s.starList[s.nextStar];
    s.starList.forEach(function(g){ if(g===want || !g.parent) return; if(Math.hypot(g.position.x - s.pip.position.x, g.position.z - s.pip.position.z) < .8 && tt - (s.warnT||-9) > 2.2){
      s.warnT = tt; wobble(g, s); boop(); var n = (s.nextStar+1)*s.step; message('Find star '+n+' first!'); say('Find star '+n+' first!'); } });
  }
  for(var i=FX.length-1;i>=0;i--){ var f = FX[i]; f.t += dt; var k = Math.min(1, f.t/f.life);
    if(f.s!==s || !f.o.parent && f.type!=='p'){ FX.splice(i,1); continue; }
    if(f.type==='p'){ f.v.y -= 12*dt; f.o.position.addScaledVector(f.v, dt); f.o.rotation.x += dt*8; f.o.rotation.y += dt*6; f.o.scale.setScalar(Math.max(.01, 1 - k)); if(k>=1){ if(f.o.parent) f.o.parent.remove(f.o); FX.splice(i,1); } }
    else if(f.type==='hop'){ f.o.position.y = Math.sin(Math.PI*k)*1.1; f.o.rotation.y += dt*11; if(k>=1){ f.o.position.y = 0; FX.splice(i,1); } }
    else if(f.type==='pulse'){ f.o.scale.setScalar(f.k*(1 + Math.sin(Math.PI*k)*.35)); if(k>=1){ f.o.scale.setScalar(f.k); FX.splice(i,1); } }
    else if(f.type==='wob'){ f.o.rotation.z = f.rz + Math.sin(k*Math.PI*6)*.35*(1-k); if(k>=1){ f.o.rotation.z = f.rz; FX.splice(i,1); } }
  }
}
var cr0 = createRenderer;
createRenderer = function(canvas, preview){ var r = cr0(canvas, preview); if(!preview && r && r.render){ var rr = r.render.bind(r); r.render = function(sc, cam){ try{ fxTick(); }catch(e){} return rr(sc, cam); }; } return r; };

/* ---------- per-game levels ---------- */
var CFG = {};
CFG.stars = function(s){
  s.pip = pip(s.scene, 0, 4); var d = D(s); s.goal = [3,4,5,6,7][d];
  var numbered = s.level>=2; s.step = (A()===2 && s.level===3) ? 2 : 1; s.starList = numbered ? [] : null; s.nextStar = 0; s.wand = [];
  var pts = [[-4,3],[-2,-1],[2,2],[4,-1],[0,-3],[-5,-4],[5,-4]];
  var order = numbered ? shuffle(pts.slice(0, s.goal)) : pts;
  for(var i=0;i<s.goal;i++){ var x = order[i][0], z = order[i][1];
    if(s.level<3) pad(s, x, z, 0xe6dcac, 1.45);
    var g = group(s.scene, x, 1.15, z); star(g, 0, 0, 0, .56); s.animated.push({o:g, base:1.15, mode:'star'});
    if(numbered){ label(g, String((i+1)*s.step), 0, 1.0, 0, 1.05, '#7a4a00', '#fff6c8'); s.starList.push(g); }
    else target(s, g, {kind:'star'});
    if(s.level===3){ g.userData.wander = {hx:x*.85, hz:z*.85, amp:1.1, sp:.45 + i*.04, ph:i*1.3, zf:.9}; s.wand.push(g); }
  }
  if(numbered) target(s, s.starList[0], {kind:'star'});
  s.move = null; s.obstacle = false;
};
var WPIC = [['🐟','FISH'],['🐶','DOG'],['🍎','APPLE'],['🐱','CAT'],['☀️','SUN'],['🐷','PIG'],['🦁','LION'],['🐸','FROG'],['🌙','MOON'],['🍌','BANANA'],['🐻','BEAR'],['🚗','CAR']];
var W3 = [['CAT','🐱'],['DOG','🐶'],['SUN','☀️'],['PIG','🐷'],['BUS','🚌'],['HEN','🐔'],['BED','🛏️'],['FOX','🦊'],['CUP','🥤'],['MAP','🗺️'],['BAT','🦇'],['HAT','🎩']];
var W4 = [['FISH','🐟',1],['FROG','🐸',2],['DUCK','🦆',1],['NEST','🪺',1],['FLAG','🚩',2],['SHIP','🚢',2],['DRUM','🥁',2],['MILK','🥛',1]];
var CONS = ['B','C','D','F','G','H','J','L','M','N','P','R','S','T','X'], VOW = ['A','E','I','O','U'];
function others(pool, not, n){ return shuffle(pool.filter(function(x){ return x!==not; })).slice(0, n); }
var ROUND = {
  letters: function(s){
    var a = A(), L = s.level, n = (a===0 ? 2 : 4) + (L===3 && a===0 ? 1 : 0);
    if(L===3 && a===2){ var w = WPIC[(s.off + s.points) % WPIC.length], f = w[1][0];
      return {desired:f, opts:[f].concat(others('ABCDFGLMPST'.split(''), f, 4)), text:'Which letter does '+w[1]+' start with?', help:'Say '+w[1].toLowerCase()+' slowly. Catch its first letter.', pic:w[0]}; }
    var pool = a===0 ? (L===1 ? ['A','B','C'] : ['A','B','C','D','O','P']) : ['A','M','S','B','T','P','D','R','F','G'];
    var des = pool[(s.off + s.points) % pool.length];
    if(L===3 && a===1) return {desired:des, opts:[des].concat(others(pool, des, n)), low:true, text:'Catch the small letter '+des.toLowerCase(), help:'Big '+des+' and small '+des.toLowerCase()+' go together.'};
    return {desired:des, opts:[des].concat(others(pool, des, n)), text:'Catch the letter '+des, help:L>1 ? 'The butterflies are flying! Tap the one with '+des+'.' : 'Tap the butterfly carrying '+des+'.'};
  },
  words: function(s){
    var a = A(), L = s.level, n = a===0 ? 2 : 4, i = s.off + s.points;
    if(L===3 && a===2){ var w4 = W4[i % W4.length], v = w4[0][w4[2]], sh = w4[0].slice(0, w4[2]) + '_' + w4[0].slice(w4[2]+1);
      return {desired:v, opts:[v].concat(others(VOW, v, 3)), text:'Fill the gap: '+sh, help:'Which vowel is in the middle of '+w4[0]+'?', pic:w4[1]}; }
    var w = W3[i % W3.length], word = w[0];
    if(L===3 && a===1){ var vv = word[1]; return {desired:vv, opts:[vv].concat(others(VOW, vv, 3)), text:'Fill the gap: '+word[0]+'_'+word[2], help:'Which vowel is in the middle of '+word+'?', pic:w[1]}; }
    if(L===2 && a>0){ var e = word[2]; return {desired:e, opts:[e].concat(others(CONS, e, n)), text:'Finish the word: '+word.slice(0,2)+'_', help:'What sound do you hear at the end of '+word+'?', pic:w[1]}; }
    var f = word[0]; return {desired:f, opts:[f].concat(others(CONS, f, n)), text:'Complete the word: _'+word.slice(1), help:'Find the first letter of '+word+'.', pic:w[1]};
  }
};
CFG.letters = CFG.words = function(s){ s.off = rint(0, 11); s.goal = [3,4,5,6,6][D(s)]; s.wand = []; s.pool = ['A']; letterRound(s); };
var lr0 = letterRound;
letterRound = function(s){
  if(!isC(s)){ lr0(s); return; }
  clearTargets(s); s.wand = [];
  var r = ROUND[s.kind](s); s.desired = r.desired; s.rt = r; var opts = shuffle(r.opts.slice());
  opts.forEach(function(letter, i){ var x = (i - (opts.length-1)/2)*2.6, z = i%2===0 ? 1.1 : -.6;
    var g = butterfly(s, x, z, r.low ? letter.toLowerCase() : letter, i); target(s, g, {kind:'letter', letter:letter});
    if(s.level>=2 || (s.kind==='words' && A()===0 && s.level>1)){ g.userData.wander = {hx:x, hz:z, amp:s.level===2 ? .7 : 1.1, sp:s.level===2 ? .7 : 1.05, ph:i*1.9, zf:.6}; s.wand.push(g); } });
};
var sr0 = spaceRound;
spaceRound = function(s){
  if(!isC(s)){ sr0(s); return; }
  clearTargets(s); (s.extra||[]).forEach(function(o){ if(o.parent) o.parent.remove(o); }); s.extra = [];
  var a = A(), L = s.level, ans, q, x, y;
  if(a===0){ if(L===1){ ans = s.points + 1; q = 'Find fuel cell '+ans; }
    else if(L===2){ ans = rint(1, 5); q = 'How many moons can you see?';
      for(var i=0;i<ans;i++){ var mo = sphere(s.scene, 0xf6eebc, (i - (ans-1)/2)*1.6, .6, -1.2, .55); sphere(mo, 0xd9cf98, .25, .2, .8, .18, 1, 1, .4); s.extra.push(mo); } }
    else { ans = rint(4, 10); q = 'Find fuel cell '+ans; } }
  else if(a===1){ if(L===1){ ans = s.points + 2; q = 'Find fuel cell '+ans; }
    else if(L===2){ x = rint(1, 5); y = rint(1, 4); ans = x + y; q = 'How much is '+x+' + '+y+'?'; }
    else { x = rint(5, 10); y = rint(1, 4); ans = x - y; q = 'How much is '+x+' take away '+y+'?'; } }
  else { if(L===1){ x = s.points + 2; y = (s.points % 4) + 1; ans = x + y; q = 'How much is '+x+' + '+y+'?'; }
    else if(L===2){ x = rint(10, 18); y = rint(2, 9); ans = x - y; q = 'How much is '+x+' − '+y+'?'; }
    else { x = rint(2, 9); ans = rint(2, 9); q = x+' + ? = '+(x + ans)+'. What is the missing number?'; } }
  s.answer = ans; s.question = q;
  var n = (L===3 && a>0) ? 4 : 3, set = [ans], tries = 0;
  while(set.length<n && tries++<50){ var c = ans + rint(-3, 3); if(c>=0 && set.indexOf(c)<0) set.push(c); }
  shuffle(set).forEach(function(v, i){ var b = bubble(s, (i - (set.length-1)/2)*(n===4 ? 3 : 3.6), 2.7, v, [0x4e57e9,0x30c9e5,0xb978f5,0xff8f5a][i]); target(s, b, {kind:'fuel', value:v}); });
  for(var k=0;k<s.points;k++){ var cell = group(s.scene, (k - (s.goal-1)/2)*.77, -.02, -2.5); cyl(cell, 0x85f34d, 0, .25, 0, .25, .25, .4, 12); s.extra.push(cell); }
};
CFG.space = function(s){ s.goal = [3,4,5,5,6][D(s)]; s.rocket = rocket(s); s.fuel = []; s.extra = []; spaceRound(s); };
CFG.ocean = function(s){
  var d = D(s), L = s.level, nl = [3,4,5,6,7][d], nf = [2,3,3,4,4][d] + (L>1 ? 1 : 0), tot = Math.min(12, nl + nf); nf = tot - nl;
  s.goal = nl; s.wand = [];
  var kinds = shuffle(Array(nl).fill('litter').concat(Array(nf).fill('fish')));
  kinds.forEach(function(k, i){ var row = Math.floor(i/4), cols = Math.min(4, tot - row*4), col = i%4, x = (col - (cols-1)/2)*3.2, z = -2.4 + row*2.9;
    var g = k==='litter' ? litter(s, x, z, i) : fish(s, x, z, i); target(s, g, {kind:k});
    if(k==='fish' && L>=2){ s.animated = s.animated.filter(function(a){ return a.o!==g; }); g.userData.wander = {hx:x, hz:z, amp:L===2 ? 1.4 : 2.2, sp:L===2 ? .7 : 1.1, ph:i, zf:.25, fish:true}; s.wand.push(g); }
    if(k==='litter' && L===3){ g.userData.wander = {hx:x, hz:z, amp:.5, sp:.5, ph:i*2, zf:.3, bob:true}; s.wand.push(g); } });
  for(var i=0;i<5;i++) fish(s, rand(-6, 6), rand(-7, -4.5), i);
  var bin = group(s.scene, 0, 0, 5.6); cyl(bin, 0x37b776, 0, .58, 0, .8, .6, 1.1, 20); cyl(bin, 0x248e68, 0, 1.15, 0, .88, .88, .14, 20); label(bin, 'RECYCLE', 0, 1.62, 0, 1.6, '#176349');
};
var FRUIT = ['🍓','🍌','🫐','🍇','🍊','🥦'], FRUITN = ['strawberry','banana','blueberry','grapes','orange','broccoli'];
CFG.paint = function(s){
  var a = A(), L = s.level, cis; s.selected = null; s.mix = [];
  s.mixMode = L===3 && a>=1; s.fruitMode = L===2 || (L===3 && a===0);
  if(s.mixMode) cis = a===1 ? shuffle([4,5,3]) : shuffle([4,5,3,4,5,3]);
  else if(s.fruitMode) cis = shuffle([0,1,2,3,4,5]).slice(0, L===3 ? 6 : [4,6,6][a]);
  else cis = [0,1,2,3,4,5].slice(0, [3,5,6][a]);
  s.goal = cis.length;
  cis.forEach(function(ci, i){ var x = (i%3 - 1)*3.4, z = i<3 ? -.9 : 3.2; pad(s, x, z, 0xad734a, 2.4); var f = flower(s.scene, x, z, 0xe6e4dc, 2.3);
    label(f, s.fruitMode ? FRUIT[ci] : colors[ci][0].toUpperCase(), 0, 1.1, 0, 1.1, '#183b71', '#fff'); target(s, f, {kind:'flower', ci:ci}); });
};
CFG.shapes = function(s){
  var a = A(), L = s.level, len = [[3,5,5],[4,6,6],[5,7,7]][L-1][a], ks = ['Cube','Cylinder','Sphere'], pat = [];
  for(var i=0;i<len-1;i++){ var k; do{ k = ks[rint(0, 2)]; }while(i>0 && k===pat[i-1] && Math.random()<.6); pat.push(k); }
  pat.push(L===1 && a===0 ? ks[rint(0, 1)] : 'Cone'); s.pattern = pat; s.goal = len; s.selected = null;
  s.stack = group(s.scene, 0, 0, 1); var base = pad(s, 0, 1, 0xe7bd84, 3.6); target(s, base, {kind:'build'});
  s.buildLabel = label(s.scene, 'BUILD HERE', 0, 1.15, 1, 2.6); target(s, s.buildLabel, {kind:'build'});
  for(var j=0;j<4;j++){ var name = ['Cube','Cylinder','Cone','Sphere'][j], g = block(s.scene, name, (j - 1.5)*3.2, 0, 4.1, .9); label(g, name, 0, 1.6, 0, 1.6); target(s, g, {kind:'block', name:name}); }
  if(L>=2){ var plan = group(s.scene, -5.4, 0, -1.8); pad(s, -5.4, -1.8, 0xf3e3c2, 1.6); var m = group(plan, 0, .12, 0); m.scale.setScalar(.55);
    pat.forEach(function(k, i){ block(m, k, 0, i*.97, 0, 1); }); label(plan, 'PLAN', 0, len*.55 + 1.1, 0, 1.5, '#7a4a00', '#fff6c8'); s.plan = plan; }
};
CFG.dino = function(s){
  var pairs = [2,3,4,5,6][D(s)]; s.goal = pairs; s.first = null; s.cards = [];
  var vals = []; for(var i=0;i<pairs;i++) vals.push(i, i); shuffle(vals);
  var n = vals.length, cols = n<=4 ? n : 4, rows = Math.ceil(n/cols), sc = n>8 ? .86 : 1, syms = ['🦴','🦷','🐚','🦕','🦖','🥚'];
  vals.forEach(function(v, i){ var col = i%cols, row = Math.floor(i/cols), inRow = Math.min(cols, n - row*cols), x = (col - (inRow-1)/2)*2.55*sc, z = 1 + (row - (rows-1)/2)*2.6*sc;
    var g = group(s.scene, x, 0, z); box(g, 0x9f6942, 0, .2, 0, 2.25, .38, 2.25); var top = box(g, 0xecc18a, 0, .46, 0, 2.05, .24, 2.05);
    var q = label(g, '?', 0, .98, 0, 1.5, '#79502c', '#fff1d5'); var reveal = label(g, syms[v], 0, 1.2, 0, 1.5, '#693c27', '#fff'); reveal.visible = false; g.scale.setScalar(sc);
    target(s, g, {kind:'dig', v:v, top:top, reveal:reveal, q:q, open:false, done:false}); });
};
CFG.music = function(s){
  var a = A(), L = s.level; s.goal = [[3,5,5],[3,4,5],[3,4,5]][L-1][a]; s.index = 0; s.musicPads = []; s.speed = [650,550,440][L-1];
  var cs = [0xf45b71,0xffca3f,0x3ca8f1,0x9d6bf4];
  for(var i=0;i<4;i++){ var g = group(s.scene, (i - 1.5)*3, 0, 1), m = cyl(g, cs[i], 0, .32, 0, 1.18, 1.34, .63, 32); label(g, ['DO','RE','MI','SOL'][i], 0, 1.2, 0, 1.5); s.musicPads.push(m); target(s, g, {kind:'note', i:i}); }
  var start = [[2,2,2],[3,3,3],[3,4,4]][L-1][a]; s.sequence = []; for(var k=0;k<start;k++) s.sequence.push(rint(0, 3));
};
var pm0 = playMelody;
playMelody = function(s){
  if(!isC(s)){ pm0(s); return; }
  if(current!==s || s.finished) return; s.lock = true; s.index = 0; task(); var sp = s.speed||650, seq = s.sequence.slice();
  seq.forEach(function(n, i){ setTimeout(function(){ if(current===s){ flashPad(s, n); note(n); } }, i*sp + 250); });
  setTimeout(function(){ if(current===s){ s.lock = false; task(); message('Your turn!'); } }, seq.length*sp + 400);
};

var cf0 = configure;
configure = function(s){
  if(s.preview || CLASSIC.indexOf(s.kind)<0){ cf0(s); return; }
  s.level = PL.level; s.streak = 0; FX = [];
  if(CFG[s.kind]) CFG[s.kind](s); else cf0(s);
};

/* ---------- texts, controls ---------- */
var tk0 = task;
task = function(){
  tk0(); var s = current;
  if(!isC(s)){ pill.hidden = true; pic.hidden = true; return; }
  var t = null, h = null, L = s.level, k = s.kind, p = null;
  if(k==='stars' && s.starList){ var nx = (s.nextStar+1)*s.step; t = s.step===2 ? 'Count by 2s: collect 2, 4, 6…' : 'Collect the stars in order: 1, 2, 3…'; h = (L===3 ? 'The stars are moving! ' : '')+'Next: star '+nx+'.'; }
  else if((k==='letters' || k==='words') && s.rt){ t = s.rt.text; h = s.rt.help; p = s.rt.pic || null; }
  else if(k==='paint' && s.mixMode){ t = 'Mix colours to paint!'; h = 'Tap two paint pots to mix a new colour, then tap its flower.'; }
  else if(k==='paint' && s.fruitMode){ t = 'Paint each flower the colour of its fruit!'; h = 'Pick a colour, then tap the flower.'; }
  else if(k==='shapes' && L===3){ t = 'Copy the plan tower!'; h = 'Which block comes next? Look at the little plan.'; }
  else if(k==='shapes' && L===2){ h = 'Look at the plan tower, then tap the platform.'; }
  else if(k==='ocean' && L>=2){ h = 'The fish are swimming! Tap only the litter.'; }
  else if(k==='dino' && L>=2){ h = 'More fossils this time! Remember where each one is.'; }
  else if(k==='music' && L===3){ h = (s.lock ? 'Watch closely, the tune is faster!' : 'Tap the pads in the same order.'); }
  var tip = {stars:['','Walk to the stars in number order.','The stars move around. Wait for the next one to come close.'],
    letters:['','The butterflies fly around. Watch them closely.', A()===2 ? 'Say the word slowly and listen to the first sound.' : A()===1 ? 'Every big letter has a small letter friend.' : 'They fly faster now. You can do it!'],
    words:['', A()===0 ? 'The butterflies are flying now!' : 'Say the word slowly and listen to the last sound.', A()===0 ? 'Listen for the first sound.' : 'A, E, I, O and U are the vowels.'],
    space:['','Look and think before you tap.','The trickiest number puzzles!'], ocean:['','The fish swim around. Leave them safe!','Everything is moving now. Take your time.'],
    paint:['','Bananas are yellow, strawberries are red…', A()===0 ? 'Which colour is each fruit?' : 'Red + yellow = orange, yellow + blue = green, red + blue = purple.'],
    shapes:['','The little plan shows the whole tower.','Copy the plan from bottom to top.'], dino:['','More fossil pairs to find.','The biggest dig! Remember each fossil.'], music:['','Longer tunes this time.','Faster tunes. Listen closely!']}[k];
  if(tip && tip[L-1]) $('gameTip').textContent = tip[L-1];
  if(t!=null) $('taskText').textContent = t; if(h!=null) $('taskHelp').textContent = h;
  if(p){ pic.textContent = p; pic.hidden = false; } else pic.hidden = true;
  drawPill(s);
};
var ct0 = controls;
controls = function(s){
  if(!isC(s) || s.kind!=='paint' || s.level===1){ ct0(s); return; }
  var el = $('gameControls'), hex = function(i){ return '#'+colors[i][1].toString(16).padStart(6, '0'); };
  if(s.mixMode){
    var res = s.mix.length===2 ? mixOf(s.mix[0], s.mix[1]) : null;
    el.innerHTML = [0,1,2].map(function(i){ var on = s.mix.indexOf(i)>=0; return '<button class="swatch '+(on?'selected':'')+'" style="background:'+hex(i)+'" data-mix="'+i+'" aria-label="'+colors[i][0]+'"></button>'; }).join('')+
      '<span class="control" style="display:inline-flex;align-items:center;gap:8px;padding:8px 12px">'+(s.mix.length ? s.mix.map(function(i){ return colors[i][0]; }).join(' + ') : 'Pick 2 colours')+
      (res!=null ? ' = <b style="display:inline-block;width:26px;height:26px;border-radius:50%;vertical-align:middle;background:'+hex(res)+'"></b> '+colors[res][0] : '')+'</span>';
  } else el.innerHTML = colors.map(function(c, i){ return '<button class="swatch '+(s.selected===i?'selected':'')+'" style="background:'+hex(i)+'" data-color="'+i+'" aria-label="'+c[0]+'"></button>'; }).join('');
};
function mixOf(a, b){ if(a===b) return a; var k = [a, b].sort().join(''); return k==='01' ? 4 : k==='12' ? 5 : k==='02' ? 3 : a; }
$('gameControls').addEventListener('click', function(e){ var b = e.target.closest('[data-mix]'); var s = current; if(!b || !s || s.finished || !s.mixMode) return;
  var i = +b.getAttribute('data-mix'); if(s.mix.length>=2) s.mix = []; s.mix.push(i);
  if(s.mix.length===2){ s.selected = mixOf(s.mix[0], s.mix[1]); say(colors[s.mix[0]][0]+' and '+colors[s.mix[1]][0]+' make '+colors[s.selected][0]+'!'); tone(660, 0, .1, 'sine', .08); tone(880, .08, .18, 'sine', .08); }
  else { s.selected = null; say(colors[i][0]); }
  controls(s); });

/* ---------- right and wrong answers ---------- */
var WRONG = false, msg0 = message;
message = function(t){ if(/^(try|that’s a fish|remember|let’s listen|find the|what colour|find star|choose a (cube|cylinder|cone|sphere))/i.test(String(t))) WRONG = true; msg0(t); };
var h0 = handle;
handle = function(s, o){
  if(!isC(s)){ h0(s, o); return; }
  if(s.lock || s.finished) return; var d = o.userData.action || {};
  try{ LAST = o.getWorldPosition(new T.Vector3()); }catch(e){ LAST = null; }
  if(s.kind==='paint' && s.fruitMode && d.kind==='flower' && !d.done && s.selected!=null && s.selected!==d.ci){ message('What colour is the '+FRUITN[d.ci]+'?'); say('What colour is the '+FRUITN[d.ci]+'?'); wrongFx(s, o); return; }
  var before = s.points; WRONG = false; h0(s, o);
  if(WRONG && s.points===before) wrongFx(s, o);
};
function wrongFx(s, o){ s.streak = 0; wobble(o, s); boop(); }
var su0 = success;
success = function(s){
  if(!isC(s)) return su0(s);
  s.streak = (s.streak||0) + 1;
  var pos = LAST; if(s.kind==='stars' && s.pip) pos = s.pip.position.clone(); LAST = null;
  burst(s, pos); hop(s); sparkleSound();
  if(s.kind==='stars' && s.starList){ s.nextStar++; var nx = s.starList[s.nextStar]; if(nx){ target(s, nx, {kind:'star'}); pulse(nx, s); } }
  if(s.kind==='shapes' && s.stack && s.stack.children.length) pulse(s.stack.children[s.stack.children.length-1], s);
  var r = su0(s);
  if(!r){ if(s.kind==='stars' && s.starList) task();
    if(s.streak===3 || s.streak===5 || s.streak===8) setTimeout(function(){ if(current===s && !s.finished){ streakPop('🔥 '+s.streak+' in a row!'); tone(784, 0, .12, 'square', .05); tone(1046, .1, .2, 'square', .05); } }, 450); }
  return r;
};

/* ---------- levels: level-up card, finish ---------- */
var goTimer = 0;
function levelUp(s){
  var nxt = s.level + 1;
  $('lvStars').textContent = '⭐'.repeat(s.level) + '☆'.repeat(3 - s.level);
  $('lvTitle').textContent = 'Level '+s.level+' done!';
  $('lvText').textContent = nxt===3 ? 'Last level! It is the trickiest one. Ready?' : 'Level 2 has something new. Ready?';
  $('lvGo').textContent = 'Go to level '+nxt+' ▶';
  var bar = $('lvBar'); bar.style.transition = 'none'; bar.style.width = '0'; lv.hidden = false;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ bar.style.transition = ''; bar.style.width = '100%'; }); });
  fanfare(); confetti(40); say('Level '+(s.level===1 ? 'one' : 'two')+' done! Here comes level '+(nxt===2 ? 'two' : 'three')+'!');
  clearTimeout(goTimer); goTimer = setTimeout(go, 3400);
  function go(){ clearTimeout(goTimer); if(lv.hidden || current!==s) return; lv.hidden = true; PL.level = nxt; startGame(gameOpenID); }
  $('lvGo').onclick = go;
}
var fi0 = finish;
finish = function(s){
  if(!isC(s)){ fi0(s); return; }
  if(s.finished) return;
  saveMax(s.kind, Math.min(3, s.level + 1));
  try{ if(P && P.level) P.level(s.kind, s.level); }catch(e){}
  if(s.level<3 && paidNow()){ s.finished = true; $('gamePoints').textContent = s.goal+' / '+s.goal; setTimeout(function(){ if(current===s) levelUp(s); }, 650); return; }
  fi0(s);
};
var sf0 = showFinish;
showFinish = function(s){
  sf0(s);
  if(!isC(s)){ more.hidden = true; unlockBtn.hidden = true; return; }
  var name = (games.find(function(g){ return g.id===s.kind; })||{}).name || 'the game';
  if(s.level>=3){ $('finishText').textContent = 'You finished all 3 levels of '+name+' and earned 3 stars!'; more.hidden = true; unlockBtn.hidden = true; }
  else { $('finishText').textContent = 'You finished level 1 of '+name+'!'; more.textContent = 'Levels 2 and 3 are waiting, with moving targets and trickier puzzles. Ask a grown-up to open them.'; more.hidden = false; unlockBtn.hidden = !(P && P.unlock); }
  fanfare(); confetti(80);
};
/* Play again starts at level 1; ↻ restarts the level you are on; a new game starts at level 1 */
var sg0 = startGame;
startGame = function(id){ if(id!==PL.id){ if(PL.id!==null) PL.level = 1; PL.id = id; } clearTimeout(goTimer); lv.hidden = true; more.hidden = true; unlockBtn.hidden = true; sg0(id); };
$('playAgain').onclick = function(){ PL.level = 1; startGame(gameOpenID); };
$('resetGame').onclick = function(){ startGame(gameOpenID); };
window.__plus = {PL:PL, max:MAX, level:function(n){ PL.level = n; startGame(gameOpenID); }};
})();
