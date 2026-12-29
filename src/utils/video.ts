/** Lit une vidéo « couleurs en haut, transparence en bas » (rendu-3d/video.sh) et la recompose sur un canvas transparent. La puce vidéo décode, la carte graphique assemble : rien à faire image par image pour le processeur, même sur téléphone. */
const COTE = 720
/** À augmenter quand une vidéo est réencodée : les navigateurs gardent l'ancienne 7 jours. */
const VERSION = 2
/** Part du défilement où le film est fini : la suite laisse voir le résultat. */
const FIN = 0.92
/** Temps (s) que met le film à rattraper le doigt : il glisse au lieu de sauter. */
const RETARD = 0.2
/** Écart (s) sous lequel le film a rejoint le défilement. */
const TOLERANCE = 0.03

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

/** `surImage` reçoit l'avancement (0 à 1) à chaque image et renvoie la force de la vapeur. `surEchec` : vidéo illisible. */
export function chargerVideo(film: string, toile: HTMLCanvasElement, surImage: (p: number) => number, surEchec: () => void) {
  const video = document.createElement('video')
  Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: `${import.meta.env.BASE_URL}film/${film}.mp4?v=${VERSION}` })
  video.className = 'absolute size-px opacity-0'
  video.setAttribute('aria-hidden', 'true')
  toile.after(video)

  let peindre = preparer(toile), arrete = false, connue = false, bloquee = false, recule = false, cible = 0, boucle = 0
  const duree = () => (video.duration || 0) - 0.03
  const avancement = () => (video.duration ? Math.min(1, video.currentTime / duree()) : 0)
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

  /** Rejoint la position du doigt. En avant, la vidéo est lue plus ou moins vite, ce que tout téléphone fait sans effort ; en arrière, ou si la lecture est refusée (économie d'énergie d'un iPhone), elle est déplacée. */
  const rejoindre = () => {
    boucle = 0
    const ecart = cible * duree() - video.currentTime
    if (arrete || !video.duration || Math.abs(ecart) < TOLERANCE || (ecart < 0 && !recule)) return video.pause()
    if (ecart > 0 && !bloquee) {
      const vitesse = Math.min(2.5, Math.max(0.25, ecart / RETARD))
      if (Math.abs(vitesse / video.playbackRate - 1) > 0.15) video.playbackRate = vitesse
      if (video.paused) video.play().catch((e: DOMException) => { bloquee ||= e.name === 'NotAllowedError' })
    } else {
      video.pause()
      if (!video.seeking) video.currentTime += Math.abs(ecart) < 0.1 ? ecart : ecart * 0.4
    }
    boucle = requestAnimationFrame(rejoindre)
  }
  video.addEventListener('loadedmetadata', () => { boucle ||= requestAnimationFrame(rejoindre) })

  return {
    /** Le film suit le défilement (`s`, 0 à 1 dans la section) : il avance, s'arrête et recule avec lui. */
    suivre(s: number, visible: boolean) {
      const voulue = Math.min(1, s / FIN)
      // Un film un peu en avance attend le doigt : il ne revient en arrière que si l'on remonte.
      if (voulue !== cible) recule = voulue < cible
      cible = voulue
      if (!visible) { cancelAnimationFrame(boucle); boucle = 0; return video.pause() }
      if (!connue && s > 0.5) video.currentTime = cible * duree()
      connue = true
      boucle ||= requestAnimationFrame(rejoindre)
    },
    arreter() {
      arrete = true
      cancelAnimationFrame(boucle)
      video.pause()
      video.removeAttribute('src')
      video.load()
      video.remove()
    },
  }
}
