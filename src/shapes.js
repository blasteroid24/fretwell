// Flat drawings of six body shapes, all to the same scale. Half-outlines in units of 10 cm.
const KINDS = [
  { name: 'Parlour', text: 'Small, sweet and close. Lovely on the sofa, lovely for fingerpicking.',
    half: [[.5, .03], [.98, .28], [1.2, .78], [1.16, 1.25], [1.0, 1.75], [1.12, 2.2], [1.45, 2.75], [1.68, 3.35], [1.6, 3.95], [1.2, 4.42], [.6, 4.6]], end: 4.65, neck: 3.25, hole: 1.5, bridge: 3.1, top: ['#d99a5b', '#c27f41'], side: '#5b2a17' },
  { name: 'Concert', text: 'The all-rounder. Clear, even, and comfortable for most people.',
    half: [[.62, .05], [1.13, .34], [1.405, .83], [1.43, 1.2], [1.32, 1.6], [1.21, 1.98], [1.32, 2.38], [1.61, 2.82], [1.85, 3.26], [1.92, 3.68], [1.84, 4.14], [1.5, 4.6], [.86, 4.89]], end: 4.98, neck: 3.58, hole: 1.43, bridge: 2.95, guard: 1, top: ['#f6e4ba', '#eacb8c'], side: '#4a2015' },
  { name: 'Dreadnought', text: 'Broad shoulders, big low end. The one for strumming and singing.',
    half: [[.8, .02], [1.28, .2], [1.46, .68], [1.46, 1.2], [1.39, 1.7], [1.38, 2.1], [1.48, 2.5], [1.74, 3.0], [1.94, 3.5], [1.98, 4.0], [1.88, 4.5], [1.5, 4.92], [.8, 5.06]], end: 5.08, neck: 3.58, hole: 1.45, bridge: 2.95, guard: 1, burst: 1, top: ['#eeb45a', '#4b1d12'], side: '#35170f' },
  { name: 'Jumbo', text: 'Loud, round and generous. Fills a room without trying.',
    half: [[.7, .06], [1.28, .4], [1.58, .95], [1.58, 1.4], [1.4, 1.85], [1.27, 2.2], [1.42, 2.6], [1.82, 3.05], [2.1, 3.55], [2.16, 4.02], [2.0, 4.55], [1.55, 5.0], [.85, 5.22]], end: 5.28, neck: 3.58, hole: 1.5, bridge: 3.05, guard: 1, top: ['#f3d9a0', '#dfb36c'], side: '#6d3a1e' },
  { name: 'Classical', text: 'Nylon strings and a wide neck. Soft on the fingertips, warm in the ear.',
    half: [[.65, .05], [1.14, .32], [1.39, .8], [1.41, 1.15], [1.3, 1.6], [1.19, 1.95], [1.3, 2.4], [1.6, 2.85], [1.82, 3.3], [1.86, 3.7], [1.75, 4.15], [1.4, 4.6], [.8, 4.85]], end: 4.92, neck: 3.25, hole: 1.5, bridge: 3.2, slot: 1, top: ['#e8ac67', '#d48f48'], side: '#4a2015' },
  { name: 'Twelve-string', text: 'Every string has a twin. One chord sounds like a small choir.',
    half: [[.8, .02], [1.28, .2], [1.46, .68], [1.46, 1.2], [1.39, 1.7], [1.38, 2.1], [1.48, 2.5], [1.74, 3.0], [1.94, 3.5], [1.98, 4.0], [1.88, 4.5], [1.5, 4.92], [.8, 5.06]], end: 5.08, neck: 3.58, hole: 1.45, bridge: 2.95, guard: 1, twelve: 1, top: ['#a85c34', '#8c4526'], side: '#35170f' },
]

function outline(k) {
  const p = [[0, 0], ...k.half, [0, k.end], ...k.half.map(([x, y]) => [-x, y]).reverse()], n = p.length
  let d = `M${p[0]}`
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [p[(i - 1 + n) % n], p[i], p[(i + 1) % n], p[(i + 2) % n]]
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(3)},${(b[1] + (c[1] - a[1]) / 6).toFixed(3)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(3)},${(c[1] - (e[1] - b[1]) / 6).toFixed(3)} ${c}`
  }
  return d + 'Z'
}

function draw(k, i) {
  const N = k.neck, H = k.twelve ? 2.7 : 1.9, top = N + H + 0.1, d = outline(k), w = k.slot ? 0.29 : 0.23
  const pegs = []
  const rows = k.twelve ? 6 : 3
  for (let r = 0; r < rows; r++) for (const s of [-1, 1]) {
    const y = -N - 0.45 - r * (k.twelve ? 0.38 : 0.47)
    pegs.push(`<path d="M${s * 0.3} ${y}h${s * 0.18}" stroke="#c99a4e" stroke-width=".05"/><ellipse cx="${s * 0.56}" cy="${y}" rx=".1" ry=".09" fill="#f8efdc"/>`)
    if (!k.slot) pegs.push(`<circle cx="${s * 0.2}" cy="${y}" r=".05" fill="#d9ad62"/>`)
  }
  const frets = Array.from({ length: 18 }, (_, n) => -N + 6.45 * (1 - 2 ** (-(n + 1) / 12))).filter((y) => y < k.hole - 0.6)
  const count = k.twelve ? 12 : 6
  const strings = Array.from({ length: count }, (_, s) => {
    const t = k.twelve ? (Math.floor(s / 2) / 5 - 0.5) + (s % 2 ? 0.035 : -0.035) : s / 5 - 0.5
    return `M${(t * 0.36).toFixed(3)} ${-N}L${(t * 0.56).toFixed(3)} ${k.bridge}`
  }).join('')
  const fill = k.burst
    ? `<radialGradient id="g${i}" gradientUnits="userSpaceOnUse" cx="0" cy="2.9" r="3"><stop offset=".15" stop-color="${k.top[0]}"/><stop offset=".5" stop-color="#c9722f"/><stop offset=".86" stop-color="${k.top[1]}"/></radialGradient>`
    : `<linearGradient id="g${i}" x1="0" x2="1" y1="0" y2=".6"><stop stop-color="${k.top[0]}"/><stop offset="1" stop-color="${k.top[1]}"/></linearGradient>`
  return `<svg viewBox="-2.4 -6.45 4.9 11.85" aria-hidden="true"><defs>${fill}<clipPath id="c${i}"><path d="${d}"/></clipPath></defs>
    <path d="${d}" transform="translate(.16 .1)" fill="#b88545" opacity=".32"/><path d="M-.15 -${N + H - .3}h.6V0h-.6z" fill="#b88545" opacity=".3"/>
    <path d="${d}" fill="${k.side}"/><path d="${d}" fill="url(#g${i})" stroke="#f8efdc" stroke-width=".07" transform="translate(0 .06) scale(.972)"/>
    <g clip-path="url(#c${i})"><path d="M.4 -.2C1.6 1.4 .5 2.6 2.4 5.4L3 -1z" fill="#fff" opacity=".1"/></g>
    ${k.guard ? `<path d="M.55 ${k.hole - .42}C.95 ${k.hole + .05} 1.12 ${k.hole + .7} .9 ${k.hole + 1}C.65 ${k.hole + 1.25} .2 ${k.hole + 1.1} .1 ${k.hole + .7}A.7 .7 0 0 0 .55 ${k.hole - .42}z" fill="${k.burst ? '#f3e3bd' : '#5a2412'}"/>` : ''}
    <circle cy="${k.hole}" r=".64" fill="none" stroke="#17605f" stroke-width=".1"/><circle cy="${k.hole}" r=".5" fill="#2a100b"/>
    <path d="M-.28 -${N + .02}L-.33 -${N + .5}L-.36 -${N + H - .25}Q0 -${top + .15} .36 -${N + H - .25}L.33 -${N + .5}L.28 -${N + .02}z" fill="${k.slot ? '#6d3a1e' : '#4a2015'}"/>
    ${k.slot ? `<path d="M-.15 -${N + .45}v-1.1M.15 -${N + .45}v-1.1" stroke="#2a100b" stroke-width=".13" stroke-linecap="round"/>` : ''}
    ${pegs.join('')}
    <path d="M-${w - .02} -${N}L-${w + .05} ${k.hole - .58}H${w + .05}L${w - .02} -${N}z" fill="#35211b"/>
    <path d="${frets.map((y) => `M-${w} ${y.toFixed(2)}H${w}`).join('')}" stroke="#d9cdb4" stroke-width=".025"/>
    <path d="M-${w} -${N}H${w}" stroke="#f8efdc" stroke-width=".07"/>
    <path d="M-.76 ${k.bridge - .1}Q0 ${k.bridge - .2} .76 ${k.bridge - .1}V${k.bridge + .1}Q0 ${k.bridge + .32} -.76 ${k.bridge + .1}z" fill="#2c1712"/><path d="M-.36 ${k.bridge}H.36" stroke="#f8efdc" stroke-width=".05"/>
    <path d="${strings}" stroke="${k.slot ? '#fff3d6' : '#e6cfa0'}" stroke-width=".016"/></svg>`
}

export const rack = () => KINDS.map((k, i) => `<li>${draw(k, i)}<h3>${k.name}</h3><p>${k.text}</p></li>`).join('')
