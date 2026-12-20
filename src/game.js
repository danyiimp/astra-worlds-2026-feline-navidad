import {director} from './director.js'
import {magic} from './magic.js'
import {dynamics} from './dynamics.js'
import {hunter} from './hunter.js'
import {photography} from './camera.js'
import {attacks,Score} from './rules.ts'

export function play(world,output){
  const {view,glass,fairy,living}=world
  const fresh=()=>({clock:0,phase:'title',time:0,elapsed:0,wave:1,ending:null,outcome:null,after:0,shot:null,paused:false,
    hidden:false,next:0,current:'opening',slow:0,score:new Score(),lastAward:null,waveAt:0})
  const g={...fresh(),night:0,input:matchMedia('(pointer:coarse)').matches?'touch':'mouse'}
  let fx
  function emit(type,value) {
    if(type==='wave')g.waveAt=g.time
    if(type==='close')g.slow=.144
    if(type==='evade'||type==='fling'||type==='curious'){
      const kind=type==='evade'&&g.slow?'close':type
      g.lastAward={kind,points:g.score.earn(kind),at:g.time}
    }
    if(type==='drop'&&value.hero&&g.phase==='playing')g.score.streak=0
    if(type==='ending'&&g.outcome==='win')g.score.finish(alive(),value)
    fx?.event(type,value)
    output?.(type,value)
  }
  const physics=world.physics=dynamics(world.tree,glass,emit,world.gift)
  const brain=world.brain=hunter(world,emit)
  const h=brain.s,trunk=physics.trunk
  const photo=photography(world)
  fx=world.fx=magic(world,emit)
  function alive(){
    let count=0
    for(let i=0;i<3;i++)if(!glass.list[i].loose&&!glass.list[i].broken)count++
    return count
  }
  const sequence=director({g,h,brain,physics,world,alive},emit)
  const resultReady=()=>g.phase==='ending'&&g.after>=1.15
  function reset(){
    Object.assign(g,fresh())
    physics.reset()
    brain.reset()
    photo.reset()
    emit('reset')
  }
  function start(){
    if(g.phase!=='title'){reset();g.night++}
    g.phase='playing'
    sequence.enter()
  }
  function tick(dt) {
    if(g.paused)return
    if(g.slow>0){
      g.slow=Math.max(0,g.slow-dt)
      dt*=1-.64*Math.sin(g.slow/.144*Math.PI)
    }
    g.time+=dt
    fx.tick(dt)
    sequence.tick(dt)
    const minute=g.ending==='modern'?g.clock:g.ending?90:90*g.next/attacks.length
    g.clock+=Math.min(minute-g.clock,dt*(g.ending?6:3.1))
    photo.tick(dt,h)
  }
  function render(){
    view.renderer.info.reset()
    view.u.time.value=g.time
    living.update(g.time,g.clock)
    view.focus.uniforms.hearth.value=living.flame.intensity/10.4
    brain.draw()
    fairy.update(g.time)
    g.current=photo.update(g,h)
    view.focus.focus(g.current)
    fx.draw(g.time)
    glass.prepare(view.camera)
    view.scene.updateMatrixWorld()
    glass.mirror.draw(view.renderer,view.camera,glass.list,fairy.lights)
    view.background.frame(g.current==='stage')
    view.composer.render()
  }
  function stats(){
    return {phase:g.phase,elapsed:+g.elapsed.toFixed(3),wave:g.wave,angle:g.current,state:h.state,at:h.location,
      next:g.next,score:g.score.total,streak:g.score.streak,slide:+trunk.slide.toFixed(3),target:h.target,tilt:+trunk.tilt.toFixed(3),twist:+trunk.twist.toFixed(3),heat:+trunk.heat.toFixed(3),
      heirlooms:alive(),regular:glass.list.filter(o=>!o.broken&&!o.hero).length,
      position:h.feet.toArray().map(x=>+x.toFixed(3)),flight:h.flight?.kind??null,hits:h.hits,dodges:h.misses,
      close:h.clean,flings:h.flings,baits:h.baits,battery:fx.beam.charge,ending:g.ending,outcome:g.outcome,
      combo:h.state==='clinging'?{count:h.combo.count,goal:h.combo.goal,remaining:+(h.combo.duration-h.age).toFixed(3)}:null,
      shards:fx.shards.count,scattered:glass.list.filter(o=>o.loose).length,
      draws:view.renderer.info.render.calls,triangles:view.renderer.info.render.triangles}
  }
  reset()
  return {g,h,physics,brain,world,fx,start,reset,tick,render,stats,emit,alive,photo,resultReady}
}
