(() => {
  'use strict';
  const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
  const $=id=>document.getElementById(id);
  const ui={shell:$('gameShell'),start:$('startScreen'),pause:$('pauseScreen'),finish:$('finishScreen'),countdown:$('countdown'),startButton:$('startButton'),resumeButton:$('resumeButton'),restartButton:$('restartButton'),pauseButton:$('pauseButton'),distance:$('distance'),progress:$('progressFill'),marker:$('rivalMarker'),rivalGap:$('rivalGap'),speed:$('speed'),nitro:$('nitroFill'),nitroText:$('nitroText'),toast:$('toast'),topSpeed:$('topSpeed'),passedCount:$('passedCount'),finishTitle:$('finishTitle'),finishCopy:$('finishCopy'),finishEyebrow:$('finishEyebrow'),soundButton:$('soundButton'),soundIcon:$('soundIcon')};
  const FINISH=1600,keys=new Set(),touch={left:false,right:false,boost:false};
  let width=0,height=0,dpr=1,lastTime=0,state='menu',elapsed=0,player,rival,traffic=[],scenery=[],particles=[],cameraShake=0,passed=0,lastCrash=-10,audio=null,soundOn=true;
  function resize(){const r=canvas.getBoundingClientRect();width=r.width;height=r.height;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  window.addEventListener('resize',resize,{passive:true});resize();
  function makeWorld(){traffic=[];scenery=[];particles=[];for(let d=115,n=0;d<FINISH+190;d+=118+Math.random()*48,n++){const lane=[-.66,0,.66][Math.floor(Math.random()*3)];traffic.push({distance:d,lane,kind:Math.random()<.18?'pickup':'car',color:['#d6d0c5','#485c6f','#d08849','#71918b'][Math.floor(Math.random()*4)],passed:false,hit:false,id:n});if(Math.random()<.28){const lanes=[-.66,0,.66].filter(v=>v!==lane);traffic.push({distance:d+40+Math.random()*20,lane:lanes[Math.floor(Math.random()*2)],kind:'car',color:'#536274',passed:false,hit:false,id:n+100})}}for(let d=10;d<FINISH+500;d+=19+Math.random()*25)scenery.push({distance:d,side:Math.random()<.5?-1:1,kind:Math.random()<.75?'cactus':'rock',seed:Math.random()*10});player={distance:0,x:0,speed:224,nitro:100,crash:0,topSpeed:224,steer:0};rival={distance:32,x:.66,speed:228};passed=0;elapsed=0;cameraShake=0;lastCrash=-10}
  function startRace(){makeWorld();state='countdown';ui.start.classList.add('hidden');ui.pause.classList.add('hidden');ui.finish.classList.add('hidden');ui.shell.classList.add('racing');ui.pauseButton.textContent='Ⅱ';ui.countdown.classList.remove('hidden');let n=3;ui.countdown.textContent='3';const tick=()=>{if(state!=='countdown')return;n--;if(n>0){ui.countdown.textContent=String(n);ui.countdown.style.animation='none';void ui.countdown.offsetWidth;ui.countdown.style.animation='';setTimeout(tick,760)}else{ui.countdown.textContent='GO!';ui.countdown.classList.remove('hidden');setTimeout(()=>{ui.countdown.classList.add('hidden');if(state==='countdown')state='racing'},570)}};setTimeout(tick,760);sound('start')}
  function togglePause(){if(state==='racing'){state='paused';ui.pause.classList.remove('hidden');ui.pauseButton.textContent='▶'}else if(state==='paused'){state='racing';ui.pause.classList.add('hidden');ui.pauseButton.textContent='Ⅱ';lastTime=performance.now()}}
  function endRace(won){state='finished';ui.finish.classList.remove('hidden');ui.countdown.classList.add('hidden');ui.finishTitle.innerHTML=won?'YOU<br><span>GOT AWAY.</span>':'SHE<br><span>GOT YOU.</span>';ui.finishCopy.textContent=won?'Maya is still looking at your taillights.':'Maya takes the win. Time to show her what you can do.';ui.finishEyebrow.innerHTML=`<span></span> ${won?'CLEAN GETAWAY':'MAYA TAKES THE WIN'}`;ui.topSpeed.textContent=Math.round(player.topSpeed);ui.passedCount.textContent=passed;sound(won?'win':'lose')}
  ui.startButton.addEventListener('click',startRace);ui.restartButton.addEventListener('click',startRace);ui.resumeButton.addEventListener('click',togglePause);ui.pauseButton.addEventListener('click',togglePause);
  ui.soundButton.addEventListener('click',()=>{soundOn=!soundOn;ui.soundButton.classList.toggle('off',!soundOn);ui.soundIcon.textContent=soundOn?'♫':'♪̸';if(soundOn)sound('start')});
  window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if((e.key.toLowerCase()==='p'||e.key==='Escape')&&!e.repeat)togglePause();if(e.key==='Enter'&&(state==='menu'||state==='finished'))startRace()});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();touch.left=touch.right=touch.boost=false});
  document.querySelectorAll('[data-control]').forEach(b=>{const name=b.dataset.control;const down=e=>{e.preventDefault();touch[name]=true;b.classList.add('active');if(b.setPointerCapture)b.setPointerCapture(e.pointerId)};const up=e=>{e.preventDefault();touch[name]=false;b.classList.remove('active')};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
  function sound(type){if(!soundOn)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;if(!audio)audio=new AC();if(audio.state==='suspended')audio.resume();const now=audio.currentTime;const notes=type==='crash'?[[115,.15,'sawtooth'],[74,.2,'triangle']]:type==='pickup'?[[580,.08,'sine'],[820,.14,'sine']]:type==='win'?[[523,.13,'triangle'],[659,.13,'triangle'],[784,.3,'triangle']]:type==='lose'?[[250,.18,'triangle'],[190,.3,'triangle']]:[[392,.08,'triangle'],[523,.12,'triangle']];notes.forEach(([f,d,w],i)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=w;o.frequency.setValueAtTime(f,now+i*.095);g.gain.setValueAtTime(.0001,now+i*.095);g.gain.exponentialRampToValueAtTime(.075,now+i*.095+.015);g.gain.exponentialRampToValueAtTime(.0001,now+i*.095+d);o.connect(g);g.connect(audio.destination);o.start(now+i*.095);o.stop(now+i*.095+d+.02)})}
  function roadCurve(d){return Math.sin((player.distance+d)*.0017)*.11+Math.sin((player.distance+d)*.00059+1.2)*.075}
  function roadHalf(t){return width*(.055+.405*Math.pow(Math.max(0,t),1.28))}
  function roadCenter(t,d){return width/2+roadCurve(d)*width*t}
  function project(d){const u=Math.max(0,Math.min(1,1-d/300)),t=Math.pow(u,1.38);return{y:height*.33+t*height*.67,t}}
  function laneX(l,d){const p=project(d);return roadCenter(p.t,d)+l*roadHalf(p.t)*.68}
  function poly(points,color){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();ctx.fill()}
  function drawSky(){const hor=height*.33,g=ctx.createLinearGradient(0,0,0,hor+30);g.addColorStop(0,'#506579');g.addColorStop(.55,'#c4876d');g.addColorStop(1,'#f0bb7f');ctx.fillStyle=g;ctx.fillRect(0,0,width,hor+35);const sx=width*.72,sy=hor*.4,r=Math.min(width,height)*.061,gl=ctx.createRadialGradient(sx,sy,2,sx,sy,r*2.5);gl.addColorStop(0,'rgba(255,225,167,.62)');gl.addColorStop(1,'rgba(255,208,143,0)');ctx.fillStyle=gl;ctx.fillRect(sx-r*2.5,sy-r*2.5,r*5,r*5);ctx.fillStyle='rgba(255,225,174,.8)';ctx.beginPath();ctx.arc(sx,sy,r*.56,0,Math.PI*2);ctx.fill();ctx.fillStyle='#5c6670';ctx.beginPath();ctx.moveTo(0,hor);ctx.lineTo(0,hor*.68);ctx.lineTo(width*.08,hor*.53);ctx.lineTo(width*.2,hor*.77);ctx.lineTo(width*.34,hor*.56);ctx.lineTo(width*.48,hor*.78);ctx.lineTo(width*.59,hor*.58);ctx.lineTo(width*.74,hor*.79);ctx.lineTo(width*.88,hor*.57);ctx.lineTo(width,hor*.69);ctx.lineTo(width,hor);ctx.fill();ctx.fillStyle='#4d5a5c';ctx.beginPath();ctx.moveTo(0,hor);ctx.lineTo(0,hor*.82);ctx.lineTo(width*.14,hor*.72);ctx.lineTo(width*.27,hor*.86);ctx.lineTo(width*.43,hor*.72);ctx.lineTo(width*.56,hor*.87);ctx.lineTo(width*.7,hor*.7);ctx.lineTo(width*.86,hor*.86);ctx.lineTo(width,hor*.75);ctx.lineTo(width,hor);ctx.fill();const gr=ctx.createLinearGradient(0,hor,0,height);gr.addColorStop(0,'#7d765f');gr.addColorStop(1,'#4a5147');ctx.fillStyle=gr;ctx.fillRect(0,hor,width,height-hor)}
  function drawRoad(){const hor=height*.33,N=46,L=[],R=[];for(let i=0;i<=N;i++){const t=i/N,d=(1-Math.pow(t,1/1.38))*300,y=hor+t*(height-hor),c=roadCenter(t,d),h=roadHalf(t);L.push([c-h,y]);R.push([c+h,y])}poly([...L,...R.reverse()],'#393d40');for(let i=0;i<N;i++){const a=i/N,b=(i+1)/N,d0=(1-Math.pow(a,1/1.38))*300,d1=(1-Math.pow(b,1/1.38))*300,y0=hor+a*(height-hor),y1=hor+b*(height-hor),c0=roadCenter(a,d0),c1=roadCenter(b,d1),h0=roadHalf(a),h1=roadHalf(b),col=Math.floor((player.distance+d0)/12)%2===0?'#d9c8a5':'#ad5548';poly([[c0-h0,y0],[c0-h0*.94,y0],[c1-h1*.94,y1],[c1-h1,y1]],col);poly([[c0+h0*.94,y0],[c0+h0,y0],[c1+h1,y1],[c1+h1*.94,y1]],col)}const first=Math.ceil(player.distance/34)*34;for(let d=first;d<player.distance+310;d+=34){const z=d-player.distance,p=project(z),p2=project(Math.max(0,z-13));if(p.t<.01)continue;const c=roadCenter(p.t,z),c2=roadCenter(p2.t,Math.max(0,z-13)),h=roadHalf(p.t),h2=roadHalf(p2.t);for(const s of [-1,1])poly([[c+s*h*.34-p.t,p.y],[c+s*h*.34+p.t,p.y],[c2+s*h2*.34+p2.t,p2.y],[c2+s*h2*.34-p2.t,p2.y]],'rgba(238,223,190,.72)')} }
  function drawScenery(){for(const o of scenery){const d=o.distance-player.distance;if(d<2||d>270)continue;const p=project(d),s=.16+p.t*.95,x=roadCenter(p.t,d)+o.side*roadHalf(p.t)*(1.15+o.seed*.24);ctx.save();ctx.translate(x,p.y);ctx.scale(s,s);if(o.kind==='cactus'){ctx.fillStyle='#313f39';ctx.fillRect(-4,-34,8,35);ctx.fillRect(-13,-25,8,5);ctx.fillRect(-13,-25,4,15);ctx.fillRect(5,-18,9,5);ctx.fillRect(10,-18,4,13)}else{ctx.fillStyle='#454944';ctx.beginPath();ctx.ellipse(0,-5,14,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#777467';ctx.beginPath();ctx.ellipse(-3,-8,7,4,-.2,0,Math.PI*2);ctx.fill()}ctx.restore()}}
  function shade(hex,a){const n=parseInt(hex.slice(1),16),r=Math.max(0,Math.min(255,(n>>16)+a)),g=Math.max(0,Math.min(255,((n>>8)&255)+a)),b=Math.max(0,Math.min(255,(n&255)+a));return`rgb(${r},${g},${b})`}
  function drawCar(x,y,w,color,opt={}){ctx.save();ctx.translate(x,y);ctx.scale(w/100,w/100);ctx.translate(-50,-100);ctx.fillStyle='rgba(4,7,11,.48)';ctx.beginPath();ctx.ellipse(50,104,43,57,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0b0f14';for(const side of [0,1]){const xx=side?91:3;ctx.beginPath();ctx.roundRect(xx,31,7,25,3);ctx.roundRect(xx,73,7,25,3);ctx.fill()}const body=ctx.createLinearGradient(4,0,97,0);body.addColorStop(0,shade(color,-35));body.addColorStop(.19,shade(color,10));body.addColorStop(.49,shade(color,28));body.addColorStop(.78,shade(color,-3));body.addColorStop(1,shade(color,-44));ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(50,2);ctx.quadraticCurveTo(68,5,75,21);ctx.lineTo(88,35);ctx.quadraticCurveTo(95,42,94,55);ctx.lineTo(90,82);ctx.quadraticCurveTo(87,96,73,100);ctx.lineTo(27,100);ctx.quadraticCurveTo(13,96,10,82);ctx.lineTo(6,55);ctx.quadraticCurveTo(5,42,12,35);ctx.lineTo(25,21);ctx.quadraticCurveTo(32,5,50,2);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.1;ctx.stroke();ctx.fillStyle='rgba(255,255,255,.13)';ctx.beginPath();ctx.moveTo(50,7);ctx.lineTo(57,23);ctx.lineTo(53,44);ctx.lineTo(50,46);ctx.lineTo(47,44);ctx.lineTo(43,23);ctx.closePath();ctx.fill();ctx.fillStyle=opt.rival?'#151a21':'#17202a';ctx.beginPath();ctx.moveTo(28,27);ctx.quadraticCurveTo(50,17,72,27);ctx.lineTo(79,43);ctx.lineTo(74,68);ctx.quadraticCurveTo(50,75,26,68);ctx.lineTo(21,43);ctx.closePath();ctx.fill();ctx.fillStyle='rgba(106,145,157,.45)';ctx.beginPath();ctx.moveTo(29,29);ctx.quadraticCurveTo(50,21,71,29);ctx.lineTo(76,42);ctx.lineTo(24,42);ctx.closePath();ctx.fill();if(opt.rival){ctx.fillStyle='#24191b';ctx.beginPath();ctx.ellipse(50,35,9,9,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#eab79c';ctx.beginPath();ctx.ellipse(50,35,5.4,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#8f2430';ctx.beginPath();ctx.ellipse(50,47,11,8,0,0,Math.PI*2);ctx.fill()}ctx.strokeStyle='rgba(211,233,230,.53)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(22,43);ctx.lineTo(78,43);ctx.stroke();ctx.fillStyle=opt.rival?'#fff0ca':'#e8e8dc';for(const side of [0,1]){ctx.beginPath();ctx.moveTo(side?86:14,84);ctx.lineTo(side?73:27,88);ctx.lineTo(side?66:34,92);ctx.lineTo(side?81:19,91);ctx.closePath();ctx.fill()}ctx.fillStyle=opt.rival?'#ff3f34':'#ff4f54';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=opt.rival?13:8;ctx.fillRect(18,91,18,4);ctx.fillRect(64,91,18,4);ctx.shadowBlur=0;if(opt.rival&&w>27){ctx.fillStyle='rgba(245,236,221,.84)';ctx.font='700 5px sans-serif';ctx.textAlign='center';ctx.fillText('JESKO',50,86)}if(opt.player){ctx.fillStyle='#f4c765';ctx.fillRect(39,4,22,2)}ctx.restore()}
  function drawObjects(){const objs=traffic.filter(o=>!o.hit&&o.distance>player.distance-5&&o.distance<player.distance+300).sort((a,b)=>b.distance-a.distance);for(const o of objs){const d=o.distance-player.distance,p=project(d),x=laneX(o.lane,d);if(o.kind==='pickup'){ctx.save();ctx.translate(x,p.y-8*p.t);const r=3+8*p.t;ctx.shadowColor='#ffdc73';ctx.shadowBlur=8*p.t;ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#a56727';ctx.font=`900 ${Math.max(6,r*1.1)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('⚡',0,1);ctx.restore()}else drawCar(x,p.y-2,25+p.t*43,o.color)}const rel=rival.distance-player.distance;if(rel>-15&&rel<295){const d=Math.max(0,rel),p=project(d),x=laneX(rival.x,d),w=24+p.t*69;drawCar(x,p.y-3,w,'#d92930',{rival:true});if(rel<90&&rel>0){ctx.save();ctx.font=`700 ${Math.max(8,8+p.t*2)}px 'DM Sans'`;ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,.76)';ctx.fillText('MAYA',x,p.y-w*1.62);ctx.restore()}}}

  function update(dt) {
    if(state!=='racing') return;
    elapsed+=dt;
    const left=keys.has('arrowleft')||keys.has('a')||touch.left;
    const right=keys.has('arrowright')||keys.has('d')||touch.right;
    const braking=keys.has('arrowdown')||keys.has('s');
    const boost=(keys.has(' ')||keys.has('w')||keys.has('arrowup')||touch.boost)&&player.nitro>0;
    const direction=(right?1:0)-(left?1:0);
    player.steer += (direction-player.steer)*Math.min(1,dt*8);
    player.x += player.steer*dt*1.42;
    player.x=Math.max(-1.25,Math.min(1.25,player.x));
    let target=braking?158:225;
    if(boost){target=310;player.nitro=Math.max(0,player.nitro-dt*28);if(Math.random()<.7)particles.push({life:.35,x:player.x,side:Math.random()<.5?-1:1});}
    else if(!braking)target=225;
    if(player.crash>0){player.crash=Math.max(0,player.crash-dt);target=Math.min(target,160+player.crash*24);}
    if(Math.abs(player.x)>1.02)target=Math.min(target,174);
    player.speed += (target-player.speed)*Math.min(1,dt*(boost?5:2.1));
    player.topSpeed=Math.max(player.topSpeed,player.speed);
    player.distance += player.speed/3.6*dt;
    rival.speed=227+Math.sin(elapsed*.73)*2.3;
    rival.distance += rival.speed/3.6*dt;
    const targetLane=Math.sin(elapsed*.53+.8)>.48?-.66:(Math.sin(elapsed*.53+.8)<-.48?.66:0);
    rival.x += (targetLane-rival.x)*dt*.42;
    cameraShake=Math.max(0,cameraShake-dt*25);
    particles=particles.filter(p=>{p.life-=dt;return p.life>0;});
    for(const o of traffic){
      const gap=o.distance-player.distance;
      if(!o.passed&&gap<0){o.passed=true;if(o.kind==='car'&&!o.hit)passed++;}
      if(gap>-5&&gap<7&&Math.abs(o.lane-player.x)<.34){
        if(o.kind==='pickup'){
          o.hit=true;player.nitro=Math.min(100,player.nitro+35);toast('NITRO +35');sound('pickup');
        }else if(elapsed-lastCrash>.9){o.hit=true;lastCrash=elapsed;player.crash=1.05;cameraShake=8;toast('TRAFFIC!');sound('crash');}
      }
    }
    if(player.distance>=FINISH||rival.distance>=FINISH)endRace(player.distance>=FINISH&&player.distance>=rival.distance);
    updateHud(boost);
  }
  function updateHud(boosting=false) {
    if(!player)return;
    const remaining=Math.max(0,FINISH-player.distance);
    ui.distance.textContent=Math.ceil(remaining).toLocaleString('en-US');
    ui.progress.style.width=`${Math.min(100,player.distance/FINISH*100)}%`;
    ui.marker.style.left=`${Math.min(100,Math.max(0,rival.distance/FINISH*100))}%`;
    const gap=Math.round(rival.distance-player.distance);
    ui.rivalGap.textContent=gap>0?`+${gap} m`:gap<0?`${gap} m`:'SIDE BY SIDE';
    ui.rivalGap.style.color=gap<0?'#9de0ba':'#f4c765';
    ui.speed.textContent=Math.round(player.speed);
    ui.nitro.style.width=`${player.nitro}%`;ui.nitroText.textContent=`${Math.round(player.nitro)}%`;
    ui.nitro.style.background=boosting?'linear-gradient(90deg,#ff8c48,#fff095)':'linear-gradient(90deg,#f5ad4e,#ffe68e)';
  }
  function toast(text){ui.toast.textContent=text;ui.toast.classList.remove('show');void ui.toast.offsetWidth;ui.toast.classList.add('show');}

  function drawPlayer() {
    const t=.86, cx=roadCenter(t,0)+player.x*roadHalf(t)*.68;
    if(player.crash>0){ctx.save();ctx.translate((Math.random()-.5)*cameraShake,0);}
    drawCar(cx,height*.89,Math.min(112,width*.17),'#d8d9d4',{player:true});
    if(player.crash>0)ctx.restore();
    for(const p of particles){const x=roadCenter(t,0)+p.x*roadHalf(t)*.68+p.side*29;const y=height*.89+8+(1-p.life/.35)*28;ctx.globalAlpha=Math.max(0,p.life/.35);ctx.fillStyle='#f9cb6c';ctx.beginPath();ctx.arc(x,y,2+Math.random()*3,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
    if(player.speed>260&&state==='racing'){
      const fade=ctx.createLinearGradient(0,height*.45,0,height*.86);fade.addColorStop(0,'rgba(242,212,166,0)');fade.addColorStop(1,`rgba(250,229,191,${Math.min(.15,(player.speed-250)/330)})`);ctx.fillStyle=fade;ctx.fillRect(0,height*.45,width,height*.4);
    }
  }

  function render() {
    if(!width||!height)return;
    ctx.save();
    if(cameraShake>0)ctx.translate((Math.random()-.5)*cameraShake,(Math.random()-.5)*cameraShake*.35);
    drawSky();drawRoad();drawScenery();
    if(player){drawObjects();drawPlayer();}
    // Soft motion streaks at the extreme edges when the boost is burning
    if(state==='racing'&&player.nitro>0&&(keys.has(' ')||keys.has('w')||touch.boost)){
      ctx.strokeStyle='rgba(255,235,194,.18)';ctx.lineWidth=1;for(let i=0;i<13;i++){const side=i%2?1:-1,x=side===-1?Math.random()*width*.2:width-width*.2+Math.random()*width*.2,y=height*.47+Math.random()*height*.45;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+side*(8+Math.random()*18),y+25+Math.random()*55);ctx.stroke();}
    }
    ctx.restore();
  }

  function frame(now) {
    const dt=Math.min(.04,Math.max(0,(now-lastTime)/1000||0));lastTime=now;
    update(dt);render();requestAnimationFrame(frame);
  }
  makeWorld();updateHud();requestAnimationFrame(frame);
})();
