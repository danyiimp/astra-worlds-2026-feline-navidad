import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import {smooth} from './form.js'

class FocalPlane extends ShaderPass {
  constructor(camera){
    super({
      name:'Cinematic lens',
      uniforms:{
        tDiffuse:{value:null},zBuffer:{value:null},texel:{value:new T.Vector2()},
        clip:{value:new T.Vector2(camera.near,camera.far)},plane:{value:new T.Vector4(1,6.41,1.9,1.44)},
        lens:{value:new T.Vector2()},offset:{value:new T.Vector2()},pose:{value:new T.Matrix4()},hearth:{value:1},contact:{value:.68},
        pointer:{value:new T.Vector4()}
      },
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
      uniform sampler2D tDiffuse;
      uniform sampler2D zBuffer;
      uniform vec2 texel;
      uniform vec4 plane;
      uniform vec2 clip;
      uniform vec2 lens;
      uniform vec2 offset;
      uniform mat4 pose;
      uniform float hearth;
      uniform float contact;
      uniform vec4 pointer;
      varying vec2 v;
      float distanceToLens(vec2 uv) {
        float depth=texture2D(zBuffer,uv).r;
        return clip.x*clip.y/(clip.y-depth*(clip.y-clip.x));
      }
      vec3 viewPoint(vec2 uv,float z){
        return vec3(lens*(uv*2.-1.+offset),-1.)*z;
      }
      float scatter(vec3 start,vec3 ray,vec3 center,vec3 spread,float reach){
        vec3 delta=(center-start)*spread;
        vec3 axis=ray*spread;
        float inv=inversesqrt(dot(axis,axis));
        float t=dot(axis,delta)*inv;
        float dist2=max(0.,dot(delta,delta)-t*t);
        float enter=smoothstep(-1.5,1.5,t);
        float leave=smoothstep(-1.5,1.5,t-reach/inv);
        return exp(-dist2)*(enter-leave)*inv;
      }
      vec3 atmos(vec3 P){
        vec3 ray=mat3(pose)*normalize(P);
        vec3 start=pose[3].xyz;
        float reach=length(P);
        float fire=scatter(start,ray,vec3(-4.06,1.02,-2.83),vec3(.69,.73,.75),reach);
        float frost=scatter(start,ray,vec3(.31,2.77,-3.62),vec3(.574,.583,.656),reach);
        float path=max(0.,(start.z+4.42)/max(.001,-ray.z));
        vec2 pane=start.xy+ray.xy*path-vec2(.14,2.79);
        float bars=.83+.17*cos(pane.x*7.06+1.79*ray.y);
        return vec3(.092,.027,.005)*fire*hearth+vec3(.006,.026,.067)*frost*bars;
      }
      float occlusion(vec3 P,vec3 N){
        vec2 dir=vec2(.982,.189);
        float radius=min(.247,max(.056,-.045*P.z));
        float extent=clamp(radius/(-2.*P.z*lens.y*texel.y),6.,39.);
        float total=0.;
        for(int i=0;i<4;i++){
          float f=(float(i)+1.)*.25;
          vec2 uv=v+texel*dir*(1.72+f*f*extent);
          vec3 delta=viewPoint(uv,distanceToLens(uv))-P;
          float r=dot(delta,delta);
          float angle=dot(N,delta)*inversesqrt(r+.00002);
          total+=max(0.,angle-.148)*(1.-smoothstep(.0,radius*radius,r));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        return clamp(1.-total*.433*contact,.53,1.);
      }
      vec3 flashlight(vec3 P){
        vec2 screen=(v-pointer.xy)*vec2(lens.x/lens.y,1.);
        float d=length(screen)/max(.0065,texel.y*4.32);
        vec3 col=vec3(.014,1.,.817);
        float core=1.-smoothstep(.48,1.,d);
        vec3 ray=normalize(vec3(lens*(pointer.xy*2.-1.+offset),-1.));
        float r=length(P-ray*dot(ray,P));
        float halo=exp(-r*r*52.)+.21*exp(-r*r*12.);
        float edge=exp(-abs(r-.157*pointer.w)*145.);
        return pointer.z*(core*vec3(3.6,6.,5.)+col*(.366*halo+.839*edge+exp(-.788*d)*2.19));
      }
      void main(){
        float z=distanceToLens(v);
        vec3 P=viewPoint(v,z);
        vec3 dx=dFdx(P),dy=dFdy(P);
        vec3 normalView=normalize(cross(dx,dy));
        vec3 mist=atmos(P);
        if(pointer.z>.002)mist+=flashlight(P);
        float front=clamp(plane.x/z-1.,0.,1.4);
        float back=clamp(1.-plane.y/z,0.,1.);
        float screenScale=clamp(1./(texel.y*820.),.82,1.85);
        float coc=min(12.8,(front*plane.z+back*plane.w)*screenScale);
        vec3 center=texture2D(tDiffuse,v).rgb;
        float shade=1.;
        if(coc<2.1&&contact>0.&&abs(dx.z)+abs(dy.z)<.033*z){
          shade=mix(occlusion(P,normalView),1.,smoothstep(.63,2.1,coc));
        }
        if(coc<.26){
          gl_FragColor=vec4(center*shade+mist,1.);
          return;
        }
        float weight=1.;
        vec3 light=center;
        vec2 disk=vec2(1.,0.);
        const mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
        int count=coc>3.?16:6;
        vec2 stepSize=texel*coc/sqrt(float(count));
        for(int i=1;i<=16;i++){
          if(i>count)break;
          disk=turn*disk;
          vec2 pos=v+disk*sqrt(float(i))*stepSize;
          vec3 sampleLight=texture2D(tDiffuse,pos).rgb;
          float d=distanceToLens(pos);
          float same=1.-smoothstep(.0,1.1,abs((d-z)/z));
          float sparkle=clamp(dot(sampleLight,vec3(.27,.69,.04))-.66,0.,1.67);
          float k=(1.+sparkle*1.04)*(.083+.917*same);
          weight+=k;
          light+=k*sampleLight;
        }
        gl_FragColor=vec4(mix(center,light/weight,smoothstep(.22,1.,coc))*shade+mist,1.);
      }`
    })
    this.camera=camera
    this.material.depthTest=false
    this.material.depthWrite=false
    this.presets={
      opening:[.624,6.216,6.33,9.21],stage:[4.7,9.3,1.58,2.31],end:[3.8,6.6,4.14,6.2],
      flight:[2.78,6.76,3.8,8.78],fall:[2.15,3.389,6.7,10.86],perch:[3.132,5.566,6.4,8.16],chase:[2.33,4.862,4.3,9.3],
      glass:[.552,1.116,9.23,9.47],bough:[2.37,4.15,5.1,10.3],run:[2.33,4.862,4.3,9.3],portrait:[1.84,3.54,4.96,9.1]
    }
  }
  focus(name){
    this.uniforms.plane.value.fromArray(this.presets[name])
  }
  render(renderer,write,read){
    const p=this.camera.projectionMatrix.elements
    this.uniforms.lens.value.set(1/p[0],1/p[5])
    this.uniforms.offset.value.set(p[8],p[9])
    this.uniforms.pose.value.copy(this.camera.matrixWorld)
    this.uniforms.clip.value.set(this.camera.near,this.camera.far)
    this.uniforms.zBuffer.value=read.depthTexture
    this.uniforms.texel.value.set(1/read.width,1/read.height)
    super.render(renderer,write,read)
  }
}

function backdrop(scene,camera,renderer){
  const source=camera.clone()
  source.layers.set(2)
  const toRoom=new T.Matrix4(),toView=new T.Matrix4()
  const colorDepth=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const material=new T.ShaderMaterial({
    uniforms:{
      image:{value:colorDepth.texture},depth:{value:colorDepth.depthTexture},
      toRoom:{value:toRoom},toView:{value:toView}
    },
    depthFunc:T.AlwaysDepth,
    vertexShader:`
      varying vec2 ndc;
      void main(){
        ndc=position.xy;
        gl_Position=vec4(ndc,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 ndc;
      uniform sampler2D image;
      uniform sampler2D depth;
      uniform mat4 toRoom;
      uniform mat4 toView;
      void main(){
        vec4 ray=toRoom*vec4(ndc,0.,1.);
        vec2 screen=ray.xy/ray.w;
        vec2 uv=screen*.5+.5;
        float z=texture2D(depth,uv).r;
        vec4 clip=toView*vec4(screen,2.*z-1.,1.);
        gl_FragDepth=z>=1.?1.:.5*clip.z/clip.w+.5;
        gl_FragColor=texture2D(image,uv);
      }`
  })
  const plate=new T.Mesh(new T.PlaneGeometry(2,2),material)
  plate.visible=false;plate.frustumCulled=false;plate.renderOrder=-999
  scene.add(plate)
  let valid=false
  const size=new T.Vector2()
  function bake(){
    source.aspect=camera.aspect
    source.near=camera.near;source.far=camera.far
    source.position.copy(camera.position)
    const portrait=1-smooth(.53,1.42,camera.aspect)
    source.lookAt(-1.325,1.865,.798)
    const aperture=Math.max(.679,.793/camera.aspect)
    source.aspect=Math.max(1.22,camera.aspect*.59+.27)/aperture
    source.fov=Math.atan(aperture)*360/Math.PI
    source.updateProjectionMatrix();source.updateMatrixWorld()
    renderer.getDrawingBufferSize(size)
    const scale=1.237+.104*portrait
    const height=Math.min(2440,Math.ceil(size.y*scale))
    colorDepth.setSize(Math.min(3264,Math.ceil(height*source.aspect)),height)
    const original=renderer.getRenderTarget()
    renderer.setRenderTarget(colorDepth)
    renderer.render(scene,source)
    renderer.setRenderTarget(original)
    valid=true
  }
  function frame(enabled){
    plate.visible=enabled
    if(!enabled){camera.layers.enable(2);return}
    camera.layers.disable(2)
    if(!valid)bake()
    toRoom.multiplyMatrices(source.projectionMatrix,source.matrixWorldInverse)
    toRoom.multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    toView.copy(toRoom).invert()
  }
  return {frame,invalidate(){valid=false},release(){colorDepth.dispose();valid=false}}
}

export function rig(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.031
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const scene=new T.Scene()
  scene.matrixWorldAutoUpdate=false
  scene.background=new T.Color(0x0d1523)
  scene.fog=new T.FogExp2(0x1a1930,.026)
  const camera=new T.PerspectiveCamera(42,1,.034,38)
  camera.layers.enable(1)
  const background=backdrop(scene,camera,renderer)
  const u={time:{value:0},pixels:{value:720}}
  const depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture})
  const composer=new EffectComposer(renderer,target)
  composer.writeBuffer.samples=0
  composer.writeBuffer.depthTexture=null
  composer.writeBuffer.depthBuffer=false
  composer.addPass(new RenderPass(scene,camera))
  const focus=new FocalPlane(camera)
  composer.addPass(focus)
  const bloom=new UnrealBloomPass(new T.Vector2(640,360),.313,.719,1.176)
  const filter=bloom.materialHighPassFilter
  filter.fragmentShader=filter.fragmentShader.replace('float v = luminance( texel.xyz );',`
    if(any(isnan(texel))||any(isinf(texel))) texel=vec4(0.);
    texel.rgb=clamp(texel.rgb,vec3(0.),vec3(7.5));
    float v=luminance(texel.xyz);`)
  composer.addPass(bloom)
  const finish=new ShaderPass({
    uniforms:{tDiffuse:{value:null},time:u.time,black:{value:0},flash:{value:0}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D tDiffuse;
    uniform float time;
    uniform float black;
    uniform float flash;
    float hash(vec2 p){
      vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    void main(){
      vec2 uv=v-.5;
      float radial=dot(uv,uv);
      vec3 c=texture2D(tDiffuse,v).rgb;
      if(any(isnan(c))||any(isinf(c))) c=vec3(.014);
      float luma=dot(c,vec3(.21,.72,.07));
      float shoulder=smoothstep(.013,1.28,luma);
      c=mix(vec3(luma),c,mix(1.093,.964,shoulder));
      c*=mix(vec3(.81,.928,1.067),vec3(1.106,1.003,.951),smoothstep(.005,.446,luma));
      c*=1.096-.264*exp(-luma*6.37);
      c+=vec3(.0003,.0009,.0028)*exp(-luma*9.);
      c*=1.-.572*smoothstep(.06,.537,radial);
      float noise=(hash(gl_FragCoord.xy+fract(time)*514.1)+hash(gl_FragCoord.yx+time*129.)-1.);
      c+=noise*vec3(1.,.92,.8)*.012*(.06+sqrt(max(.0,luma)));
      c+=vec3(.0015,.0014,.0024)*exp(-luma*3.);
      gl_FragColor=vec4((max(c,vec3(.0))+flash)*(1.-black),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  finish.uniforms.time=u.time
  composer.addPass(finish)
  function release(){
    background.release()
    composer.renderTarget1.dispose();composer.renderTarget2.dispose()
    bloom.renderTargetBright.dispose()
    for(const target of [...bloom.renderTargetsHorizontal,...bloom.renderTargetsVertical])target.dispose()
  }
  function resize(){
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.55,Math.sqrt(2190000/(w*h)))
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
    composer.setPixelRatio(dpr);composer.setSize(w,h)
    bloom.setSize(w*dpr*.46,h*dpr*.46)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    u.pixels.value=h*dpr
    background.invalidate()
  }
  resize()
  window.addEventListener('resize',resize)
  return {scene,renderer,camera,u,composer,finish,bloom,focus,background,resize,release}
}
