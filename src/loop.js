// Runs only while the canvas is on screen and the tab is visible.
export function loop(el, fn) {
  let on = false, id = 0, last = 0
  const tick = (t) => { id = requestAnimationFrame(tick); const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t; fn(dt, t / 1000) }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = performance.now(); id = requestAnimationFrame(tick) }
    else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(id) }
  }).observe(el)
}

// Resolves once the first paint has reached the screen.
export const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
