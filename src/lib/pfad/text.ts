// Textvergleich für Sprachkurse mit lateinischer Schrift (z. B. Englisch):
// Groß-/Kleinschreibung, Satzzeichen und Kurzformen (don't = do not) werden ignoriert,
// kleine Tippfehler zählen als „fast richtig“ – aber nicht an Wortenden (dort stecken meist Grammatikfehler).

const KURZ: [RegExp, string][] = [
  [/\bwon't\b/g, 'will not'],
  [/\bcan't\b/g, 'cannot'],
  [/\bshan't\b/g, 'shall not'],
  [/\bain't\b/g, 'is not'],
  [/n't\b/g, ' not'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/'ll\b/g, ' will'],
  [/\bi'm\b/g, 'i am'],
  [/\blet's\b/g, 'let us'],
]

/** Vergleichsformen eines Textes (mehrere, weil „'d“ = would oder had sein kann). */
export function normVarianten(s: string): string[] {
  let t = s
    .toLowerCase()
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”„"«»]/g, ' ')
    .replace(/[.,!?;:()…–—]/g, ' ')
    .replace(/\s+-\s+/g, ' ')
  for (const [re, ersatz] of KURZ) t = t.replace(re, ersatz)
  t = t.replace(/\bcan not\b/g, 'cannot').replace(/\s+/g, ' ').trim()
  if (!/'d\b/.test(t)) return [t]
  return [t.replace(/'d\b/g, ' would'), t.replace(/'d\b/g, ' had'), t].map((x) => x.replace(/\s+/g, ' ').trim())
}

export const normFremd = (s: string) => normVarianten(s)[0]

export function abstand(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/**
 * Kleiner Tippfehler? Genau ein Wort weicht ab, höchstens 1 Zeichen pro 7 Buchstaben (mind. 6 Buchstaben),
 * und nicht am Wortanfang (in-/un-) oder an den letzten zwei Buchstaben (-s, -ed, -ing …).
 */
export function istTippfehler(eingabe: string, loesung: string) {
  const a = eingabe.split(' '), b = loesung.split(' ')
  if (a.length !== b.length) return false
  const anders = a.map((w, i) => [w, b[i]] as const).filter(([x, y]) => x !== y)
  if (anders.length !== 1) return false
  const [x, y] = anders[0]
  if (y.length < 6 || abstand(x, y) > Math.max(1, Math.floor(y.length / 7))) return false
  if (x.slice(0, 2) !== y.slice(0, 2) || x.slice(-2) !== y.slice(-2)) return false
  return true
}

/** Vergleicht eine Eingabe mit mehreren richtigen Lösungen. */
export function vergleicheFremd(eingabe: string, loesungen: string[]): 'richtig' | 'fast' | 'falsch' {
  const e = normVarianten(eingabe)
  const ls = loesungen.flatMap(normVarianten)
  if (e.some((x) => ls.includes(x))) return 'richtig'
  if (e.some((x) => ls.some((l) => istTippfehler(x, l)))) return 'fast'
  return 'falsch'
}

/** Satz in Wörter zerlegen (Satzzeichen am Rand gehören zum Wort, für die Anzeige). */
export const woerterVon = (s: string) => s.trim().split(/\s+/).filter(Boolean)

/** Wort ohne Satzzeichen am Rand (für Kacheln beim Satzbau). */
export const ohneRand = (w: string) => w.replace(/^[„“"'(«]+|[.,!?;:"“”)»]+$/g, '')
