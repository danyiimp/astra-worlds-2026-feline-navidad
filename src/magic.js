import * as T from 'three'
import {pi,tau,cos,sin,random,vec,at,mesh,mat,group,basic,lamp,smooth,mix,clamp} from './form.js'
import {starburst} from './sparkle.js'

const rand=random(719)
const palette=[0xbb0a26,0xffbd3d,0x0cd69b,0xdd1122,0xffffc9,0x489ef2].map(c=>new T.Color(c))
function splinters(scene) {
  const size=864
  const geo=new T.OctahedronGeometry(1,0)
  const shiny=new T.MeshPhysicalMaterial({
    roughness:.163,clearcoat:1,metalness:.59,color:0xffffff,
    side:T.DoubleSide,flatShading:true,emissive:0x502718,emissiveIntensity:.414
  })
  const chips=at(scene,new T.InstancedMesh(geo,shiny,size))
  chips.frustumCulled=false;chips.count=0
  const glass=[],dummy=new T.Object3D(),color=new T.Color()
  const glitter=starburst(scene,size)
  function burst(b){
    const count=b.hero?77:49
    for(let i=0;i<count;i++){
      const d=rand(0,tau),speed=rand(.41,2.60)
      const portion=rand(.072,.296)
      const pos=b.position.clone().add(vec(rand(-.061,.061),rand(-.064,.074),rand(-.063,.059)))
      const velocity=vec(cos(d)*speed,rand(.29,3.54),sin(d)*speed).addScaledVector(b.speed,.221)
      glass.push({age:0,floor:false,phase:d,angular:vec(rand(-15,15),rand(-16,16),rand(-23,23)),pos,velocity,
        scale:vec(b.r*portion,b.r*rand(.046,.223),b.r*.0228),spin:vec(d,0,d*.637),tint:i%7?palette[b.type]:palette[4]})
    }
    if(glass.length>size)glass.splice(0,glass.length-size)
  }
  function tick(dt) {
    for(const chip of glass) {
      if(chip.floor)continue
      const {pos,spin,velocity,angular}=chip
      chip.age+=dt
      velocity.y-=9.81*dt
      pos.addScaledVector(velocity,dt)
      spin.addScaledVector(angular,dt)
      if(pos.y<.044){
        pos.y=.044
        velocity.y*=-.282;velocity.x*=.627;velocity.z*=.627;angular.multiplyScalar(.65)
        if(velocity.y<.26){
          chip.floor=true;spin.x=pi*.5;spin.z=chip.phase
        }
      }
    }
  }
  function draw(t) {
    chips.visible=glass.length>0
    if(!chips.visible)return
    chips.count=glass.length
    for(let i=0;i<glass.length;i++){
      const {pos,spin,tint,scale,phase,floor,age}=glass[i]
      dummy.position.copy(pos);dummy.rotation.set(spin.x,spin.y,spin.z)
      dummy.scale.copy(scale);dummy.updateMatrix()
      chips.setMatrixAt(i,dummy.matrix)
      const k=Math.pow(Math.max(0,cos(phase*23+t*(floor?1.342:17.221))),13)
      color.copy(tint).lerp(palette[4],k*.741).multiplyScalar(1+2.99*k)
      chips.setColorAt(i,color)
      glitter.set(i,pos,.098+.217*k,tint,k*(floor?.28:1.6)+.28*(1-smooth(.027,.897,age)))
    }
    chips.instanceMatrix.needsUpdate=true
    if(chips.instanceColor)chips.instanceColor.needsUpdate=true
    glitter.flush(glass.length)
  }
  return {burst,tick,draw,reset(){glass.length=0;chips.count=0;glitter.flush(0)},get count(){return glass.length}}
}

function shakeLoose(world){
  const count=84
  const flakes=starburst(world.scene,count)
  const needles=at(world.scene,new T.InstancedMesh(new T.OctahedronGeometry(),mat(0x298357,.72,.036,{emissive:0x083b20}),count))
  const seeds=random(6911)
  const flecks=Array.from({length:count},()=>({
    v:vec(seeds(-1.75,1.75),seeds(-.79,1.87),seeds(-1.1,1.24)),
    spin:seeds(-13,15),size:seeds(.025,.073),offset:seeds(0,tau)
  }))
  const tmp=new T.Object3D(),origin=vec()
  let age=2,power=1
  needles.frustumCulled=false
  function draw(){
    needles.visible=age<1.261
    needles.count=0
    if(!needles.visible){flakes.flush(0);return}
    for(const [i,{v,spin,size,offset}] of flecks.entries()){
      const t=age+.057
      const flutter=sin(offset+spin*t)
      tmp.position.copy(origin).addScaledVector(v,power*t/(1+t*.49))
      tmp.position.x+=.052*flutter
      tmp.position.y-=3.9*t*t
      tmp.rotation.set(t*spin,offset+age*7,flutter)
      tmp.scale.set(.006,size,.005).multiplyScalar(1-smooth(.914,1.26,t))
      tmp.updateMatrix()
      if(tmp.position.y>.041)needles.setMatrixAt(needles.count++,tmp.matrix)
      flakes.set(i,tmp.position,.052+size*1.83,palette[1],(1-smooth(.036,.693,t))*(.23+1.79*flutter**8))
    }
    needles.instanceMatrix.needsUpdate=true
    flakes.flush(age<.694?count:0)
  }
  return {hit(id,k=1){age=0;power=k;origin.copy(world.tree.branches[id].world)},reset(){age=2},tick(dt){age+=dt},draw}
}

function flashlight(world,emit){
  const {scene,view,living}=world
  const caster=new T.Raycaster(),ndc=new T.Vector2()
  caster.layers.enable(2)
  const contacts=[],normal=vec(),point=vec()
  const light=lamp(scene,0x53ffed,0,1.57,0,0,0)
  const trail=starburst(scene,16),color=new T.Color(0x2dffeb)
  const path=Array.from({length:16},()=>vec())
  const pointer=view.focus.uniforms.pointer.value
  const beam={active:false,charge:1,after:0,position:vec(),activeTime:0,locked:false,button:false}
  let recover=0,moved=false,alpha=0,auto=false,anchorTime=0
  function aim(x,y){
    auto=false
    ndc.set(2*x/innerWidth-1,1-2*y/innerHeight)
    pointer.x=x/innerWidth;pointer.y=1-y/innerHeight
    moved=true
  }
  function fromButton(){
    if(beam.locked){emit('locked');return false}
    const left=world.brain.s.side<0
    const target=point.set(left?-3.817:1.524,.031,left?2.871:2.564).project(view.camera)
    const success=start((target.x+1)*innerWidth*.5,(1-target.y)*innerHeight*.5,true)
    auto=success;anchorTime=0
    return success
  }
  function project(){
    caster.setFromCamera(ndc,view.camera)
    contacts.length=0
    caster.intersectObjects(living.targets,false,contacts)
    const hit=contacts[0]
    if(hit){
      beam.position.copy(hit.point)
      normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld)
    }else{
      caster.ray.at(8,beam.position)
      normal.copy(caster.ray.direction).negate()
    }
    point.copy(beam.position).addScaledVector(normal,.18)
    moved=false
  }
  function start(x,y,button=false){
    if(beam.locked||beam.charge<.12)return false
    if(!beam.active){
      emit('lure')
      beam.activeTime=0
    }
    beam.active=true;beam.button=button
    aim(x,y);project()
    for(const pos of path)pos.copy(point)
    return true
  }
  function stop(){
    beam.active=false;beam.button=false;auto=false
  }
  function ready(){
    return beam.active&&!beam.locked&&beam.charge>.115
  }
  function spend(){
    beam.charge=Math.max(0,beam.charge-.416)
    beam.after=1.144
    anchorTime=0
    beam.locked=true
  }
  function tick(dt){
    beam.after=Math.max(0,beam.after-dt)
    if(beam.active){
      beam.activeTime+=dt
      beam.charge=Math.max(0,beam.charge-dt*.392)
      anchorTime+=dt
      if(beam.button&&beam.locked&&anchorTime>.401)stop()
      recover=.583
      if(moved)project()
      if(!beam.charge){beam.locked=true;stop();emit('empty')}
    }else if(recover>0)recover-=dt
    else{
      beam.charge=Math.min(1,beam.charge+dt*.137)
      if(beam.charge>=.769)beam.locked=false
    }
    alpha=mix(alpha,beam.active?1:.76*smooth(.0,.473,beam.after),1-Math.exp(-dt*28))
    if(alpha>.004){
      for(let i=path.length-1;i>0;i--)path[i].copy(path[i-1])
      path[0].copy(point)
    }
  }
  function draw(t){
    if(beam.active&&!auto)project()
    else if(auto||beam.after>0){
      const target=normal.copy(beam.position).project(view.camera)
      pointer.x=(target.x+1)*.5;pointer.y=(target.y+1)*.5
    }
    pointer.z=alpha
    pointer.w=1+.128*sin(t*16.72)
    light.intensity=alpha*(.229+.031*sin(t*13.7))
    light.position.copy(point)
    const length=path[0].distanceTo(path.at(-1))
    if(alpha<.01||length<.127){trail.flush(0);return}
    for(const [i,p] of path.entries())trail.set(i,p,.157-i*.005,color,(1-i/path.length)*.62*alpha)
    trail.flush(path.length)
  }
  function reset(){
    stop();beam.charge=1;beam.after=0;beam.locked=false;beam.activeTime=0
    pointer.z=alpha=recover=0
  }
  return Object.assign(beam,{tick,draw,reset,start,stop,ready,aim,spend,fromButton})
}

function stardust(world){
  const sparks=starburst(world.scene,144)
  const trail=starburst(world.scene,48)
  const gold=new T.Color(0xffc15b),silver=new T.Color(0xfff3cf)
  const seed=random(2407)
  const motes=Array.from({length:144},()=>({
    phase:seed(0,1),x:seed(-3.3,3.3),z:seed(-1.6,1.3),rate:seed(.159,.376),turn:seed(0,tau)
  }))
  const p=vec(),steps=[]
  let age=-1
  function step(now,foot){
    const s=world.brain.s
    for(let i=0;i<5;i++){
      const side=(foot?.17:-.17)+seed(-.12,.12)
      steps.push({x:s.feet.x-sin(s.yaw)*.407+side*cos(s.yaw),z:s.feet.z-cos(s.yaw)*.407-side*sin(s.yaw),
        y:s.surface+.039,v:seed(.258,.682),time:now,offset:seed(-.16,.16)})
    }
  }
  function draw(){
    const s=world.brain.s
    const t=s.t
    let i=0
    while(steps.length&&t-steps[0].time>.458)steps.shift()
    for(const step of steps){
      const f=clamp((t-step.time)/.458)
      p.set(step.x+step.offset*f,step.y+step.v*f*(1-f),step.z+.068*f)
      trail.set(i++,p,.052+.08*(1-f),gold,(1-f)**2*.618)
    }
    trail.flush(i)
    if(age<0||age>7.23){sparks.flush(0);return}
    const glow=smooth(.19,1.317,age)*(1-smooth(5.1,7.23,age))
    for(const [j,m] of motes.entries()){
      const f=(m.phase+age*m.rate)%1
      const angle=m.turn+4*f
      const value=sin(pi*f)**2*(.044+.83*cos(angle*4)**10)*glow
      p.set(s.feet.x+m.x+.174*cos(angle),s.feet.y-.287+2.782*f,s.feet.z+m.z+.127*sin(angle))
      sparks.set(j,p,.086+.162*value,j%4?gold:silver,value)
    }
    sparks.flush(motes.length)
  }
  return {draw,step,light(){age=0},tick(dt){if(age>=0)age+=dt},reset(){age=-1;steps.length=0}}
}

function flourish(scene){
  const g=group(scene)
  const glow=starburst(g,26)
  const bright=new T.Color(0xffd879),snow=new T.Color(0xe4fffb)
  const arc=new T.RingGeometry(.963,1,44,1,.09,2.29)
  const arcs=[0,pi].map(theta=>{
    const meshArc=mesh(g,arc,basic(0xffde8a,2.27,{blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}))
    meshArc.rotation.z=theta
    return meshArc
  })
  const pos=vec()
  let age=2
  function draw(camera){
    g.visible=age<.481
    if(!g.visible)return
    g.quaternion.copy(camera.quaternion)
    const t=clamp(age/.48)
    const radius=.335+.398*(1-(1-t)**3)
    for(const [i,a] of arcs.entries()){
      a.rotation.z=i*pi+t*1.94
      a.scale.setScalar(radius)
      a.material.opacity=.85*(1-t)**3
    }
    for(let i=0;i<26;i++){
      const angle=i*2.39996+.4*t
      const r=radius*(.691+.461*cos(i*7.89)**2)
      pos.set(cos(angle)*r,sin(angle)*r+.14*t,0)
      glow.set(i,pos,(i%3?.178:.36)*(1-.68*t),i%4?bright:snow,1.164*(1-t))
    }
    glow.flush(26)
  }
  return {draw,reset(){age=2},tick(dt){age+=dt},show(p){age=0;g.position.copy(p)}}
}

export function magic(world,emit){
  const {view:{scene,camera},gift}=world
  world.scene=scene
  const shards=splinters(scene),debris=shakeLoose(world)
  const beam=flashlight(world,emit),flash=flourish(scene),dust=stardust(world)
  const glint=starburst(scene,7)
  const point=vec()
  let lid=-1,bump=-1,bonus=false
  function event(type,arg){
    if(type==='reset'){
      shards.reset();beam.reset();debris.reset();flash.reset();dust.reset()
      lid=bump=-1;bonus=false;gift.pivot.rotation.z=0
    }
    if(type==='bump'&&arg.opens)bump=0
    if(type==='open'){lid=0;bonus=false}
    if(type==='ending')bonus=false
    if(type==='gift')bonus=true
    if(type==='ending'&&arg!=='modern')dust.light()
    if(type==='pad')dust.step(world.brain.s.t,arg.foot)
    if(type==='close')flash.show(arg)
    if(type==='grab')debris.hit(arg)
    if(type==='fling')debris.hit(arg,1.96)
    if(type==='break')shards.burst(arg)
    if(type==='jingle')debris.hit(0,1.61)
  }
  function tick(dt){
    if(lid<0&&bump>=0){
      bump+=dt
      gift.pivot.rotation.z=.046*sin(bump*22)**2*Math.exp(-bump*10)
      if(bump>.654){bump=-1;gift.pivot.rotation.z=0}
    }
    if(lid>=0){
      lid+=dt
      gift.pivot.rotation.z=1.81*(1-Math.exp(-lid*7.56)*(cos(lid*12.3)+.58*sin(lid*12.3)))
    }
    shards.tick(dt);debris.tick(dt);beam.tick(dt);flash.tick(dt);dust.tick(dt)
  }
  function draw(t){
    shards.draw(t);debris.draw();flash.draw(camera);beam.draw(t);dust.draw()
    if(bonus&&!beam.locked){
      for(let i=0;i<7;i++){
        const a=t*3.1+i*tau/7
        point.copy(gift.catchPoint)
        point.x+=.352*sin(a)
        point.y+=.13*cos(a*2.39)+.062
        point.z+=.254*cos(a)
        glint.set(i,point,.24,palette[4],1.27*Math.pow(.5+.5*cos(a+5*t),4))
      }
      glint.flush(7)
    }else glint.flush(0)
  }
  return {shards,beam,event,tick,draw}
}
