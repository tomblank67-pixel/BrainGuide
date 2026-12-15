// Vorlesen über die Sprachausgabe des Geräts (kostenlos, funktioniert auf iPhone und PC).
export const kannVorlesen = typeof window !== 'undefined' && 'speechSynthesis' in window

export function vorlesen(text: string, sprache?: string, tempo = 0.85) {
  if (!kannVorlesen || !text) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (sprache) {
    u.lang = sprache
    const stimme = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(sprache))
    if (stimme) u.voice = stimme
  }
  u.rate = tempo
  speechSynthesis.speak(u)
}

type Erkennung = {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  start: () => void
  stop: () => void
  abort: () => void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

const ErkennungKlasse: (new () => Erkennung) | undefined =
  typeof window === 'undefined'
    ? undefined
    : ((window as unknown as Record<string, unknown>).SpeechRecognition ??
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition) as (new () => Erkennung) | undefined

/** Spracherkennung (Mikrofon) – nicht in jedem Browser verfügbar. */
export const kannZuhoeren = !!ErkennungKlasse

/** Hört einmal zu und liefert alle erkannten Varianten. */
export function zuhoeren(sprache: string): { ergebnis: Promise<string[]>; stopp: () => void } {
  if (!ErkennungKlasse) return { ergebnis: Promise.reject(new Error('nicht unterstützt')), stopp: () => {} }
  const r = new ErkennungKlasse()
  r.lang = sprache
  r.interimResults = false
  r.maxAlternatives = 5
  const ergebnis = new Promise<string[]>((resolve, reject) => {
    let fertig = false
    r.onresult = (e) => {
      fertig = true
      const alt = e.results[0]
      resolve(Array.from({ length: alt.length }, (_, i) => alt[i].transcript))
    }
    r.onerror = (e) => {
      fertig = true
      reject(new Error(e.error))
    }
    r.onend = () => !fertig && resolve([])
  })
  r.start()
  return { ergebnis, stopp: () => r.stop() }
}
