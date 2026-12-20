import {clamp,sin,random} from './form.js'

const rand=random(50819)
const tune=[
  [74,78,81,83,81,78,76,null,74,73,null,69,71,74,78,79,78,74,73,71,69,null,null,null],
  [81,83,85,86,null,81,83,81,78,76,null,74,79,78,76,74,null,71,73,76,78,74,null,null]
].flat()
const bass=[50,47,43,45,47,40,45,45,50,54,55,50,43,47,45,50]
const chords=[[62,69,66],[59,66,62],[55,62,59],[57,64,61],[59,66,62],[52,59,55],[57,64,61],[57,61,64],[62,69,66],[54,61,57],[55,62,59],[62,69,66],[55,62,59],[59,66,62],[57,64,61],[50,57,62]]
const hz=n=>440*2**((n-69)/12)
export function soundscape(){
  let ctx,master,music,room,fx,tail,purr,wind,noise,analyser,beatAt=0,beat=0,nextCrackle=0,shakeAt=0,enabled=true
  let mutedMusic=false,paused=false,initialized=false,notes=[0,0,0],voices
  let breath,purrPan
  function node(gain,parent){
    const g=ctx.createGain();g.gain.value=gain;g.connect(parent);return g
  }
  function pan(destination,x){
    if(!x)return destination
    const p=ctx.createStereoPanner()
    p.pan.value=clamp(x,-1,1);p.connect(destination)
    return p
  }
  function tone(dest,time,hz0,power,decay,type='sine',end=hz0,attack=.006,x=0){
    const osc=ctx.createOscillator(),env=node(0,pan(dest,x))
    osc.type=type
    osc.frequency.setValueAtTime(hz0,time)
    osc.frequency.exponentialRampToValueAtTime(Math.max(.1,end),time+decay*.86)
    env.gain.setValueAtTime(.00001,time)
    env.gain.linearRampToValueAtTime(power,time+attack)
    env.gain.exponentialRampToValueAtTime(.00001,time+decay)
    osc.connect(env);osc.start(time);osc.stop(time+decay+.016)
    return osc
  }
  function hiss(dest,start,length,freq,amp,q=1,x=0,pass='bandpass',loop=false){
    const b=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=node(0,pan(dest,x))
    b.buffer=noise;b.loop=loop
    filter.type=pass;filter.frequency.value=freq;filter.Q.value=q
    b.connect(filter);filter.connect(env)
    if(loop)env.gain.value=amp
    else {
      env.gain.setValueAtTime(.0001,start)
      env.gain.linearRampToValueAtTime(amp,start+Math.min(.038,length*.18))
      env.gain.exponentialRampToValueAtTime(.0001,start+length)
    }
    b.start(start,rand(0,2))
    if(!loop)b.stop(start+length+.01)
    return env
  }
  function build(){
    ctx=new AudioContext({latencyHint:'interactive'})
    const comp=ctx.createDynamicsCompressor()
    comp.threshold.value=-16;comp.knee.value=16;comp.ratio.value=5
    analyser=ctx.createAnalyser()
    analyser.fftSize=1024
    master=node(.62,comp)
    comp.connect(analyser);analyser.connect(ctx.destination)
    music=node(.61,master);room=node(1,master);fx=node(.827,master)
    voices=[node(1,music),node(1,music),node(1,music)]
    const sr=ctx.sampleRate
    noise=ctx.createBuffer(1,Math.floor(sr*5),sr)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=rand(-1,1)
    const convolver=ctx.createConvolver()
    const impulse=ctx.createBuffer(2,Math.floor(1.742*sr),sr)
    for(let k=0;k<2;k++){
      const b=impulse.getChannelData(k)
      for(let i=0;i<b.length;i++)b[i]=rand(-1,1)*(1-i/b.length)**3.29*(i<sr*.026?0:1)
    }
    convolver.buffer=impulse
    tail=node(.204,master);convolver.connect(tail)
    music.connect(convolver);fx.connect(convolver)
    const time=ctx.currentTime
    wind=hiss(room,time,0,376,.016,1.66,0,'bandpass',true)
    hiss(room,time,0,149,.109,.466,-.55,'lowpass',true)
    hiss(room,time,0,1186,.014,.63,-.69,'bandpass',true)
    purrPan=pan(room,.534)
    purr=node(.12,purrPan)
    const throat=node(.7,purr),tremolo=ctx.createOscillator(),mod=node(.37,throat.gain)
    tremolo.frequency.value=24.2;tremolo.connect(mod);tremolo.start()
    breath=tremolo.frequency
    hiss(throat,time,0,135,.633,2.366,0,'bandpass',true)
    for(let i=1;i<=5;i++){
      const osc=ctx.createOscillator()
      osc.type='sine'
      osc.frequency.value=25.34*i
      osc.connect(node(.304/(i*.519+.267),throat))
      osc.start()
    }
    nextCrackle=time+.11;beatAt=time+.08
    initialized=true
  }
  function unlock(){
    if(!window.AudioContext)return
    if(!initialized)build()
    if(ctx.state==='suspended')ctx.resume()
  }
  function bell(dest,t,f,v,long=1,x=0){
    for(const [ratio,intensity,lifetime] of [[1,1,1.29],[2.012,.327,.713],[3.986,.092,.402],[5.415,.057,.287],[6.792,.033,.301]]){
      tone(dest,t,f*ratio,v*intensity,Math.max(.06,lifetime*long),'sine',f*ratio*.9996,.0048,x)
    }
  }
  function celesta(g,orbs){
    const now=ctx.currentTime,beatLength=g.ending? .513 : [.356,.308,.268][g.wave-1]
    if(beatAt<now-.3)beatAt=now+.007
    while(beatAt<now+.123){
      const step=beat%48,bar=Math.floor(step/3)
      if(g.ending!=='modern'){
        if(!orbs[0].broken&&tune[step]){
          bell(voices[0],beatAt,hz(tune[step]),.095,1.273,-.197)
          notes[0]++
        }
        if(!orbs[1].broken&&step%3===0){
          bell(voices[1],beatAt+.012,hz(bass[bar]),.109,2.761,.13)
          notes[1]++
        }
        if(!orbs[2].broken){
          bell(voices[2],beatAt+.034,hz(chords[bar][step%3]),.057,1.93,.36)
          notes[2]++
        }
      }
      beat++;beatAt+=beatLength
    }
  }
  function event(type,arg){
    if(!initialized)return
    const now=ctx.currentTime
    if(type==='mute'){
      enabled=!enabled
      master.gain.setTargetAtTime(enabled&&!paused?.62:0,now,.019)
    }
    if(type==='reset'){
      beat=0;beatAt=now+.086;mutedMusic=false;paused=false
      for(const voice of voices)voice.gain.setTargetAtTime(1,now,.012)
      master.gain.setTargetAtTime(enabled?.62:0,now,.027)
      music.gain.setTargetAtTime(.61,now,.059)
    }
    if(type==='pause'){
      paused=arg
      master.gain.setTargetAtTime(enabled&&!paused?.62:0,now,.034)
    }
    if(type==='wave'&&arg>1){
      for(let i=0;i<arg;i++)bell(fx,now+.366*i,hz(57+5*i),.054,1.71)
    }
    if(type==='jingle'){
      if(now<shakeAt)return
      shakeAt=now+.157
      for(let i=0;i<5;i++)bell(fx,now+rand(0,.154),[1047,1319,1568,1976,2094][i],rand(.017,.039),rand(.52,1.43),rand(-.67,.67))
    }
    if(type==='stroke'){
      bell(fx,now,hz([74,78,81,86,90,93][arg-1]),.076,.42)
      tone(fx,now,142,.071,.152,'sine',69,.003)
    }
    if(type==='lure'){
      tone(fx,now,649,.054,.221,'sine',1558,.017)
      bell(fx,now+.07,1760,.032,.548,.21)
    }
    if(type==='empty')tone(fx,now,625,.036,.204,'triangle',268,.009)
    if(type==='clink'){
      const pan=clamp(arg.position.x*.282,-.67,.67)
      const freq=[1476,1981,1764][arg.id]
      tone(fx,now,freq,.034,.378,'sine',freq*.997,.0017,pan)
      tone(fx,now+.007,freq*2.293,.016,.121,'sine',freq*2.292,.0016,pan)
    }
    if(type==='fling'){
      tone(fx,now,131,.076,.326,'sine',427,.008)
      for(let i=0;i<3;i++)bell(fx,now+i*.049,hz(76+i*5),.041,.94,.18*i)
    }
    if(type==='close'){
      bell(fx,now,1174.66,.074,1.08,-.28)
      bell(fx,now+.086,1760,.059,.92,.16)
      hiss(fx,now,.281,833,.083,.792,.19)
    }
    if(type==='scrape'){
      hiss(fx,now,.115,2118,.081,1.058,.56*arg)
      hiss(fx,now+.041,.096,3417,.052,1.354,.49*arg)
    }
    if(type==='drop')tone(fx,now,1267,.046,.33,'sine',348,.008)
    if(type==='pad'){
      const x=clamp((arg.x+1.15)*.216,-.78,.78)
      const foot=arg.foot?1:.804
      tone(fx,now,126*foot,.063*arg.speed,.128,'sine',51,.006,x)
      hiss(fx,now+.004,.107,354*foot,.137*arg.speed,.668,x,'lowpass')
      hiss(fx,now+.009,.064,1966*foot,.034*arg.speed,1.24,x)
      if(!arg.foot&&rand()<.37)bell(fx,now+.051,1969,.009,.29,x)
    }
    if(type==='evade'){
      tone(fx,now,824,.031,.288,'sine',1109,.004)
      hiss(fx,now,.237,763,.049,.827,-.23)
    }
    if(type==='trill'||type==='curious'){
      const f=(type==='trill'?371:521)*rand(.89,1.077)
      const arc=rand(1.293,1.646)
      const level=type==='trill'?rand(.046,.072):.075
      for(let k=1;k<=4;k++){
        const voice=tone(fx,now,f*k,level/k,.496,'sine',f*.96*k,.058,.27)
        voice.frequency.exponentialRampToValueAtTime(f*k*arc,now+.115)
        voice.frequency.exponentialRampToValueAtTime(f*k*(arc-.148),now+.162)
        voice.frequency.exponentialRampToValueAtTime(f*k*(arc+.079),now+.248)
        voice.frequency.exponentialRampToValueAtTime(f*k*.93,now+.436)
      }
      hiss(fx,now,.29,1665,.024,3.8,.29)
    }
    if(type==='creak'){
      for(let i=0;i<6;i++)tone(fx,now+i*.036,rand(356,437),.019*arg,.157,'triangle',rand(203,304),.017)
      hiss(fx,now,.438,874,.074*arg,2.9)
    }
    if(type==='rustle'||type==='takeoff'||type==='evade'){
      const amount=type==='rustle'?arg:type==='takeoff'&&arg==='travel'?.47:.79
      for(let i=0;i<4;i++)hiss(fx,now+.062*i,.25,rand(2520,6310),amount*.043,rand(.39,1.7),rand(-.63,.65))
    }
    if(type==='thud'||type==='grab'){
      const weight=type==='grab'?1:arg==='travel'?.57:.83
      for(const dt of [0,.064]){
        tone(fx,now+dt,108,.147*weight,.218,'sine',42,.008)
        hiss(fx,now+dt,.174,274,.247*weight,.55,0,'lowpass')
      }
      if(type==='grab'){
        const x=arg===2?.57:arg===1?-.61:0
        for(let i=0;i<4;i++)bell(fx,now+.03+.061*i,hz([93,88,81,86][i]),.042,.83,x)
      }
    }
    if(type==='break'){
      if(arg.hero)voices[arg.id].gain.setTargetAtTime(0,now,.014)
      const pan=clamp(arg.position.x*.46,-.91,.91)
      tone(fx,now,2411,.09,.282,'sine',1856,.001,pan)
      hiss(fx,now,.31,6631,.276,.583,pan,'highpass')
      for(let i=0;i<39;i++){
        const dt=rand(0,1)**2*.649
        const f=rand(1621,9932)
        tone(fx,now+dt,f,.013+.021*(1-dt),rand(.072,.446),'sine',f*.996,.0013,clamp(pan+rand(-.363,.376),-1,1))
      }
    }
    if(type==='bump'){
      const x=clamp(arg.x*.291,-.78,.78)
      tone(fx,now,176,.104,.126,'sine',81,.004,x)
      hiss(fx,now+.011,.136,566,.134,.93,x)
      bell(fx,now+.017,1494,.028,.463,x)
    }
    if(type==='roll'){
      const x=clamp(arg.position.x*.297,-.9,.9)
      bell(fx,now,hz(82+[0,4,7,9][arg.id%4]),.012,.527,x)
      tone(fx,now,158,.029,.084,'sine',78,.006,x)
    }
    if(type==='open'){
      hiss(fx,now,.599,941,.288,.93)
      tone(fx,now+.084,172,.134,.374,'triangle',63,.011)
      for(let i=0;i<4;i++)bell(fx,now+.132*i,hz([74,78,81,88][i]),.07,1.63)
    }
    if(type==='ending'&&arg==='modern'){
      for(const [i,pitch] of [62,59,57,50].entries())bell(fx,now+i*.213,hz(pitch),.126,1.88)
      hiss(fx,now+.152,.74,572,.245,.74)
      tone(fx,now+.42,108,.251,.49,'sine',40,.026)
    }
    if(type==='ending'&&arg!=='modern'){
      for(let i=0;i<4;i++){
        const t=now+i*1.37
        bell(fx,t,196,.134,3.69)
        bell(fx,t,293.66,.067,3.01)
      }
    }
  }
  function update(g,h,orbs){
    if(!initialized)return
    const now=ctx.currentTime
    if(paused!==g.paused)event('pause',g.paused)
    if(g.paused)return
    const quiet=h.state==='preparing'||h.flight?.kind==='attack'||g.ending==='box'||g.ending==='modern'
    if(quiet!==mutedMusic){
      mutedMusic=quiet
      music.gain.setTargetAtTime(quiet?.327:.61,now,quiet?.062:.217)
    }
    if(nextCrackle<now+.037){
      const t=Math.max(nextCrackle,now+.002)
      hiss(room,t,rand(.025,.176),rand(1437,5705),rand(.018,.087),rand(.56,2),-.53)
      if(rand()<.21)tone(room,t,rand(127,247),.044,.061,'sine',89,.001,-.48)
      nextCrackle=t+rand(.031,.358)
    }
    wind.gain.setTargetAtTime(.018+.009*sin(g.time*.516),now,.118)
    const p=h.sleep>.61?.394:h.state==='observing'?.193:.087
    purr.gain.setTargetAtTime(p*(.734+.241*sin(now*3.514)),now,.082)
    purrPan.pan.setTargetAtTime(clamp(h.feet.x*.24,-.69,.69),now,.071)
    breath.setTargetAtTime(24.26+sin(now*3.48)*.914-.716*h.sleep,now,.117)
    celesta(g,orbs)
  }
  function stats(){
    if(!analyser)return {initialized}
    const data=new Float32Array(analyser.fftSize);analyser.getFloatTimeDomainData(data)
    return {initialized,enabled,state:ctx.state,notes:[...notes],voices:voices.map(v=>+v.gain.value.toFixed(3)),quiet:mutedMusic,paused,peak:Math.max(...data.map(Math.abs))}
  }
  return {unlock,event,update,stats,get enabled(){return enabled}}
}
