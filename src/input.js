import {clamp} from './form.js'

function phoneShake(game,button){
  const axes=['x','y','z']
  const gravity=[0,0,0]
  let enabled=false,listening=false,calibrated=false,axis=-1,previous=0
  button.hidden=!(window.isSecureContext&&window.DeviceMotionEvent&&navigator.maxTouchPoints)
  function read(e){
    if(game.h.combo.count&&game.h.combo.axis!=='motion')return
    const linear=e.acceleration
    const raw=e.accelerationIncludingGravity
    const values=axes.map((key,i)=>{
      if(Number.isFinite(linear?.[key]))return linear[key]
      if(!Number.isFinite(raw?.[key]))return 0
      if(!calibrated)gravity[i]=raw[key]
      gravity[i]+=(raw[key]-gravity[i])*clamp(e.interval/360,.026,.18)
      return raw[key]-gravity[i]
    })
    calibrated=true
    if(!game.h.combo.count)axis=-1
    if(axis<0)axis=values.reduce((best,n,i)=>Math.abs(n)>Math.abs(values[best])?i:best,0)
    const value=values[axis]
    if(!Number.isFinite(value)||Math.abs(value)<5.4)return
    const sign=Math.sign(value)
    if(sign===previous&&game.h.combo.count)return
    previous=sign
    game.brain.shake('motion',sign)
  }
  function sync(){
    const active=enabled&&!game.g.paused&&game.g.phase==='playing'&&game.h.state==='clinging'
    if(active===listening)return
    listening=active
    calibrated=false;axis=-1;previous=0
    if(active)window.addEventListener('devicemotion',read)
    else window.removeEventListener('devicemotion',read)
  }
  async function toggle(){
    if(button.hidden||!game.g.paused)return
    button.disabled=true
    try{
      if(!enabled&&DeviceMotionEvent.requestPermission){
        const result=await DeviceMotionEvent.requestPermission()
        if(result!=='granted')throw Error('Motion unavailable')
      }
      enabled=!enabled
      button.setAttribute('aria-pressed',String(enabled))
      button.textContent=enabled?'Shake phone · On':'Shake phone · Off'
      button.disabled=false
      sync()
    }catch{
      button.textContent='Motion unavailable · Swipe instead'
    }
  }
  return {toggle,sync}
}

export function input(game,canvas,unlock){
  const {g,h,physics,brain,fx:{beam}}=game
  const torch=document.querySelector('[data-action="shine"]')
  const motion=phoneShake(game,document.querySelector('[data-action="motion"]'))
  const steering={ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1}
  const vertical={ArrowUp:-1,ArrowDown:1,KeyW:-1,KeyS:1}
  const rumble={grab:[118,.36,.48],stroke:[38,.08,.23],fling:[72,.14,.53],close:[43,0,.24],break:[158,.44,.28]}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const keys=new Set()
  let gesture=null,tapAt=-1,wheel=0,wheelAt=-1,wheelAxis='',wheelSent=false
  let pad=null,buttons=[],axis=0,padStroke=0,beamKey=false
  const distance=()=>clamp(Math.min(innerWidth*.146,innerHeight*.211),46,156)
  const strokeLength=()=>clamp(Math.min(innerWidth,innerHeight)*.074,22,48)
  const playing=()=>g.phase==='playing'&&!g.paused
  const contact=()=>h.state==='clinging'
  function pressLight(){
    if(contact())return false
    if(!beam.active)return beam.fromButton()
    beam.stop()
    return false
  }
  function releaseLight(){
    if(!beam.button||beam.activeTime>.29)beam.stop()
  }
  function clear(){
    const last=gesture
    gesture=null
    if(last&&last.owner.hasPointerCapture(last.id))last.owner.releasePointerCapture(last.id)
    physics.release();beam.stop()
    keys.clear();axis=padStroke=0;beamKey=false
    tapAt=wheelAt=-1;wheel=0;wheelSent=false
    canvas.style.cursor=''
  }
  function command(action){
    unlock()
    if(action==='sound'){game.emit('mute');return}
    if(action==='motion'){motion.toggle();return}
    if(action==='pause'){
      if(g.phase!=='playing')return
      clear();g.paused=!g.paused;game.emit('pause',g.paused)
    }else if(action==='play'||action==='restart'){
      clear()
      game.start()
    }else if(action==='home'){
      clear();game.reset()
    }else if(action==='shine'&&playing())pressLight()
  }
  document.querySelector('.intro .primary').addEventListener('pointerdown',unlock,{once:true})
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-action]')
    if(!button)return
    if(button!==torch||!e.detail)command(button.dataset.action)
    if(e.detail>0)button.blur()
  })
  function steer(pressed){
    if(!playing()||contact())return
    const x=steering[Array.from(keys).at(-1)]
    if(!x)return physics.coast()
    physics.lean(x,pressed)
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    const code=e.code
    if((steering[code]||vertical[code])&&playing()){
      e.preventDefault();g.input='keys'
      if(contact())brain.shake(steering[code]?'x':'y',steering[code]||vertical[code])
      else if(steering[code]){keys.add(code);steer(true)}
      else physics.snap(vertical[code])
    }else if(code==='KeyF'&&playing()){
      e.preventDefault();g.input='keys';beamKey=pressLight()
    }else if((code==='Escape'||code==='KeyP')&&g.phase==='playing')command('pause')
    else if(code==='KeyR'&&game.resultReady()){
      e.preventDefault();g.input='keys';command('restart')
    }else if(code==='Enter'&&!e.target.closest?.('button')){
      g.input='keys'
      if(g.paused)command('pause')
      else if(g.phase==='title'||game.resultReady())command('play')
    }
  })
  window.addEventListener('keyup',e=>{
    if(keys.delete(e.code))steer(false)
    if(e.code==='KeyF'&&beamKey){releaseLight();beamKey=false}
  })
  function startShake(a){
    a.mode='shake'
    a.strokeAxis=null
    a.samples=[{x:a.lastX,y:a.lastY,t:g.time}]
    canvas.style.cursor='grabbing'
  }
  function stroke(a,x,y){
    const trail=a.samples
    while(trail.length>1&&g.time-trail[0].t>.16)trail.shift()
    const sample={x,y,t:g.time}
    trail.push(sample)
    const dx=x-trail[0].x,dy=y-trail[0].y
    if(a.strokeAxis&&(a.strokeAxis==='x'?dx:dy)*a.strokeSign>0){
      a.samples=[sample]
      return
    }
    const horizontal=Math.abs(dx)>Math.abs(dy)
    const delta=horizontal?dx:dy
    if(Math.abs(delta)<strokeLength())return
    const sign=Math.sign(delta),axis=horizontal?'x':'y'
    if(a.strokeAxis!==axis||a.strokeSign!==sign){
      brain.shake(axis,sign)
      a.strokeAxis=axis;a.strokeSign=sign
    }
    a.samples=[sample]
  }
  function down(e){
    if(gesture||!e.isPrimary||e.button!==0||g.paused||g.ending)return
    const owner=e.currentTarget
    const button=owner===torch
    const x=e.clientX,y=e.clientY
    g.input=e.pointerType==='touch'?'touch':'mouse'
    if(g.phase==='title')command('play')
    else unlock()
    owner.setPointerCapture(e.pointerId)
    gesture={id:e.pointerId,owner,x,y,lastX:x,lastY:y,age:0,dx:0,dy:0,mode:'pending',
      button,wasOn:beam.active,snapped:false,peak:x,dir:0,motion:0,anchorX:x,anchorY:y,anchorAt:0}
    if(contact())startShake(gesture)
    else if(button){
      if(!beam.active)beam.fromButton()
      gesture.mode='beam'
    }else if(beam.button){
      beam.stop()
    }
  }
  function move(e){
    const a=gesture
    if(!a||e.pointerId!==a.id||!playing())return
    const x=e.clientX,y=e.clientY
    if(a.mode==='shake'){
      if(contact())stroke(a,x,y)
      a.lastX=x;a.lastY=y
      return
    }
    a.dx=x-a.x;a.dy=y-a.y
    const extent=Math.hypot(a.dx,a.dy)
    const threshold=clamp(distance()*.28,13,38)
    if(a.mode==='pending'&&extent>6){
      a.mode=Math.abs(a.dx)>.67*Math.abs(a.dy)?'lean':'flick'
      canvas.style.cursor='grabbing'
    }
    if(a.mode==='beam'&&!a.button){
      const side=Math.abs(x-a.anchorX)
      const swipe=side>strokeLength()&&side>Math.abs(y-a.anchorY)
      if(swipe){
        beam.stop()
        a.mode='lean'
        a.x=a.anchorX
      }else if(a.age-a.anchorAt>.14){
        a.anchorX=x;a.anchorY=y;a.anchorAt=a.age
      }
    }
    if(a.mode==='flick'&&Math.abs(a.dx)>Math.abs(a.dy)*.81)a.mode='lean'
    if(a.mode==='lean'){
      const sensitivity=distance()
      const delta=x-a.lastX
      const dir=Math.sign(delta)
      if(dir&&dir!==a.dir&&Math.abs(delta)>1.3){
        if(a.dir&&Math.abs(a.peak-a.x)>threshold)a.x=a.peak
        a.dir=dir
      }
      if(dir&&dir===a.dir)a.peak=x
      a.dx=x-a.x
      if(Math.abs(a.dx)>=threshold){
        const sign=Math.sign(a.dx)
        const power=clamp(Math.abs(a.dx)/sensitivity*1.65,.795,1)
        physics.lean(sign*power,sign!==a.motion)
        a.motion=sign
      }else if(!a.motion)physics.lean(a.dx/sensitivity*1.36)
    }
    if(a.mode==='beam'&&(!a.button||extent>11)){beam.aim(x,y);beam.button=false}
    if(!a.snapped&&extent>=threshold&&a.mode==='flick'&&a.age<.447){
      a.snapped=physics.snap(Math.sign(a.dy))
    }
    a.lastX=x;a.lastY=y
  }
  function end(e){
    const a=gesture
    if(!a||e.pointerId!==a.id)return
    if(e.type!=='pointerup'||!playing()){clear();return}
    if(e.clientX!==a.lastX||e.clientY!==a.lastY)move(e)
    gesture=null
    canvas.style.cursor=''
    if(a.mode==='shake')return
    const seconds=Math.max(.01,a.age)
    const extent=Math.hypot(a.dx,a.dy)
    if(a.mode==='beam'){
      if(!a.button||a.wasOn||extent>11||seconds>.29)beam.stop()
    }else if(a.mode==='lean'||a.mode==='flick'){
      if(a.mode==='lean'&&a.motion)physics.coast()
      else physics.release()
    }else if(seconds<.329){
      if(g.time-tapAt<.302){
        physics.snap()
        tapAt=-1
      }else tapAt=g.time
    }
  }
  for(const node of [canvas,torch]){
    node.addEventListener('pointerdown',down)
    node.addEventListener('pointermove',move)
    for(const name of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(name,end)
    node.addEventListener('contextmenu',e=>e.preventDefault())
  }
  canvas.addEventListener('wheel',e=>{
    if(!playing()||e.ctrlKey||gesture)return
    const horizontal=Math.abs(e.deltaX)>Math.abs(e.deltaY)
    if(!horizontal&&!contact())return
    e.preventDefault()
    const unit=e.deltaMode===1?16:e.deltaMode===2?innerWidth:1
    const delta=-(horizontal?e.deltaX:e.deltaY)*unit
    const key=horizontal?'x':'y'
    if(g.time-wheelAt>.148||wheel*delta<0||wheelAxis!==key){
      wheel=0;wheelSent=false
    }
    wheelAt=g.time;wheelAxis=key;g.input='mouse'
    wheel+=delta
    if(contact()){
      if(!wheelSent&&Math.abs(wheel)>=strokeLength()){
        brain.shake(key,Math.sign(wheel))
        wheelSent=true
      }
    }else{
      physics.lean(clamp(wheel/distance()*1.42,-1,1))
      physics.coast()
    }
  },{passive:false})
  function tick(dt){
    if(!gesture)return
    if(!playing()){clear();return}
    gesture.age+=dt
    if(gesture.mode==='pending'&&gesture.age>=.232&&!contact()&&!h.contactAt){
      if(beam.start(gesture.lastX,gesture.lastY))gesture.mode='beam'
    }
  }
  const padAim={x:.5,y:.74}
  function feedback(event,value){
    if(event==='grab'){
      beam.stop();keys.clear();tapAt=wheelAt=-1;axis=padStroke=0
      if(gesture)startShake(gesture)
    }
    if(event==='state'&&value==='leap'&&gesture?.mode==='shake'){
      const {lastX:x,lastY:y}=gesture
      Object.assign(gesture,{mode:'lean',x,y,peak:x,dir:0,motion:0})
    }
    if(event==='state'||event==='pause'||event==='reset')motion.sync()
    if(pad==null||g.input!=='pad'||reduced.matches||!playing())return
    const pulse=rumble[event]
    if(!pulse||event==='break'&&!value.hero)return
    const [duration,strongMagnitude,weakMagnitude]=pulse
    const actuator=navigator.getGamepads?.()[pad]?.vibrationActuator
    actuator?.playEffect?.('dual-rumble',{duration,strongMagnitude,weakMagnitude})?.catch(()=>{})
  }
  function poll(){
    if(pad==null)return
    const controller=navigator.getGamepads?.()[pad]
    if(!controller?.connected)return
    const pressed=i=>!!controller.buttons[i]?.pressed
    const edge=i=>pressed(i)&&!buttons[i]
    if(edge(9)||edge(0)&&(g.phase!=='playing'||g.paused)){
      g.input='pad'
      if(g.phase==='playing')command('pause')
      else if(!g.ending||game.resultReady())command('play')
    }else if(playing()&&!gesture){
      const stick=controller.axes[0]??0
      const x=pressed(14)?-1:pressed(15)?1:Math.abs(stick)<.19?0:clamp(stick*1.37,-1,1)
      if(contact()){
        const y=pressed(12)?-1:pressed(13)?1:controller.axes[1]??0
        const horizontal=Math.abs(x)>Math.abs(y)
        const power=horizontal?x:y
        const sign=Math.abs(power)>.55?Math.sign(power):0
        if(sign&&sign!==padStroke){
          g.input='pad';brain.shake(horizontal?'x':'y',sign)
        }
        padStroke=sign
        if(edge(0)||edge(2)){g.input='pad';brain.shake('buttons',edge(0)?-1:1)}
      }else if(Math.abs(x-axis)>.028||!x&&axis){
        g.input='pad'
        if(x)physics.lean(x)
        else physics.coast()
        axis=x
      }
      if(!contact()&&(edge(0)||edge(2))){g.input='pad';physics.snap()}
      if(edge(7)||edge(5)){
        g.input='pad';pressLight()
        padAim.x=h.side>0?.69:.29;padAim.y=.735
      }else if((pressed(7)||pressed(5))&&beam.active){
        const x=controller.axes[2]??0,y=controller.axes[3]??0
        if(Math.hypot(x,y)>.16){
          padAim.x=clamp(padAim.x+x*.012,.04,.96);padAim.y=clamp(padAim.y+y*.015,.08,.91)
          beam.aim(padAim.x*innerWidth,padAim.y*innerHeight)
        }
      }else if((buttons[5]||buttons[7])&&beam.active)releaseLight()
    }
    buttons=controller.buttons.map(b=>b.pressed)
  }
  window.addEventListener('gamepadconnected',e=>{pad=e.gamepad.index;buttons=[]})
  window.addEventListener('gamepaddisconnected',e=>{
    if(e.gamepad.index!==pad)return
    pad=null
    if(g.input==='pad'&&playing())command('pause')
  })
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&playing())command('pause')
  })
  return {command,tick,clear,poll,feedback}
}
