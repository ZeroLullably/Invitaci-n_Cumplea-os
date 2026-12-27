(() => {
  const tracks = [
    ['lofi-01.mp3','Chill Vlog Beats','Alex Morgan'],['lofi-02.mp3','Midnight Club','Alex Morgan'],['lofi-03.mp3','Lofi Music','BleskSound'],
    ['lofi-04.mp3','Lofi Beats Instrumental','Sub Clair'],['lofi-05.mp3','Lofi Vlog','Sub Clair'],['lofi-06.mp3','Abstract Lofi','Zephira Music'],
    ['lofi-07.mp3','Lofi Pop','Zephira Music'],['lofi-08.mp3','Lofi Reel','Zephira Music'],['lofi-09.mp3','Tokyo Lofi','Zephira Music']
  ];
  const keys={track:'karenLofiTrack',time:'karenLofiTime',volume:'karenLofiVolume',playing:'karenLofiPlaying'};
  const audio=new Audio(); audio.preload='auto';
  const $=id=>document.getElementById(id); const channel=('BroadcastChannel' in window)?new BroadcastChannel('zero-lullably-persistent-music'):null;
  let index=Math.max(0,Math.min(tracks.length-1,Number(localStorage.getItem(keys.track)||0))), seeking=false;
  audio.volume=Number(localStorage.getItem(keys.volume)??0.65); $('volume').value=String(audio.volume);
  const fmt=n=>!Number.isFinite(n)||n<0?'0:00':Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
  function state(message){const s={trackIndex:index,playing:!audio.paused,currentTime:audio.currentTime||0,duration:Number.isFinite(audio.duration)?audio.duration:0,volume:audio.volume,message};if(channel)channel.postMessage({type:'STATE',state:s});localStorage.setItem(keys.playing,String(!audio.paused));}
  function load(restore=true){const t=tracks[index];$('title').textContent=t[1];$('artist').textContent=t[2];audio.src=new URL('assets/music/'+t[0],document.baseURI).href;audio.load();localStorage.setItem(keys.track,String(index));if(restore){const pos=Number(localStorage.getItem(keys.time)||0);audio.addEventListener('loadedmetadata',function restorePos(){audio.removeEventListener('loadedmetadata',restorePos);if(pos>0&&Number.isFinite(audio.duration))audio.currentTime=Math.min(pos,audio.duration-1);state();},{once:true});}}
  async function play(){try{await audio.play();$('play').textContent='Ⅱ';$('status').textContent='Reproduciendo. Puedes cambiar de sección sin interrumpir la música.';state('Reproduciendo música ambiental.');}catch(e){$('status').textContent='El navegador bloqueó el inicio. Presiona reproducir aquí.';state('Reproducción bloqueada; presiona reproducir en esta ventana.');}}
  function pause(){audio.pause();$('play').textContent='▶';$('status').textContent='Música en pausa.';localStorage.setItem(keys.time,String(audio.currentTime||0));state('Música en pausa.');}
  function change(d){index=(index+d+tracks.length)%tracks.length;localStorage.setItem(keys.time,'0');load(false);play();}
  window.lofiPersistentCommand=msg=>{if(!msg)return;switch(msg.type){case'PLAY':play();break;case'PAUSE':pause();break;case'NEXT':change(1);break;case'PREV':change(-1);break;case'VOLUME':audio.volume=Math.max(0,Math.min(1,Number(msg.volume)));$('volume').value=String(audio.volume);localStorage.setItem(keys.volume,String(audio.volume));state();break;case'SEEK':if(Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(100,Number(msg.percent)))/100*audio.duration;state();break;case'GET_STATE':state();break;}};
  if(channel)channel.addEventListener('message',e=>window.lofiPersistentCommand(e.data));
  $('play').onclick=()=>audio.paused?play():pause();$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
  $('volume').oninput=()=>{audio.volume=Number($('volume').value);localStorage.setItem(keys.volume,String(audio.volume));state();};
  $('seek').oninput=()=>{seeking=true;if(audio.duration)$('current').textContent=fmt(Number($('seek').value)/100*audio.duration);};
  $('seek').onchange=()=>{if(audio.duration)audio.currentTime=Number($('seek').value)/100*audio.duration;seeking=false;state();};
  audio.addEventListener('timeupdate',()=>{if(!seeking&&audio.duration){$('seek').value=String(audio.currentTime/audio.duration*100);$('current').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration);}localStorage.setItem(keys.time,String(audio.currentTime||0));state();});
  audio.addEventListener('ended',()=>change(1));audio.addEventListener('loadedmetadata',()=>{$('duration').textContent=fmt(audio.duration);state();});audio.addEventListener('error',()=>{$('status').textContent='No se pudo cargar esta canción.';state('Error al cargar la canción.');});
  localStorage.setItem('karenLofiPopupActive','true');
  window.addEventListener('beforeunload',()=>localStorage.setItem('karenLofiPopupActive','false'));
  load(true);state();
  const params=new URLSearchParams(location.search);
  if(params.get('cmd')==='NEXT')change(1);else if(params.get('cmd')==='PREV')change(-1);else if(params.get('autoplay')==='1')play();
})();
