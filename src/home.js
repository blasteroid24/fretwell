import { loop, painted } from './loop.js'
import { pluck, strum, CHORDS, NAMES } from './sound.js'
import { rack } from './shapes.js'

const $ = (s) => document.querySelector(s)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
$('#rack').innerHTML = rack()

// ---------------------------------------------------------------- the guitar that follows you down the page
const WIDE = [
  { yaw: -0.42, pitch: 0.04, roll: -0.15, x: 0, y: 0.1, z: 0, span: 12.3, ox: 0.2, oy: -0.045, apart: 0, halo: 1 },
  { yaw: -0.5, pitch: -0.12, roll: 0.42, x: 0.1, y: -2.15, z: 0, span: 4.9, ox: -0.245, oy: 0, apart: 0, halo: 0 },
  { yaw: -3.55, pitch: 0.06, roll: 0.12, x: 0, y: -1.5, z: -0.5, span: 8.6, ox: 0.2, oy: 0, apart: 0, halo: 0.5 },
  { yaw: -7.25, pitch: 0.18, roll: -0.12, x: 0, y: 0, z: 0.5, span: 14, ox: -0.17, oy: 0, apart: 1, halo: 0 },
]
const TALL = [
  { yaw: -0.36, pitch: 0.02, roll: -0.7, x: 0, y: -1.3, z: 0, span: 13, ox: -0.02, oy: -0.2, apart: 0, halo: 1 },
  { yaw: -0.45, pitch: -0.1, roll: 0.4, x: 0.1, y: -2.1, z: 0, span: 7, ox: 0, oy: 0.17, apart: 0, halo: 0 },
  { yaw: -3.5, pitch: 0.05, roll: 0.14, x: 0, y: -1.6, z: -0.5, span: 13, ox: 0, oy: 0.16, apart: 0, halo: 0.5 },
  { yaw: -7.25, pitch: 0.18, roll: -0.1, x: 0, y: 0, z: 0.5, span: 21, ox: 0, oy: 0.2, apart: 1, halo: 0 },
]
const GROUND = [[239, 201, 131], [246, 221, 170], [240, 207, 150], [248, 239, 220]]
const ease = (t) => t * t * (3 - 2 * t)
const story = $('#story'), scene = $('.scene')

const RINGS = [[1.9, 1.96, '#fff3d6', 0.9], [2.06, 2.5, '#fff3d6', 0.42], [2.6, 2.66, '#fff3d6', 0.9], [3.3, 3.34, '#b9772b', 0.35], [3.9, 4.5, '#fff3d6', 0.26], [5.6, 5.63, '#b9772b', 0.28], [6.6, 7.4, '#fff3d6', 0.16]]

try {
  await painted() // words first, then the 3D
  const { createStage } = await import('./stage.js')
  const stage = await createStage($('#guitar'), { rings: RINGS, onProgress: (p) => $('#tuning').style.setProperty('--p', p) })
  const v = stage.view
  let p = 0, mx = 0, my = 0, sx = 0, sy = 0
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5 } }, { passive: true })
  const progress = () => {
    const r = story.getBoundingClientRect()
    return Math.min(3, Math.max(0, (-r.top / (r.height - innerHeight)) * 3 || 0))
  }
  p = progress()
  const pose = (t) => {
    const K = stage.size.w / stage.size.h < 0.95 ? TALL : WIDE
    TALL[0].oy = stage.size.h < 740 ? -0.32 : -0.2 // short phones: drop the guitar clear of the text
    const i = Math.min(2, Math.floor(p)), k = ease(Math.min(1, Math.max(0, (p - i - 0.12) / 0.76)))
    for (const key in K[0]) v[key] = K[i][key] + (K[i + 1][key] - K[i][key]) * k
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05
    const sway = calm ? 0 : Math.sin(t * 0.55) * 0.05
    v.yaw += sx * 0.35 + sway; v.pitch += sy * 0.14
    const c = GROUND[i].map((a, j) => Math.round(a + (GROUND[i + 1][j] - a) * k))
    scene.style.backgroundColor = `rgb(${c})`
  }
  if (import.meta.env.DEV) window.__stage = stage
  pose(0); stage.draw()
  document.body.classList.add('ready')
  // Full speed while something moves. At rest the sway is slow enough for half the frames,
  // and with reduced motion nothing is drawn at all.
  let skip = false, rest = 0, seen = ''
  loop(scene, (dt, t) => {
    const goal = progress()
    p += (goal - p) * (calm ? 1 : 1 - Math.exp(-dt * 7))
    rest += dt
    const key = [goal, mx, my, stage.size.w, stage.size.h].join()
    const moving = key !== seen || Math.abs(goal - p) > 0.0005 || Math.abs(mx - sx) + Math.abs(my - sy) > 0.01
    seen = key
    if (!moving && (calm || (skip = !skip))) return
    pose(t); stage.draw(rest); rest = 0
  })
} catch (err) {
  console.warn('3D view unavailable, showing a still instead.', err)
  document.body.classList.add('ready', 'still')
}

// ---------------------------------------------------------------- the strings you can play
{
  const cv = $('#strings'), g = cv.getContext('2d')
  const S = NAMES.map((n, i) => ({ n, e: 0, ph: 0, at: 0.5, w: 5.2 - i * 0.72 }))
  let W = 0, H = 0, upright = false, chord = 'G', last = null
  const pos = (i) => (upright ? W : H) * (0.12 + (0.76 * i) / 5)
  const size = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2)
    W = r.width; H = r.height; upright = W < 760
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); paint(0)
  }
  let still = false
  function paint(dt) {
    const quiet = dt > 0 && S.every((s) => s.e < 0.004)
    if (quiet && still) return // nothing is ringing
    still = quiet
    g.clearRect(0, 0, W, H)
    const len = upright ? H : W
    g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'
    S.forEach((s, i) => {
      s.e *= Math.exp(-dt * 1.7); s.ph += dt * (34 + i * 7)
      const q = pos(i), a = (calm ? 0 : s.e) * 15 * Math.sin(s.ph), muted = CHORDS[chord][i] == null
      const trace = (off) => {
        g.beginPath()
        for (let k = 0; k <= 40; k++) {
          const t = k / 40, y = q + off * Math.sin(Math.PI * t) * (1 + 0.35 * Math.sin(Math.PI * 2 * t + s.ph * 0.2))
          upright ? g.lineTo(y, t * len) : g.lineTo(t * len, y)
        }
        g.stroke()
      }
      g.globalAlpha = muted ? 0.28 : 1
      if (s.e > 0.03 && !calm) { g.strokeStyle = 'rgba(248,226,170,.25)'; g.lineWidth = s.w; trace(-a); trace(a * 0.5) }
      g.strokeStyle = 'rgba(4,32,32,.4)'; g.lineWidth = s.w
      g.save(); upright ? g.translate(5, 0) : g.translate(0, 7); trace(a); g.restore()
      g.strokeStyle = i < 4 ? '#e8b56b' : '#f4ead2'; g.lineWidth = s.w; trace(a)
      if (i < 4) { g.strokeStyle = 'rgba(96,46,16,.4)'; g.lineWidth = s.w * 0.72; g.setLineDash([1, 2.4]); g.lineCap = 'butt'; trace(a); g.setLineDash([]); g.lineCap = 'round' }
      const lx = upright ? q : Math.max(26, W * 0.04), ly = upright ? 24 : q
      g.fillStyle = '#17605f'; g.beginPath(); g.arc(lx, ly, 17, 0, 7); g.fill()
      g.fillStyle = '#f8efdc'; g.font = "20px Milonga, serif"; g.fillText(s.n, lx, ly + 1)
      g.globalAlpha = 1
    })
  }
  const hit = (i, silent) => { if (silent || pluck(i, { chord })) S[i].e = 1 }
  const spot = (e) => { const r = cv.getBoundingClientRect(); return upright ? e.clientX - r.left : e.clientY - r.top }
  // Browsers only allow sound after a press, so hovering stays silent until then.
  let woke = false
  addEventListener('pointerdown', () => (woke = true), { once: true })
  cv.addEventListener('pointermove', (e) => {
    const q = spot(e)
    if (last != null) S.forEach((_, i) => { const a = pos(i); if ((last < a) !== (q < a)) hit(i, !woke) })
    last = q
  })
  cv.addEventListener('pointerdown', (e) => {
    last = spot(e)
    let n = 0; S.forEach((_, i) => { if (Math.abs(pos(i) - last) < Math.abs(pos(n) - last)) n = i })
    if (Math.abs(pos(n) - last) < 24) hit(n)
  })
  for (const ev of ['pointerleave', 'pointercancel', 'pointerup']) cv.addEventListener(ev, (e) => { if (ev !== 'pointerup' || e.pointerType !== 'mouse') last = null })
  const box = $('#chords')
  box.innerHTML = Object.keys(CHORDS).map((c) => `<button type="button" aria-pressed="${c === chord}">${c}</button>`).join('')
  const play = () => strum(chord, (i) => (S[i].e = 1))
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return
    chord = b.textContent; still = false
    for (const x of box.children) x.setAttribute('aria-pressed', x === b)
    play()
  })
  $('#strum-btn').addEventListener('click', play)
  new ResizeObserver(size).observe(cv); size()
  document.fonts.load('20px Milonga').then(() => paint(0))
  loop(cv, paint)
}
