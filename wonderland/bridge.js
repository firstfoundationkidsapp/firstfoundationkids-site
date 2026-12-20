/* v210: runs one Wonderland game inside the main site (the site opens /wonderland/play.html?g=ID&age=4-5&snd=1 in a frame).
   Voice, stars, the learning record, Back and Next all go through the main site (parent.__v210). */
(function(){
  var q = new URLSearchParams(location.search), id = q.get('g'), age = q.get('age'), snd = q.get('snd');
  var P = null; try{ if(window.parent!==window && window.parent.__v210) P = window.parent.__v210; }catch(e){}
  try{ if(age && ageLabels[age]) progress.age = age; }catch(e){}
  try{ if(snd==='0') progress.sound = false; else if(snd==='1') progress.sound = true; }catch(e){}
  /* no gallery here, so no thumbnails to draw */
  try{ queueThumbs = function(){}; }catch(e){}
  /* Pip's voice: the main site speaks (recorded voice where it has the line, the same reading voice otherwise) */
  try{ var say0 = say; say = function(t){ if(!progress.sound) return; if(P && P.say){ try{ if(P.say(t)) return; }catch(e){} } say0(t); }; }catch(e){}
  function back(){ try{ stopGame(); }catch(e){} if(P && P.back) P.back(); else location.href = '/#wonder'; }
  /* stars and the learning record */
  try{ var award0 = award; award = function(gid){ award0(gid); try{ if(P && P.done) P.done(gid, progress.age); }catch(e){} }; }catch(e){}
  document.getElementById('exitGame').onclick = back;
  document.getElementById('finishExit').onclick = back;
  var nx = document.getElementById('nextGame');
  if(nx){ if(P && P.next) nx.onclick = function(){ try{ stopGame(); }catch(e){} P.next(gameOpenID || id); }; else nx.hidden = true; }
  var cb = document.getElementById('certBtn');
  if(cb && P && P.cert){ cb.hidden = false; cb.onclick = function(){ try{ P.cert(gameOpenID || id, progress.age); }catch(e){} }; }
  document.addEventListener('keydown', function(e){ if(e.key==='Escape' && document.getElementById('finish').hidden===false) back(); });
  /* v211: the 7 unicorn games run on the new Unicorn Dreamland engine (unicorn/u2-*.js) */
  try{ if(window.U2){ var sg0 = startGame, st0 = stopGame;
    startGame = function(gid){ if(window.U2.games[gid]){ try{ st0(); }catch(e){} try{ gameOpenID = gid; }catch(e){} window.U2.start(gid); return; } window.U2.stop(); sg0(gid); };
    stopGame = function(){ try{ window.U2.stop(); }catch(e){} st0(); };
  } }catch(e){}
  /* v213: on touch screens the tap that wins a classic game opened the finish card under the finger, and the same tap then pressed
     "Play again" and restarted the game. Games take taps on pointerdown, so the click that follows a canvas tap is not needed. */
  try{ document.getElementById('gameCanvas').addEventListener('touchend', function(e){ if(e.cancelable) e.preventDefault(); }, {passive:false}); }catch(e){}
  if(id) startGame(id);
})();
