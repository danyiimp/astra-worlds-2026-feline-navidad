import {clamp,sin,vec} from './form.js'
import {attacks} from './rules.ts'

const svg=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const icon={
  sound:svg('<path d="M3 9h4l5-4v14l-5-4H3zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.25 9.25 0 0 1 0 13"/>'),
  muted:svg('<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5.5 6M16 15l5.5-6"/>'),
  play:svg('<path fill="currentColor" stroke="none" d="M5 4Q5 1.7 7.2 3L21 11q1.6 1 0 2L7.2 21Q5 22.3 5 20Z"/>'),
  pause:svg('<path stroke-width="3.5" d="M8 5.5v13M16 5.5v13"/>'),
  rewind:svg('<path d="M3 11a9 9 0 1 1 2.5 7M3 4v7h7"/>'),
  swipe:svg('<path d="M2 5h20m-3-3 3 3-3 3M5 2 2 5l3 3M5 15l4 4V10a1.6 1.6 0 0 1 3.2 0v4l5 1q2 .5 1 4l-1 3H9l-5-5q-1-2 1-2Z"/>'),
  flashlight:svg('<path d="M5.2 11.6l6.5-6.5 2.5 2.5v3.2l6.7 6.7q1.1 1.1 0 2.1l-1.6 1.6q-1 1-2.1 0l-6.7-6.7H7.9zM8 14l6-6M13.8 15.2l1.1-1.1M6.6 6.6 4 4M10 3V1.6M3 10H1.5"/>'),
  home:svg('<path d="M3 11 12 3l9 8v9H14v-6h-4v6H3z"/>'),
  star:svg('<path d="M12 1.4 15 8l7.2.9-5.3 5.2 1.4 7.6-6.3-3.6-6.3 3.6 1.4-7.6-5.3-5.2L9 8z" fill="#ffce6c" stroke="#fff1c8" stroke-width="1"/>'),
  left:svg('<path d="M21 12H3m7-7-7 7 7 7M15 5l-7 7 7 7" stroke-width="2.1"/>'),
  arrow:svg('<path d="M12 20V4m-7 7 7-7 7 7" stroke-width="2.9"/>'),
  check:svg('<path d="m5 12 5 5L20 6" stroke-width="3"/>'),
  shake:svg('<path d="M6 17V4M2 8l4-4 4 4M18 7v13m-4-4 4 4 4-4" stroke-width="2.2"/>'),
  paw:svg('<g fill="currentColor" stroke="none"><ellipse cx="9" cy="5.6" rx="2.5" ry="3.6" transform="rotate(-13 9 5.6)"/><ellipse cx="15.3" cy="5.6" rx="2.4" ry="3.6" transform="rotate(13 15.3 5.6)"/><ellipse cx="4.1" cy="10" rx="2.2" ry="3.2" transform="rotate(-25 4.1 10)"/><ellipse cx="20" cy="10" rx="2.2" ry="3.2" transform="rotate(25 20 10)"/><path d="M5 16c3-4 4-6 7-6s4.3 2 7 6c2.4 4 .1 7-4.1 5a8 8 0 0 0-5.8 0C5 23 2.4 20 5 16"/></g>'),
  sparkle:svg('<path d="M12 1c1.4 8.3 2.7 9.6 11 11-8.3 1.4-9.6 2.7-11 11C10.6 14.7 9.3 13.4 1 12 9.3 10.6 10.6 9.3 12 1Z" stroke="none" fill="currentColor"/>')
}

const bauble=(id,[light,base,dark],engraving)=>`<svg class="keepsake" viewBox="0 0 36 49" aria-hidden="true">
  <defs><radialGradient id="glass${id}" cx=".37" cy=".29" r=".72"><stop stop-color="${light}"/><stop offset=".39" stop-color="${base}"/><stop offset=".83" stop-color="${dark}"/><stop offset="1" stop-color="${base}"/></radialGradient></defs>
  <g stroke="#ffdfa1" stroke-width="1.42" fill="none">
    <path d="M18 0v7m-2.9 5a3 3 0 1 1 5.8 0"/><path d="M13 11h10v5H13z" fill="#dca450"/>
    <circle cx="18" cy="30" r="15" fill="url(#glass${id})"/>
    <path d="${engraving}" stroke-width="1.14"/><path d="M6 37q12 4 24 0" opacity=".8"/>
  </g><ellipse cx="11" cy="23" rx="2.4" ry="3.3" transform="rotate(39 11 23)" fill="#fff8d9"/>
</svg>`
const rack=[
  bauble(0,['#ffab98','#ea233d','#960f21'],'M5 25q13 6 26 0M18 24l2 5 4 1-4 1-2 5-2-5-4-1 4-1z'),
  bauble(1,['#fff4bf','#ffac30','#a83a0a'],'M17 15c-16 9 6 19-1 30M19 15c-1 9 17 20 3 29M14 16C-1 25 14 32 11 43M22 16c12 7 8 21 3 26'),
  bauble(2,['#afffdc','#00ae7f','#005948'],'M18 21v17m-7-13 14 9m-14 0 14-9M9 29h18')
].join('')
const endings={
  silent:['Silent Night','The tree made it to midnight.'],
  modern:['Game over','All three ornaments broke.'],
  box:['Boxing Day','The best gift was the box.']
}
const words={close:'Perfect!',evade:'Dodged!',curious:'Distracted!',fling:'Shaken off!'}
const night=['I','II','III']
const key='feline-navidad.best'
const playButton=label=>`<button class="primary" data-action="play">${icon.play}<span>${label}</span></button>`
const instructions=[
  [icon.swipe,'Dodge away from Newton','Swipe as he jumps, even without arrows.','Drag or use ← → or A / D, even without a hint.','Dodge with the left stick, even without arrows.'],
  [icon.shake,'Shake him off','Swipe up and down fast in one motion.','Drag up and down fast or alternate ↑ and ↓.','Flick the stick up and down or alternate A and X.'],
  [icon.flashlight,'Distract','Hold and drag the light as he crouches.','Press F or drag the flashlight.','Hold RT and aim with the right stick.']
]

export function interfaceLayer(game,sound){
  const host=document.createElement('main')
  host.id='hud'
  document.body.appendChild(host)
  const {g,h,fx:{beam}}=game
  host.innerHTML=`
    <div class="status">
      <div class="count" role="img">${rack}</div>
      <div class="progress"><div><strong class="wave"></strong><span class="attack"></span></div>
        <div class="track">${attacks.map(a=>`<i data-wave="${a.wave}"></i>`).join('')}</div>
      </div>
    </div>
    <div class="switches">
      <button class="tool sound" data-action="sound" aria-label="Mute">${icon.sound}</button>
      <button class="tool pause" data-action="pause" aria-label="Pause">${icon.pause}</button>
    </div>
    <section class="intro">
      ${document.querySelector('#cover .sprig').outerHTML}
      <h1>Feline <em>Navidad</em></h1>
      <p>You’re the tree. Save the ornaments!</p>
      ${playButton('Play')}
    </section>
    <section class="ending" aria-live="polite">
      <div class="result-line"></div>
      <h2></h2><p></p><div class="tally"></div>
      <button class="primary" data-action="restart" aria-keyshortcuts="Enter R">${icon.rewind}<span>Play again</span></button>
    </section>
    <section class="pause-screen" aria-label="Game paused">
      <h2>Paused</h2>
      <div class="guide">${instructions.map(([art,name,help])=>`<div>${art}<div><strong>${name}</strong><p>${help}</p></div></div>`).join('')}</div>
      <p class="warning">If he grabs again, add one more shake.<br>Wild swings can break the glass.</p>
      <button class="motion" data-action="motion" aria-pressed="false" hidden>Shake phone · Off</button>
      <div class="actions">
        <button class="tool" data-action="restart" aria-label="Restart">${icon.rewind}</button>
        <button class="primary" data-action="pause">${icon.play}Resume</button>
        <button class="tool" data-action="home" aria-label="Title screen">${icon.home}</button>
      </div>
    </section>
    <div class="score" aria-label="Score">${icon.star}<strong>0</strong><span></span></div>
    <div class="cue" role="status"><div class="gesture"></div><span></span><div class="strokes" role="img"></div><i></i></div>
    <div class="target" aria-hidden="true">${icon.sparkle}</div>
    <button class="torch" data-action="shine" aria-label="Flashlight" aria-pressed="false">
      <svg viewBox="0 0 64 64" class="battery" aria-hidden="true"><circle cx="32" cy="32" r="28" pathLength="100"/></svg>
      ${icon.flashlight}
    </button>`
  const el=name=>host.querySelector('.'+name)
  const count=el('count'),wave=el('wave'),attack=el('attack'),audio=el('sound'),torch=el('torch')
  const battery=el('battery').firstChild,rackIcons=[...count.children],steps=[...el('track').children]
  const cue=el('cue'),target=el('target'),gesture=el('gesture'),label=cue.querySelector('span')
  const strokes=el('strokes'),motion=el('motion')
  const score=el('score'),number=score.querySelector('strong'),chain=score.querySelector('span')
  const pin=vec()
  let status='',index=-1,alive=-1,active=false,charge=-1,pressure=false,total=-1,best=0
  let hint='',broken=-1,empty=-1,streak=-1
  try{best=Number(localStorage.getItem(key))||0}catch{}
  function event(type,arg){
    if(type==='reset'){hint=null;index=alive=total=streak=-1;broken=empty=-1}
    if(type==='ending'){
      show('')
      const lost=g.outcome==='loss'
      const record=!lost&&g.score.total>best
      if(record){
        best=g.score.total
        try{localStorage.setItem(key,String(best))}catch{}
      }
      const result=el('ending')
      const points=g.score.total.toLocaleString('en-US')
      result.dataset.outcome=g.outcome
      result.querySelector('h2').textContent=endings[arg][0]
      result.querySelector('p').textContent=endings[arg][1]
      result.querySelector('button span').textContent=lost?'Try again':'Play again'
      el('result-line').innerHTML=lost?`${icon.paw} Newton wins`:`${icon.star} ${points} <span>${record?'New best':'Best '+best.toLocaleString('en-US')}</span>`
      el('tally').textContent=lost?`Wave ${night[g.wave-1]}  ·  ${h.misses} dodged  ·  ${points} pts`:
        `${game.alive()} of 3 safe  ·  ${h.misses} dodged  ·  ${h.flings} shaken off  ·  ${h.baits} lured`
    }
    if(type==='break'&&arg.hero)broken=g.time
    if(type==='empty'||type==='locked')empty=g.time
    if(type==='mute'){
      audio.innerHTML=sound.enabled?icon.sound:icon.muted
      audio.setAttribute('aria-label',sound.enabled?'Mute':'Unmute')
    }
    if(type==='pause'){
      const column=g.input==='pad'?4:g.input==='touch'?2:3
      el('guide').querySelectorAll('p').forEach((p,i)=>{p.textContent=instructions[i][column]})
      update()
    }
  }
  function show(kind,copy='',art=''){
    const text=kind+copy
    if(hint!==text){
      hint=text;cue.className='cue '+kind;cue.toggleAttribute('data-visible',!!kind)
      label.textContent=copy
      gesture.innerHTML=art
    }
  }
  function showShake(){
    const c=h.combo
    const phone=motion.getAttribute('aria-pressed')==='true'
    const action=g.input==='keys'?'Alternate':g.input==='pad'||phone?'Shake fast':g.input==='mouse'?'Drag fast':'Swipe fast'
    show('grip',!c.count&&h.age-c.slowAt<.5?'Faster!':action)
    cue.style.setProperty('--remaining',String(clamp(1-h.age/c.duration)))
    const axis=c.count?c.axis:'y'
    const start=c.count%2?c.last:c.count?-c.last:-1
    const id=[axis,start,c.count,c.goal].join('/')
    if(strokes.dataset.id===id)return
    strokes.dataset.id=id
    strokes.setAttribute('aria-label',`${c.count} of ${c.goal} shakes, alternate ${axis==='x'?'left and right':axis==='buttons'?'A and X':'up and down'}`)
    strokes.innerHTML=Array.from({length:c.goal},(_,i)=>{
      const sign=i%2?-start:start
      const dir=axis==='x'?(sign<0?'west':'east'):(sign<0?'up':'down')
      const symbol=axis==='buttons'?(sign<0?'A':'X'):icon.arrow
      return i<c.count?`<b class="hit">${icon.check}</b>`:`<b class="${dir}${i===c.count?' next':''}">${symbol}</b>`
    }).join('')
  }
  function prompts(){
    const aimed=g.next<2&&h.flight?.kind==='attack'
    if(aimed){
      pin.copy(h.aim).project(game.world.view.camera)
      const phase=clamp((h.contactAt-h.t)/(h.contactAt-h.commit))
      target.style.left=(pin.x+1)*50+'%'
      target.style.top=(1-pin.y)*50+'%'
      target.style.transform=`translate(-50%,-50%) scale(${.63+.674*phase}) rotate(${phase*72}deg)`
      target.style.opacity=String(Math.min(1,phase*5+.38))
    }else if(target.style.opacity!=='0')target.style.opacity='0'
    if(h.state==='clinging')return showShake()
    if(pressure)return show('danger','Let it settle',icon.paw)
    if(aimed){
      const left=h.side>0
      const dir=left?'left':'right'
      const copy=g.input==='keys'?(left?'Press ←':'Press →'):g.input==='pad'?'Dodge '+dir:(g.input==='mouse'?'Drag ':'Swipe ')+dir
      const moved=game.physics.sinceSwipe<h.t-h.commit&&game.physics.trunk.want*h.side<-.124
      if(!moved)return show(dir,copy,icon.left)
      return show('')
    }
    if(broken>0&&g.time-broken<1.17)return show('danger','Glass broken',icon.paw)
    if(g.lastAward&&g.time-g.lastAward.at<.889){
      const {kind,points}=g.lastAward
      return show('award '+kind,words[kind]+'  +'+points,kind==='curious'?icon.flashlight:icon.sparkle)
    }
    if(g.time-g.waveAt<1.58&&g.wave>1)return show('chapter',g.wave===3?'Final wave':'Wave II',icon.sparkle)
    if(g.next===0&&g.elapsed<1.98)return show('chapter','Keep one safe till midnight',icon.sparkle)
    if(beam.active&&beam.ready())return show('light','Lead him away',icon.flashlight)
    if(empty>0&&g.time-empty<1.121)return show('wait','Recharging',icon.flashlight)
    if(g.next===attacks.length-1&&!beam.locked&&(h.state==='preparing'||h.location==='side'))return show('light','Light up the red gift',icon.flashlight)
    if((g.next===3||g.next===6)&&!h.baits&&!beam.locked&&h.state!=='leap'){
      return show('light',g.input==='pad'?'Hold RT to lure':g.input==='keys'?'Press F to lure':'Hold to lure him',icon.flashlight)
    }
    show('')
  }
  function update(){
    const mode=g.hidden?'clean':g.paused?'paused':game.resultReady()?'result':g.phase
    if(status!==mode){
      host.className=mode;status=mode
    }
    if(g.phase!=='playing'||g.paused||g.hidden)return
    const left=game.alive()
    if(left!==alive){
      alive=left;count.setAttribute('aria-label',left+(left===1?' ornament left':' ornaments left'))
      rackIcons.forEach((n,i)=>n.classList.toggle('lost',game.world.glass.list[i].loose))
    }
    if(g.next!==index){
      index=g.next
      wave.textContent='Wave '+night[g.wave-1]
      attack.textContent=`${index+1} / ${attacks.length}`
      for(const [i,n] of steps.entries())n.className=i===index?'now':i<index?'past':''
    }
    if(total!==g.score.total){
      total=g.score.total;number.textContent=total.toLocaleString('en-US')
    }
    if(streak!==g.score.streak){
      streak=g.score.streak;chain.textContent=streak>1?streak+' in a row':''
    }
    if(pressure!==(game.physics.trunk.heat>1.015)){
      pressure=!pressure;count.classList.toggle('danger',pressure)
    }
    const percent=Math.round(beam.charge*1000)/10
    if(percent!==charge){
      charge=percent;battery.style.strokeDashoffset=String(100-percent)
      torch.classList.toggle('empty',beam.locked)
    }
    if(active!==beam.active){
      active=beam.active
      torch.setAttribute('aria-pressed',String(active))
    }
    prompts()
    if(hint)gesture.style.setProperty('--beat',String(sin(g.time*13)))
  }
  return {event,update}
}
