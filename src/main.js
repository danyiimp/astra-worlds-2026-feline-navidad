import {interfaceLayer} from './hud.js'
import {soundscape} from './sound.js'
import {rig} from './lens.js'
import {room} from './room.js'
import {spruce} from './spruce.js'
import {fairyLights,BEACONS} from './lights.js'
import {glassware} from './glass.js'
import {newton} from './newton.js'
import {vec} from './form.js'
import {play} from './game.js'
import {STEP} from './dynamics.js'
import {input} from './input.js'

const canvas=document.getElementById('world')
const cover=document.getElementById('cover')
function missingGraphics(){
  cover.querySelector('p').textContent='Enable WebGL 2 to play Feline Navidad.'
  cover.querySelector('.warming')?.remove()
}
canvas.addEventListener('webglcontextcreationerror',missingGraphics)
await cover.querySelector('img').decode().catch(()=>{})
await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
const view=canvas.getContext('webgl2',{antialias:false,powerPreference:'high-performance',alpha:false})?rig(canvas):null
if(view)boot(view)
else missingGraphics()
function boot(view){
  const {scene,u}=view
  const living=room(scene,u)
  const beacons=Array.from({length:BEACONS},()=>vec())
  const tree=spruce(scene,living.F,u,beacons)
  const glass=glassware(scene,living.F,tree)
  const fairy=fairyLights(scene,tree,u,beacons)
  const cat=newton(scene,living.F)
  const world={view,living,gift:living.gift,tree,glass,fairy,cat}
  const sound=soundscape()
  let hud,controls
  const game=play(world,(event,data)=>{
    sound.event(event,data)
    hud?.event(event,data)
    controls?.feedback(event,data)
  })
  hud=interfaceLayer(game,sound)
  const {g}=game
  controls=input(game,canvas,sound.unlock)
  living.update(0,0)
  glass.bake(view.renderer,cat,u)
  living.partition()
  scene.traverse(o=>{if(o.isLight)o.layers.enable(2)})
  view.renderer.info.autoReset=false
  const interval=1000/60
  let last=0,next=0,remainder=0,frozen=false,lost=false,dirty=true
  function step(seconds){
    remainder+=seconds
    while(remainder>=STEP-1e-10){
      controls.tick(STEP)
      game.tick(STEP)
      remainder-=STEP
    }
  }
  function draw(){
    sound.update(g,game.h,glass.list)
    game.render()
    hud.update()
    if(cover.isConnected)cover.remove()
    window.framesRendered=(window.framesRendered||0)+1
  }
  function frame(t){
    requestAnimationFrame(frame)
    if(frozen||lost)return
    if(t<next-1.6&&!dirty)return
    const dt=last?Math.min(.125,(t-last)*.001):0
    last=t
    next=Math.max(next+interval,t+1)
    controls.poll()
    if(!g.paused){
      step(dt)
      draw()
    }else if(dirty)draw()
    dirty=false
  }
  window.addEventListener('resize',()=>{dirty=true;game.photo.tick(0,game.h)})
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault()
    lost=true
    glass.release();view.release()
    if(g.phase==='playing'&&!g.paused)controls.command('pause')
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    view.background.frame(false)
    view.renderer.shadowMap.needsUpdate=true
    glass.bake(view.renderer,cat,u)
    view.background.invalidate();dirty=true;lost=false;last=next=0
  })
  if(new URLSearchParams(location.search).has('studio')){
    window.showcase={game,controls,world,sound,hud,stats:game.stats,hold(on=true){frozen=on;last=next=0},
      advance(seconds){frozen=true;step(seconds);draw();return game.stats()},
      seek(seconds,mode='play',shot=null){
        frozen=true;remainder=0;controls.clear();game.reset()
        g.night=0
        if(mode==='play')game.start()
        g.shot=shot
        step(seconds);draw()
        return game.stats()
      }}
  }
  requestAnimationFrame(frame)
}
