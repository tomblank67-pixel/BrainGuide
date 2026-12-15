// Hilfsfunktionen für Pinyin: Töne erkennen/setzen, Eingaben mit Tonziffern (ni3 hao3) verstehen.

const TOENE: Record<string, string[]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
}
const ZU_BASIS = new Map<string, [string, number]>()
for (const [v, ts] of Object.entries(TOENE)) ts.forEach((t, i) => ZU_BASIS.set(t, [v, i + 1]))

export const TON_NAMEN = ['', '1. Ton (hoch, gleichbleibend)', '2. Ton (steigend)', '3. Ton (fallend-steigend)', '4. Ton (fallend)', 'neutraler Ton']

/** Ton einer Silbe: 1–4, 5 = neutral. */
export function tonVon(silbe: string): number {
  for (const ch of silbe.normalize('NFC')) {
    const b = ZU_BASIS.get(ch)
    if (b) return b[1]
  }
  return 5
}

/** Silbe ohne Tonzeichen (ü bleibt erhalten). */
export function ohneTon(s: string): string {
  return [...s.normalize('NFC')].map((ch) => ZU_BASIS.get(ch)?.[0] ?? ch).join('')
}

/** Setzt den Ton auf eine Silbe ohne Tonzeichen (Regel: a/e zuerst, bei "ou" das o, sonst letzter Vokal). */
export function setzeTon(silbe: string, ton: number): string {
  const s = ohneTon(silbe).replace(/v/g, 'ü')
  if (ton < 1 || ton > 4) return s
  let pos = s.search(/[ae]/)
  if (pos < 0) pos = s.indexOf('ou')
  if (pos < 0) {
    for (let i = s.length - 1; i >= 0; i--)
      if ('iouü'.includes(s[i])) {
        pos = i
        break
      }
  }
  if (pos < 0) return s
  return s.slice(0, pos) + TOENE[s[pos]][ton - 1] + s.slice(pos + 1)
}

/** Wandelt "ni3hao3" / "ni3 hao3" / "lv4" in Tonzeichen um. */
export function ziffernZuZeichen(eingabe: string): string {
  return eingabe.replace(/([a-züv]+)([1-5])/gi, (_, silbe: string, z: string) => setzeTon(silbe.toLowerCase(), Number(z)))
}

/** Vergleichsform: klein, ohne Leerzeichen/Apostroph/Satzzeichen, Tonziffern → Tonzeichen. */
export function pinyinNormal(s: string): string {
  return ziffernZuZeichen(s.toLowerCase())
    .normalize('NFC')
    .replace(/v/g, 'ü')
    .replace(/[\s'’·.,!?;:。，！？、-]/g, '')
}

/** Ganz ohne Töne und ü→u: für „fast richtig“. */
export const pinyinOhneToene = (s: string) => ohneTon(pinyinNormal(s)).replace(/ü/g, 'u')

/**
 * Falsche Pinyin-Varianten: verändert den Ton einzelner markierter Silbenvokale.
 * Liefert bis zu `anzahl` unterschiedliche Varianten.
 */
export function tonVarianten(py: string, anzahl: number): string[] {
  const zeichen = [...py.normalize('NFC')]
  const marken = zeichen.map((c, i) => (ZU_BASIS.has(c) ? i : -1)).filter((i) => i >= 0)
  const ergebnis = new Set<string>()
  let versuche = 0
  while (ergebnis.size < anzahl && versuche++ < 40 && marken.length) {
    const kopie = [...zeichen]
    const wieviele = marken.length > 1 && Math.random() < 0.5 ? 2 : 1
    const gewaehlt = [...marken].sort(() => Math.random() - 0.5).slice(0, wieviele)
    for (const i of gewaehlt) {
      const [v, alt] = ZU_BASIS.get(kopie[i])!
      let neu = alt
      while (neu === alt) neu = 1 + Math.floor(Math.random() * 4)
      kopie[i] = TOENE[v][neu - 1]
    }
    const v = kopie.join('')
    if (v !== py) ergebnis.add(v)
  }
  return [...ergebnis]
}
