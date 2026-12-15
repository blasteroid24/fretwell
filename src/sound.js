// Plucked strings, synthesised in the browser (Karplus-Strong), so there are no audio files to load.
let ctx, out
const cache = new Map()

export const OPEN = [40, 45, 50, 55, 59, 64] // E A D G B E
export const NAMES = ['E', 'A', 'D', 'G', 'B', 'E']
// frets for each string, low to high; null means leave it out
export const CHORDS = {
  Open: [0, 0, 0, 0, 0, 0],
  G: [3, 2, 0, 0, 0, 3],
  C: [null, 3, 2, 0, 1, 0],
  D: [null, null, 0, 2, 3, 2],
  Em: [0, 2, 2, 0, 0, 0],
  Am: [null, 0, 2, 2, 1, 0],
}

function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  out = ctx.createGain(); out.gain.value = 0.5
  const body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 110; body.Q.value = 1.1; body.gain.value = 5
  const air = ctx.createBiquadFilter(); air.type = 'peaking'; air.frequency.value = 230; air.Q.value = 1.4; air.gain.value = 3
  const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200
  const comp = ctx.createDynamicsCompressor()
  out.connect(body).connect(air).connect(soft).connect(comp).connect(ctx.destination)
}

function note(midi) {
  if (cache.has(midi)) return cache.get(midi)
  const sr = ctx.sampleRate, f = 440 * 2 ** ((midi - 69) / 12), len = Math.floor(sr * 3.2)
  const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0)
  const period = sr / f - 0.5, n = Math.floor(period), frac = period - n
  const line = new Float32Array(n + 1)
  let lp = 0
  for (let i = 0; i <= n; i++) { lp += 0.55 * (Math.random() * 2 - 1 - lp); line[i] = lp }
  const raw = line.slice(), pick = Math.max(1, Math.floor(n * 0.18)) // plucked near the soundhole
  for (let i = 0; i <= n; i++) line[i] = raw[i] - raw[(i + pick) % (n + 1)] * 0.8
  const damp = 0.9965 - Math.max(0, midi - 40) * 0.00009
  let p = 0, prev = 0
  for (let i = 0; i < len; i++) {
    const a = line[p], b = line[(p + 1) % (n + 1)]
    const s = a + (b - a) * frac
    d[i] = a * Math.min(1, (len - i) / (sr * 0.4))
    line[p] = damp * (0.5 * s + 0.5 * prev); prev = s
    p = (p + 1) % (n + 1)
  }
  cache.set(midi, buf)
  return buf
}

export function pluck(string, { chord = 'Open', delay = 0, gain = 0.7 } = {}) {
  const fret = CHORDS[chord][string]
  if (fret == null) return false
  start()
  const src = ctx.createBufferSource(); src.buffer = note(OPEN[string] + fret)
  const g = ctx.createGain(); g.gain.value = gain
  src.connect(g).connect(out); src.start(ctx.currentTime + delay)
  return true
}

// down-strum; calls back as each string is struck so the visuals stay in time
export function strum(chord, onString) {
  let k = 0
  for (let i = 0; i < 6; i++) {
    const delay = k * 0.045
    if (pluck(i, { chord, delay, gain: 0.55 })) { setTimeout(() => onString?.(i), delay * 1000); k++ }
  }
}
