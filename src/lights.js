import * as T from 'three'
import {compact,tau,sin,cos,clamp,vec,at,mesh,mat,group,basic,lamp,random} from './form.js'

export const BEACONS=7
const palette=[0xffb03e,0xffdb77,0xff8a35,0xffd686,0xffcd6e,0xff9a27,0xffd279,0xffdf8a].map(c=>new T.Color(c))
const rand=random(659)
function wire(p,strands) {
  const links=strands.flatMap(s=>s.points)
  const n=links.length
  const pos=new T.BufferAttribute(new Float32Array(n*5*3),3)
  const normal=new T.BufferAttribute(new Float32Array(n*5*3),3)
  const indices=[]
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage))
  let base=0
  for(const {points} of strands){
    for(let i=0;i<points.length;i++){
      const link=points[i]
      link.prev=points[Math.max(0,i-1)].v
      link.next=points[Math.min(i+1,points.length-1)].v
      link.arc=(Math.cosh(.81)-Math.cosh(1.62*(link.f-.5)))*2.87*link.droop
      link.side=.029*(cos(link.f*tau)-1)
      if(i===points.length-1)continue
      for(let j=0;j<5;j++){
        const a=base+5*i+j,b=base+5*i+(j+1)%5
        indices.push(a,b,a+5,b,b+5,a+5)
      }
    }
    base+=points.length*5
  }
  geo.setIndex(indices)
  const m=mat(0x413420,.37,.45,{side:T.DoubleSide})
  const obj=mesh(p,geo,m)
  obj.frustumCulled=false;obj.castShadow=false
  const forward=vec(0,0,1),tangent=vec(),around=vec(),across=vec(),east=vec(1,0,0)
  const radial=Array.from({length:5},(_,i)=>[cos(i*tau/5),sin(i*tau/5)])
  return ()=>{
    for(let i=0;i<n;i++){
      const {v,next,prev}=links[i]
      tangent.subVectors(next,prev).normalize()
      around.crossVectors(tangent,Math.abs(tangent.z)<.982?forward:east).normalize()
      across.crossVectors(tangent,around)
      for(let j=0;j<5;j++){
        const [c,s]=radial[j]
        const x=around.x*c+across.x*s,y=around.y*c+across.y*s,z=around.z*c+across.z*s
        pos.setXYZ(5*i+j,v.x+x*.0046,v.y+y*.0046,v.z+z*.0046)
        normal.setXYZ(5*i+j,x,y,z)
      }
    }
    pos.needsUpdate=normal.needsUpdate=true
  }
}
function glints(root,count,u){
  const pos=new T.BufferAttribute(new Float32Array(count*3),3)
  const sizes=new T.BufferAttribute(new Float32Array(count),1)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('size',sizes)
  geo.setAttribute('tint',color)
  const m=new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
    uniform float pixels;
    attribute float size;
    attribute vec3 tint;
    varying vec3 hue;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_PointSize=clamp(size*pixels/-mv.z,3.,410.);
      hue=tint;
      mv.z+=.029;
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader:`
    varying vec3 hue;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=length(p);
      if(r>1.) discard;
      float corona=.67*exp(-r*9.5)+.086*exp(-r*3.35);
      float star=pow(max(0.,1.-abs(p.x*p.y)*19.),13.)*.158*exp(-r*4.45);
      float f=(corona+star)*(1.-smoothstep(.72,1.,r));
      gl_FragColor=vec4(hue*f,1.);
    }`
  })
  const o=at(root,new T.Points(geo,m))
  o.frustumCulled=false;o.renderOrder=9
  return {set(i,v,r,c,intensity){
    pos.setXYZ(i,v.x,v.y,v.z)
    sizes.setX(i,r);color.setXYZ(i,c.r*intensity,c.g*intensity,c.b*intensity)
  },commit(){pos.needsUpdate=sizes.needsUpdate=color.needsUpdate=true}}
}
export function fairyLights(scene,tree,u,beacons) {
  const root=group(scene)
  const strands=[],lights=[]
  function run(anchors,droop,density=3.7){
    const points=[]
    for(let k=1;k<anchors.length;k++){
      const left=tree.branches[anchors[k-1]],right=tree.branches[anchors[k]]
      const length=left.world.distanceTo(right.world)
      const n=Math.max(2,Math.round(length*density))
      for(let j=0;j<n*3;j++){
        const f=j/(n*3),v=vec()
        const link={left,right,length,droop:Math.min(left.id===6&&right.id===3?.257:droop,length*.34),f,v}
        if(j%3===0){
          const id=lights.length
          lights.push({id,v:vec(),link,seed:rand(0,tau),r:rand(.011,.017),color:palette[id%8]})
        }
        points.push(link)
      }
    }
    const tip=tree.branches[anchors.at(-1)]
    points.push({left:tip,right:tip,length:0,droop:0,f:1,v:vec()})
    strands.push({points})
  }
  run([6,3,8,4,0,2,7,6],.118,4.8)
  run([4,1,5,9],.096,4.9)
  for(let i=0;i<9;i++){
    const ring=tree.branches.filter(b=>b.id>9&&Math.abs(b.path.points[0].y-.936-.355*i)<.092)
    const ids=ring.map(b=>b.id)
    if(ids.length)run([...ids,ids[0]],.115,2.93)
  }
  const drawWire=wire(root,strands)
  const bulbs=at(root,new T.InstancedMesh(new T.SphereGeometry(1,7,5),basic(0xffffff),lights.length))
  const caps=at(root,new T.InstancedMesh(new T.CylinderGeometry(.01,.012,.023,compact?3:5),mat(0x654222,.46,.39),lights.length))
  caps.frustumCulled=bulbs.frustumCulled=false
  const glows=glints(root,lights.length,u)
  const pool=lamp(scene,0xffbb65,.53,1.938,-.75,2.269,2.361)
  const pool2=lamp(scene,0xffbf5b,.41,1.92,-1.85,1.586,2.438)
  const col=new T.Color()
  for(const light of lights){
    const {seed,r}=light
    const direction=new T.Quaternion().setFromEuler(new T.Euler(sin(seed)*.529,0,cos(seed)*.45))
    light.cap=new T.Matrix4().makeRotationFromQuaternion(direction)
    light.bulb=light.cap.clone().scale(vec(r*1.12,r*1.585,r*1.12))
    light.stem=vec(0,1,0).applyQuaternion(direction).multiplyScalar(-.011)
    light.offset=vec(0,1,0).applyQuaternion(direction).multiplyScalar(-.029)
  }
  function curvePoint({v,f,left,right,length,arc,side}){
    v.lerpVectors(left.world,right.world,f)
    const slack=clamp(1+(length-left.world.distanceTo(right.world))*2.5,.04,1.53)
    const grab=left.load+right.load
    v.y-=arc*slack/(1+grab*.526)
    v.z+=side/(1+grab)
  }
  function update(t){
    for(const strand of strands)for(const link of strand.points)curvePoint(link)
    drawWire()
    const near=(strands[0].points.length-1)/3
    for(const l of lights){
      const {id,link,color,seed,v}=l
      const power=1+.205*sin(t*2.7+seed+id)+.117*cos(t*4.673+id)
      col.copy(color).multiplyScalar(power*4.57)
      v.copy(link.v).add(l.stem)
      caps.setMatrixAt(id,l.cap.setPosition(v))
      v.add(l.offset)
      bulbs.setMatrixAt(id,l.bulb.setPosition(v))
      bulbs.setColorAt(id,col)
      glows.set(id,v,id<near?.358:.291,color,power*.94)
    }
    for(let i=0;i<beacons.length;i++)beacons[i].copy(lights[Math.floor((i+.34)*near/beacons.length)].v)
    pool.position.copy(tree.branches[0].world);pool.position.z+=.16
    pool2.position.copy(tree.branches[6].world);pool2.position.z+=.16
    caps.instanceMatrix.needsUpdate=bulbs.instanceMatrix.needsUpdate=bulbs.instanceColor.needsUpdate=true
    glows.commit()
  }
  update(0)
  return {root,lights,update,strands}
}
