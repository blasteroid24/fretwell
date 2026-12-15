import { loop, painted } from './loop.js'
import { strum } from './sound.js'
import { PARTS, ZONES } from './parts.js'

const $ = (s) => document.querySelector(s)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const bench = $('#bench'), view = $('#view'), svg = $('#lines'), labels = $('#labels')
const narrow = matchMedia('(max-width: 900px)')

// the written list, for reading and for search engines
const GROUPS = [['head', 'The head'], ['neck', 'The neck'], ['body', 'The body']]
$('#parts').innerHTML = GROUPS.map(([z, title]) => `<section><h3>${title}</h3><dl>${PARTS.filter((p) => p.zone === z)
  .map((p) => `<div><dt><button type="button" data-part="${p.id}">${p.name}</button></dt><dd>${p.text}</dd></div>`).join('')}</dl></section>`).join('')

labels.innerHTML = PARTS.map((p) => `<button type="button" class="label ${p.side}" data-part="${p.id}"><span>${p.name}</span></button>`).join('')
svg.innerHTML = PARTS.map(() => '<path/><circle r="4.5"/>').join('')
const ITEMS = PARTS.map((p, i) => ({ p, b: labels.children[i], path: svg.children[i * 2], dot: svg.children[i * 2 + 1], pt: { x: 0, y: 0, facing: true }, y: null, vis: 1, side: p.side }))

let zone = 'all', current = null, apart = false, flipped = false

function show(part) {
  $('#part-name').textContent = part ? part.name : 'Start anywhere'
  $('#part-text').textContent = part ? part.text : 'Tap a dot on the guitar, or go through the parts one at a time.'
  $('#part-tip').textContent = part ? part.tip : ''
  bench.classList.toggle('picked', !!part)
  for (const it of ITEMS) it.b.setAttribute('aria-pressed', it.p === part)
}

try {
  await painted() // words first, then the 3D
  const [{ createStage }, { default: gsap }] = await Promise.all([import('./stage.js'), import('gsap')])
  const stage = await createStage($('#guitar'), {
    rings: [[2.3, 2.36, '#fff6e2', 0.9], [2.5, 3.1, '#fff6e2', 0.4], [3.24, 3.29, '#fff6e2', 0.9], [4.4, 4.44, '#b9772b', 0.3], [5.4, 6.3, '#fff6e2', 0.25]],
    onProgress: (p) => $('#tuning').style.setProperty('--p', p),
  })
  const v = stage.view
  if (import.meta.env.DEV) window.__stage = stage
  const nearest = (from, to) => to + Math.round((from - to) / (Math.PI * 2)) * Math.PI * 2
  const go = (to, time = 1.25) => {
    if (to.yaw != null) to.yaw = nearest(v.yaw, to.yaw)
    gsap.to(v, { ...to, duration: calm ? 0 : time, ease: 'power3.inOut', overwrite: true })
  }
  const fit = (span, width) => Math.max(span, (width * stage.size.h) / stage.size.w) // never crop the sides on a phone

  // put each label on the side its part will end up on
  function assign(pose) {
    let next
    if (!apart && !flipped) next = new Map(ITEMS.map((it) => [it, it.p.side]))
    else {
      const was = { ...v }
      Object.assign(v, pose); stage.draw(0)
      const byX = ITEMS.map((it) => [it, stage.project(it.p.at, it.p.node, it.p.n, {}).x]).sort((a, b) => a[1] - b[1])
      next = new Map(byX.map(([it], i) => [it, i < 11 ? 'l' : 'r']))
      Object.assign(v, was); stage.draw(0)
    }
    for (const [it, side] of next) if (side !== it.side) { it.side = side; it.y = null; it.vis = 0; it.b.classList.toggle('l', side === 'l'); it.b.classList.toggle('r', side === 'r') }
  }

  function overview(time) {
    const z = ZONES[zone], k = narrow.matches
    const span = apart ? fit(14.2, 10.5) : zone === 'all' ? (k ? 11.6 : 13.2) : fit(z.span, zone === 'body' ? 4.4 : 1.9)
    const pose = { x: 0, y: apart ? 0.2 : z.y, z: apart ? 0.6 : z.z || 0, span, yaw: (apart ? -0.95 : 0) + (flipped ? Math.PI : 0), pitch: apart ? 0.16 : 0, roll: 0, ox: 0, oy: k ? 0 : 0.025, apart: apart ? 1 : 0, halo: apart ? 0 : zone === 'all' ? 1 : 0, ghost: 0 }
    assign(pose)
    go(pose, time)
  }

  function together() {
    apart = false; flipped = false
    $('#apart').setAttribute('aria-pressed', false); $('#apart').textContent = 'Take it apart'
  }

  function pick(id) {
    const part = PARTS.find((p) => p.id === id); if (!part) return
    current = part; together()
    const f = part.focus, k = narrow.matches
    if (k) press(part.zone)
    show(part)
    go({ x: f.x || 0, y: f.y, z: f.z || 0, span: f.span * (k ? 1.05 : 1.25), yaw: f.yaw || 0, pitch: f.pitch || 0, roll: 0, ox: k ? 0 : -0.19, oy: 0, apart: 0, halo: 0, ghost: part.ghost ? 1 : 0 })
    // a short glow so the eye lands on the right piece
    for (const name of part.show || [part.node]) for (const m of stage.parts[name]?.meshes || []) {
      m.material.emissive.set('#ffb648')
      gsap.fromTo(m.material, { emissiveIntensity: 0 }, { emissiveIntensity: m.material.metalness > 0.5 ? 0.5 : 0.28, duration: 0.55, delay: calm ? 0 : 0.9, yoyo: true, repeat: 1, ease: 'sine.inOut', overwrite: true })
    }
  }
  function whole() { current = null; show(null); overview() }

  labels.addEventListener('click', (e) => { const b = e.target.closest('[data-part]'); if (b) pick(b.dataset.part) })
  $('#parts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-part]'); if (!b) return
    bench.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); pick(b.dataset.part)
  })
  const step = (d) => {
    const first = Math.max(0, PARTS.findIndex((p) => p.zone === zone)) // start in the area on show
    const i = current ? PARTS.indexOf(current) : d > 0 ? first - 1 : first; pick(PARTS[(i + d + PARTS.length) % PARTS.length].id)
  }
  $('#next').onclick = () => step(1)
  $('#prev').onclick = () => step(-1)
  $('#close').onclick = () => { press('all'); whole() }
  addEventListener('keydown', (e) => {
    if (!current) return
    if (e.key === 'Escape') $('#close').click()
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  })
  function press(z) { zone = z; for (const b of $('#zones').children) b.setAttribute('aria-pressed', b.dataset.zone === z) }
  $('#zones').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; together(); press(b.dataset.zone); whole() })
  $('#apart').onclick = () => {
    apart = !apart; flipped = false; current = null; show(null); press('all')
    $('#apart').setAttribute('aria-pressed', apart); $('#apart').textContent = apart ? 'Put it back together' : 'Take it apart'
    overview(1.9)
  }
  $('#flip').onclick = () => { if (current) { current = null; show(null) } flipped = !flipped; overview() }
  $('#strum').onclick = () => strum('G', (i) => stage.pluck(i))

  // drag to turn; vertical swipes still scroll the page on a phone
  let held = null
  view.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; held = { x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); gsap.killTweensOf(v, 'yaw,pitch'); view.classList.add('held') })
  view.addEventListener('pointermove', (e) => {
    if (!held) return
    v.yaw += (e.clientX - held.x) * 0.0085
    if (e.pointerType === 'mouse') v.pitch = Math.max(-0.7, Math.min(0.7, v.pitch + (e.clientY - held.y) * 0.005))
    held = { x: e.clientX, y: e.clientY }
  })
  const drop = () => { held = null; view.classList.remove('held') }
  view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop)

  function annotate(dt) {
    const { w, h } = stage.size, k = narrow.matches
    const gap = 35, colW = Math.min(w * 0.3, 390), soft = 1 - Math.exp(-dt * 10)
    for (const it of ITEMS) {
      stage.project(it.p.at, it.p.node, it.p.n, it.pt)
      const hidden = it.p.ghost && v.apart < 0.5 && v.ghost < 0.5
      it.seen = it.pt.facing && !hidden
      it.on = current ? it.p === current : k ? it.seen && (zone === 'all' || it.p.zone === zone) && !hidden : true
    }
    // on a phone, only show dots a finger can tell apart; zooming into an area reveals the rest
    if (k && !current) {
      const kept = []
      for (const it of ITEMS) if (it.on) {
        it.on = kept.every((o) => Math.max(Math.abs(o.pt.x - it.pt.x), Math.abs(o.pt.y - it.pt.y)) >= 28)
        if (it.on) kept.push(it)
      }
    }
    if (!k && !current) for (const side of ['l', 'r']) {
      const col = ITEMS.filter((it) => it.side === side).sort((a, b) => a.pt.y - b.pt.y)
      const lo = side === 'l' ? Math.min(176, h - 92 - gap * (col.length - 1)) : 84, hi = h - 92
      const ys = col.map((it) => Math.min(hi, Math.max(lo, it.pt.y)))
      for (let n = 0; n < 12; n++) {
        for (let i = 1; i < ys.length; i++) { const o = gap - (ys[i] - ys[i - 1]); if (o > 0) { ys[i] += o / 2; ys[i - 1] -= o / 2 } }
        ys[0] = Math.max(lo, ys[0]); ys[ys.length - 1] = Math.min(hi, ys[ys.length - 1])
      }
      for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + gap)
      col.forEach((it, i) => { it.y = it.y == null ? ys[i] : it.y + (ys[i] - it.y) * soft })
    }
    for (const it of ITEMS) {
      const s = it.side === 'l' ? -1 : 1
      it.vis += ((it.on ? 1 : 0) - it.vis) * soft
      const o = it.vis < 0.01 ? 0 : it.vis
      it.dot.setAttribute('cx', it.pt.x); it.dot.setAttribute('cy', it.pt.y)
      it.dot.style.opacity = o * (it.seen || current ? 1 : 0.25)
      if (k) { it.path.style.opacity = 0; it.b.style.transform = `translate(${it.pt.x}px,${it.pt.y}px)`; it.b.style.opacity = o; it.b.style.visibility = o > 0.3 && !current ? 'visible' : 'hidden'; continue }
      const x = w / 2 + s * colW
      if (it.y == null) it.y = it.pt.y
      it.b.style.transform = `translate(${x}px,${it.y}px)`
      const lo = current ? 0 : o
      it.b.style.opacity = lo * (it.seen ? 1 : 0.68); it.b.style.visibility = lo > 0.3 ? 'visible' : 'hidden'
      it.path.setAttribute('d', `M${x - s * 10} ${it.y}H${x - s * 44}L${it.pt.x} ${it.pt.y}`)
      it.path.style.opacity = lo * (it.seen ? 0.75 : 0.22)
    }
  }

  overview(0); v.yaw = -0.7; gsap.killTweensOf(v)
  Object.assign(v, { ...ZONES.all, span: narrow.matches ? 11.6 : 13.2, oy: narrow.matches ? 0 : 0.025 })
  stage.draw(); document.body.classList.add('ready')
  go({ yaw: 0 }, 1.6)
  narrow.addEventListener('change', () => (current ? pick(current.id) : overview(0)))
  // draw only while the view, the strings or the labels are still settling
  let seen = '', idle = 0
  loop(view, (dt) => {
    const key = Object.values(v).join() + stage.size.w + stage.size.h + (current?.id || zone)
    idle = key === seen && !stage.ringing() && !gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive()) ? idle + dt : 0
    seen = key
    if (idle > 1.2) return
    stage.draw(dt); annotate(dt)
  })
  const wanted = location.hash.slice(1); if (PARTS.some((p) => p.id === wanted)) pick(wanted)
} catch (err) {
  console.warn('3D view unavailable, showing a still instead.', err)
  document.body.classList.add('ready', 'still')
}
