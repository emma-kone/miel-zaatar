/** Lit une vidéo « couleurs en haut, transparence en bas » (rendu-3d/video.sh) et la recompose sur un canvas transparent. La puce vidéo décode, la carte graphique assemble : rien à faire image par image pour le processeur, même sur téléphone. */
const COTE = 720
const VITESSE_MAX = 1.8

const SOMMET = `attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, 1. - a.y) * .5 + vec2(.5, 0.); gl_Position = vec4(a, 0., 1.); }`
/** La vapeur (sept bouffées qui montent) est dessinée par-dessus, avec la force `brume`. */
const COULEUR = `precision highp float; varying vec2 v; uniform sampler2D film; uniform float brume, p;
void main() {
  float y = clamp(v.y, .002, .998) * .5;
  float a = clamp((texture2D(film, vec2(v.x, y + .5)).g - .015) / .97, 0., 1.);
  vec3 c = min(texture2D(film, vec2(v.x, y)).rgb, a);
  if (brume > 0.) for (int i = 0; i < 7; i++) {
    float k = float(i), t = fract(p * 9. + k / 7.);
    vec2 centre = vec2(.5 + .17 * sin(k * 2.4) + .04 * sin(t * 5. + k), .56 - .5 * t);
    float force = .2 * brume * sin(3.1416 * t) * max(0., 1. - distance(v, centre) / (.16 * (.5 + t)));
    c = mix(c, vec3(1., .98, .957), force);
    a = mix(a, 1., force);
  }
  gl_FragColor = vec4(c, a);
}`

function preparer(toile: HTMLCanvasElement) {
  toile.width = toile.height = COTE
  const gl = toile.getContext('webgl', { premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const programme = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, COULEUR]] as const) {
    const nuanceur = gl.createShader(type)!
    gl.shaderSource(nuanceur, source)
    gl.compileShader(nuanceur)
    gl.attachShader(programme, nuanceur)
  }
  gl.linkProgram(programme)
  if (!gl.getProgramParameter(programme, gl.LINK_STATUS)) return null
  gl.useProgram(programme)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const cote of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, cote, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  const [brume, p] = ['brume', 'p'].map(nom => gl.getUniformLocation(programme, nom))
  return (video: HTMLVideoElement, force: number, avancement: number) => {
    gl.uniform1f(brume, force)
    gl.uniform1f(p, avancement)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

export type Video = ReturnType<typeof chargerVideo>

/** `surImage` reçoit l'avancement (0 à 1) à chaque image et renvoie la force de la vapeur. `surEchec` : lecture refusée (économie d'énergie d'un iPhone) ou impossible. */
export function chargerVideo(film: string, toile: HTMLCanvasElement, surImage: (p: number) => number, surEchec: () => void) {
  const video = document.createElement('video')
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: `${import.meta.env.BASE_URL}film/${film}.mp4` })
  video.className = 'absolute size-px opacity-0'
  video.setAttribute('aria-hidden', 'true')
  toile.after(video)

  let peindre = preparer(toile), arrete = false, connue = false
  const avancement = () => (video.duration ? Math.min(1, video.currentTime / (video.duration - 0.03)) : 0)
  const suivante = (f: () => void) => { if ('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(f); else requestAnimationFrame(f) }
  const image = () => {
    if (arrete) return
    if (video.readyState >= 2) { const p = avancement(); peindre?.(video, surImage(p), p) }
    suivante(image)
  }
  suivante(image)
  video.addEventListener('error', surEchec)
  toile.addEventListener('webglcontextlost', e => e.preventDefault())
  toile.addEventListener('webglcontextrestored', () => { peindre = preparer(toile); if (video.paused) video.currentTime += 0.001 })
  if (!peindre) surEchec()

  return {
    /** Le premier défilement (`s`, 0 à 1 dans la section) lance le film. Défiler plus vite l'accélère, revenir en haut le remet au début. */
    suivre(s: number, visible: boolean) {
      if (!visible) return video.pause()
      const premiere = !connue
      connue = true
      if (s <= 0.005) {
        video.pause()
        if (video.currentTime) video.currentTime = 0
      } else if (premiere && s > 0.5) video.currentTime = 1e3
      else if (!video.ended) {
        video.playbackRate = Math.min(VITESSE_MAX, 1 + 1.5 * Math.max(0, s - avancement() - 0.3))
        if (video.paused) video.play().catch((e: DOMException) => { if (e.name === 'NotAllowedError') surEchec() })
      }
    },
    arreter() {
      arrete = true
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
    },
  }
}
