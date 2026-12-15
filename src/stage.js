// The guitar, its light and its camera. Shared by both pages.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const FOV = 26
const PIVOT = 0.45 // turns around the middle of the body, not the front face
const SADDLE = -2.873
const SCALE = 6.45
const HOLE = new THREE.Vector3(0, -1.43, 0)

// How far each part travels when the guitar comes apart: x, y (along the neck), z (towards you)
export const APART = {
  Soundboard: [0, 0, 1.5], Rosette: [0, 0, 2.15], Pickguard: [0, 0, 2.6], BindingFront: [0, 0, 0.85],
  Bridge: [0, 0, 2.6], Saddle: [0, 0, 3.0], BridgePins: [0, 0, 3.4], Braces: [0, 0, 0.45],
  Back: [0, 0, -1.2], BackStrip: [0, 0, -1.75], BindingBack: [0, 0, -0.6], Label: [0, 0, -0.8],
  Neck: [0, 0.7, 0], Headstock: [0, 0.7, 0], Faceplate: [0, 0.7, 0.45], Wordmark: [0, 0.7, 0.75],
  Fretboard: [0, 0.7, 0.85], Frets: [0, 0.7, 1.35], Inlays: [0, 0.7, 1.75], Nut: [0, 0.7, 1.2],
  TuningPegs: [0, 0.7, -0.75], EndPin: [0, -0.7, 0],
  String_1: [0, 0.35, 4], String_2: [0, 0.35, 4], String_3: [0, 0.35, 4],
  String_4: [0, 0.35, 4], String_5: [0, 0.35, 4], String_6: [0, 0.35, 4],
}

// Hand the main thread back between heavy steps, so taps and scrolling never wait for the 3D.
const breathe = () => new Promise((r) => setTimeout(r))

function softboxes(renderer) {
  const s = new THREE.Scene()
  const panel = (w, h, x, y, z, colour, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#e6dac2').multiplyScalar(0.5), side: THREE.BackSide })))
  panel(4, 13, -14, 9, 3, '#fff6e6', 6)
  panel(16, 7, 0, 15, 5, '#fff4e0', 5)
  panel(1.3, 12, 14, 3, 1, '#fffaf0', 4)
  panel(10, 4, 2, 12, 15, '#fff0d8', 1.1)
  panel(3, 12, 8, 7, -13, '#fff0d8', 2.5)
  panel(30, 30, 0, -17, 0, '#6b3d26', 0.5)
  const pm = new THREE.PMREMGenerator(renderer)
  const t = pm.fromScene(s, 0.035).texture
  pm.dispose()
  return t
}

export async function createStage(canvas, { rings = null, onProgress } = {}) {
  const small = matchMedia('(max-width: 760px)').matches
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  await breathe()
  const scene = new THREE.Scene()
  scene.environment = softboxes(renderer)
  await breathe()
  scene.environmentIntensity = 0.72
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 120)

  const key = new THREE.DirectionalLight('#fff6e8', 2.3)
  key.position.set(-5.5, 8, 12)
  key.castShadow = true
  key.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(key.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 34 })
  key.shadow.radius = small ? 3 : 5
  key.shadow.normalBias = 0.02
  key.shadow.bias = -0.0015
  scene.add(key, key.target)

  // the wall the guitar hangs in front of: invisible apart from the shadow it catches
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#4a1d0c', opacity: 0.17, depthWrite: false }))
  wall.position.z = -1.5; wall.receiveShadow = true; wall.renderOrder = -1
  scene.add(wall)

  const halo = new THREE.Group()
  halo.position.z = -1.6
  if (rings) {
    for (const [inner, outer, colour, alpha] of rings) {
      const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 160),
        new THREE.MeshBasicMaterial({ color: colour, toneMapped: false, transparent: true, depthWrite: false }))
      m.renderOrder = -2; m.userData.alpha = alpha; halo.add(m)
    }
    scene.add(halo)
  }

  const rig = new THREE.Group(); rig.rotation.order = 'ZXY'; scene.add(rig)
  const model = new THREE.Group(); model.position.z = PIVOT; rig.add(model)

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(
    import.meta.env.BASE_URL + 'models/guitar.glb',
    (e) => onProgress?.(e.total ? e.loaded / e.total : 0))
  await breathe()
  model.add(gltf.scene)

  const parts = {}, inside = [], strings = []
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  for (const name of Object.keys(APART)) {
    const node = gltf.scene.getObjectByName(name)
    if (!node) continue
    const meshes = []
    node.traverse((m) => {
      if (!m.isMesh) return
      m.material = m.material.clone()
      if (m.material.map) m.material.map.anisotropy = aniso
      m.castShadow = !['Wordmark', 'Label', 'Rosette'].includes(name)
      m.receiveShadow = true
      if (/Raw/.test(m.material.name) || name === 'Label') inside.push({ m: m.material, base: m.material.color.clone() })
      meshes.push(m)
    })
    parts[name] = { node, home: node.position.clone(), away: new THREE.Vector3(...APART[name]), meshes }
  }

  // strings can ring: a standing wave between saddle and nut, done in the vertex shader
  for (let i = 1; i <= 6; i++) {
    const { node, meshes } = parts['String_' + i]
    const u = { amp: { value: 0 }, phase: { value: 0 }, sy: { value: node.scale.y }, py: { value: node.position.y }, sx: { value: node.scale.x } }
    for (const m of meshes) {
      m.material.onBeforeCompile = (sh) => {
        Object.assign(sh.uniforms, { uAmp: u.amp, uPhase: u.phase, uSy: u.sy, uPy: u.py, uSx: u.sx })
        sh.vertexShader = 'uniform float uAmp,uPhase,uSy,uPy,uSx;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          `#include <begin_vertex>
          float st = clamp((position.y * uSy + uPy - (${SADDLE.toFixed(3)})) / ${SCALE.toFixed(3)}, 0., 1.);
          transformed.x += uAmp * sin(uPhase) * sin(3.14159 * st) / uSx;`)
      }
    }
    strings.push({ u, energy: 0, speed: 38 + i * 5 })
  }

  const view = { yaw: 0, pitch: 0, roll: 0, x: 0, y: 0.2, z: 0, span: 12, ox: 0, oy: 0, apart: 0, halo: 1, ghost: 0 }
  const size = { w: 1, h: 1 }
  const target = new THREE.Vector3(), tmp = new THREE.Vector3()

  function resize() {
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return
    size.w = r.width; size.h = r.height
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2))
    renderer.setSize(r.width, r.height, false)
    camera.aspect = r.width / r.height
  }
  new ResizeObserver(resize).observe(canvas); resize()

  const toWorld = (x, y, z, out = new THREE.Vector3()) => out.set(x, y, z + PIVOT).applyEuler(rig.rotation)

  let pulse = 0
  function pluck(i, strength = 1) { strings[i].energy = Math.min(1, strings[i].energy + strength); pulse = Math.min(1, pulse + 0.35) }

  function draw(dt = 0.016) {
    const v = view
    rig.rotation.set(v.pitch, v.yaw, v.roll)
    for (const k in parts) { const p = parts[k]; p.node.position.copy(p.home).addScaledVector(p.away, v.apart) }
    const glow = 0.16 + 0.84 * Math.max(v.apart, v.ghost)
    for (const { m, base } of inside) { m.envMapIntensity = glow; m.color.copy(base).multiplyScalar(0.4 + 0.6 * Math.max(v.apart, v.ghost)) }
    for (const m of parts.Soundboard.meshes) {
      const g = v.ghost > 0.002
      if (m.material.transparent !== g) { m.material.transparent = g; m.material.depthWrite = !g; m.material.needsUpdate = true }
      m.material.opacity = 1 - 0.86 * v.ghost
    }
    wall.material.opacity = 0.17 * (1 - v.apart)

    toWorld(v.x, v.y, v.z, target)
    const dist = v.span / (2 * Math.tan((FOV * Math.PI) / 360))
    camera.position.set(target.x, target.y, target.z + dist)
    camera.lookAt(target)
    camera.near = Math.max(0.5, dist - 9); camera.far = dist + 14
    camera.setViewOffset(size.w, size.h, -v.ox * size.w, v.oy * size.h, size.w, size.h)
    camera.updateProjectionMatrix()

    if (rings) {
      toWorld(HOLE.x, HOLE.y, HOLE.z, tmp)
      halo.position.x = tmp.x; halo.position.y = tmp.y
      pulse *= Math.exp(-dt * 2.2)
      halo.children.forEach((m, i) => {
        m.scale.setScalar(1 + pulse * 0.05 * Math.sin(performance.now() / 70 - i * 0.9))
        m.material.opacity = v.halo * m.userData.alpha
      })
    }
    for (const s of strings) {
      s.energy *= Math.exp(-dt * 1.9); if (s.energy < 0.002) s.energy = 0
      s.u.amp.value = s.energy * 0.026; s.u.phase.value += dt * s.speed
    }
    renderer.render(scene, camera)
  }

  // where a point on the guitar lands on screen, and whether it faces us
  function project(anchor, node, normal, out) {
    const a = parts[node]?.away
    const k = view.apart
    toWorld(anchor[0] + (a ? a.x * k : 0), anchor[1] + (a ? a.y * k : 0), anchor[2] + (a ? a.z * k : 0), tmp).project(camera)
    out.x = (tmp.x * 0.5 + 0.5) * size.w
    out.y = (-tmp.y * 0.5 + 0.5) * size.h
    tmp.set(...normal).applyEuler(rig.rotation)
    out.facing = tmp.z > -0.12
    return out
  }

  // build the shaders in the background, and only then draw the first frame
  await breathe()
  await renderer.compileAsync(scene, camera)
  await breathe()
  draw()
  await breathe()
  const ringing = () => pulse > 0.01 || strings.some((s) => s.energy > 0)
  return { view, draw, ringing, parts, project, pluck, size, renderer, resize }
}
