// Vorlesen über die Sprachausgabe des Geräts (kostenlos, funktioniert auf iPhone und PC).
export const kannVorlesen = typeof window !== 'undefined' && 'speechSynthesis' in window

export function vorlesen(text: string, sprache?: string) {
  if (!kannVorlesen || !text) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  if (sprache) {
    u.lang = sprache
    const stimme = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(sprache))
    if (stimme) u.voice = stimme
  }
  u.rate = 0.85
  speechSynthesis.speak(u)
}
