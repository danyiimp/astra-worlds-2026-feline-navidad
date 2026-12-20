import {vec,sin,cos,mix,smooth,clamp} from './form.js'

export function photography(world){
  const {view:{camera},glass,cat,physics,tree}=world
  const p=vec(),q=vec(),v=vec()
  let pan,high,near,spread,impact,portrait=0,elevation=3.753,depth=7.389,down,ahead
  function reset(){
    high=1;pan=.204;near=0;spread=.53;impact=0
    tick(0,world.brain.s)
  }
  function tick(dt,h){
    const shift=h.flight?.where??h.location
    const perch=shift==='wardrobe'||h.location==='wardrobe'&&(h.flight?.kind==='attack'||h.state==='clinging'||h.flight?.kind==='miss')
    const alpha=rate=>1-Math.exp(-dt*rate)
    high=mix(high,perch?1:0,alpha(perch?6.6:3.64))
    portrait=1-smooth(.59,1.45,camera.aspect)
    elevation=mix(3.753,4.724,portrait)
    depth=7.389
    const pitch=Math.atan2(elevation-1.865,depth-.798)
    down=sin(pitch);ahead=cos(pitch)
    const focus=h.feet
    const flight=h.flight
    const target=flight?.landing
    const anticipation=flight?smooth(.045,.725,flight.age/flight.flight.duration):0
    const z=Math.max(focus.z,mix(focus.z,target?.z??focus.z,anticipation))
    const speed=h.state==='running'
    const side=focus.x+1.325+clamp(h.vel.x*(speed?.127:.041),-.69,.69)*(speed||flight?1:0)
    const forward=clamp(z+(speed?.159*Math.max(h.vel.z,0):0),-.35,3.72)
    const range=Math.max(3.94,(depth-forward)*ahead+(elevation-focus.y-.75)*down)
    const margin=(1.34+.296*h.run)/range
    const left=Math.min(-.241+.192*Math.min(0,physics.trunk.tilt/.288),side/range-margin)
    const right=Math.max(.236+.138*Math.max(0,physics.trunk.tilt/.288),side/range+margin)
    const cx=(left+right)*.5
    const width=Math.max(.342,(right-left)*.529)
    const front=smooth(1.121,3.256,forward+.281*h.hangPose+.438*h.run)
    near=mix(near,front,alpha(front>near?12.4:3.48))
    pan=mix(pan,cx,alpha(speed?9.8:5.48))
    spread=mix(spread,width,alpha(width>spread?15.6:3.17))
    impact=mix(impact,Math.min(1,h.land+.27*physics.trunk.energy),alpha(14))
  }
  function update(g,h){
    const {aspect}=camera
    const t=g.time
    const end=smooth(.281,1.318,g.after)
    const loss=g.ending==='modern'
    const title=g.phase==='title'?1:g.ending?0:1-smooth(.015,.804,g.elapsed)
    p.set(-1.325,elevation,depth)
    q.set(-1.325,1.865,.798)
    const vertical=.421+.048*high+.16*near+.061*portrait
    const narrow=1-smooth(.985,1.943,aspect)
    const centerX=pan*mix(.612,1,narrow)
    const centerY=.046+.036*high-.131*near-.054*portrait
    const kick=impact*.0031*sin(t*34)
    const width=spread+.019*(1-portrait)
    let aperture=Math.max(vertical,width/aspect)
    let offsetX=(centerX+kick)/(aperture*aspect)
    let offsetY=(centerY-.77*kick)/aperture
    if(title>0){
      p.lerp(v.set(mix(.247,-.491,portrait),mix(1.364,1.642,portrait),mix(3.017,3.291,portrait)),title)
      q.lerp(v.set(mix(.225,1.424,portrait)+.033*sin(t*.534),mix(2.093,1.26,portrait)+.055*cos(t*.62),-2.14),title)
      aperture=mix(aperture,Math.max(.526,(.474+.425*(1-portrait))/aspect),title)
      offsetX*=1-title;offsetY*=1-title
    }
    if(end>0){
      const size=loss?.82:.605
      const center=g.ending==='box'?world.gift.body.position:h.feet
      const y=loss?.96:.61
      v.set(loss?.342:center.x,center.y+y-.518,center.z)
      q.lerp(v,end)
      p.lerp(v.set(loss?1.172:center.x-.487,loss?2.466:1.817,loss?7.362:6.17),end)
      aperture=mix(aperture,Math.max(size*.496,(loss?.476:.273)/aspect),end)
      offsetX*=1-end;offsetY*=1-end
    }
    const shot=g.shot
    if(shot==='glass'){
      const orb=glass.list[0]
      q.copy(orb.position)
      const angle=1.338+.226*sin(.962*t)
      p.copy(q).add(v.set(sin(angle)*.811,.046,cos(angle)*.811))
      aperture=.402
    }else if(shot==='portrait'){
      cat.head.getWorldPosition(q)
      q.y-=.17
      p.copy(q).add(v.set(-1.731*h.side,.31,2.13))
      aperture=.306
    }else if(shot==='bough'){
      const center=cat.head.getWorldPosition(q)
      center.lerp(tree.branches[h.target].world,.22)
      q.y-=.128
      p.copy(q).add(v.set(-.31*h.side,.317,3.451))
      aperture=.348
    }else if(shot==='run'){
      q.copy(h.feet);q.y+=.531
      p.set(-1.36+.268*sin(t*.762),.404,6.73);aperture=.365
    }else if(shot==='flight'){
      q.copy(h.feet);q.y+=.652;q.x-=h.side*.14
      p.set(1.047,2.963,5.013)
      aperture=.307
    }else if(shot==='fall'){
      q.set(-.15,.823,2.114)
      p.set(1.22,1.084,4.478)
      aperture=.392
    }else if(shot==='perch'){
      q.copy(h.feet);q.y+=.548
      p.set(1.157,3.381,1.158)
      aperture=.242
    }else if(shot==='chase'){
      q.copy(h.feet);q.y+=.483
      p.set(-1.36,.389,6.557)
      aperture=.369
    }
    camera.near=.049
    camera.position.copy(p)
    camera.fov=Math.atan(aperture)*360/Math.PI
    camera.lookAt(q)
    camera.updateProjectionMatrix()
    if(!shot){
      camera.projectionMatrix.elements[8]=offsetX
      camera.projectionMatrix.elements[9]=offsetY
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    camera.updateMatrixWorld()
    return shot??(g.ending?'end':title>0?'opening':'stage')
  }
  return {tick,reset,update}
}
