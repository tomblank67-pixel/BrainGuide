// Datenformat des Lernpfads (z. B. Chinesisch). Inhalte: public/content/<feld>/<kurs>/einheiten/<id>.json
// Beschreibung für Inhalts-Chats: CONTENT.md → Abschnitt „Lernpfad“.

/** Ein Wort/Ausdruck. zh = Schriftzeichen, py = Pinyin mit Tonzeichen, de = Deutsch. */
export type Wort = {
  id: string
  zh: string
  py: string
  de: string
  /** weitere akzeptierte deutsche Übersetzungen */
  alt?: string[]
  hinweis?: string
}

/**
 * Ein Satz. zh und py sind Wort für Wort durch Leerzeichen getrennt (gleich viele Teile!),
 * z. B. zh "我 是 学生", py "wǒ shì xuésheng". Satzzeichen werden aus "de" abgeleitet.
 */
export type Satz = {
  id: string
  zh: string
  py: string
  de: string
  /** weitere akzeptierte deutsche Übersetzungen (ganze Sätze) */
  alt?: string[]
  /** Lückentext: Index des Teils (ab 0), der als Lücke abgefragt wird, plus falsche Optionen */
  luecke?: number
  falsch?: string[]
  /** Grammatik-Erklärung, wird bei Fehlern und beim Satzbau gezeigt */
  erklaerung?: string
}

/** Ein Schriftzeichen mit seinen Bestandteilen (Radikale). */
export type Zeichen = {
  id: string
  zh: string
  py: string
  de: string
  teile: { zh: string; de: string }[]
  merk?: string
}

/** Zwei leicht verwechselbare Zeichen/Wörter (Minimalpaar), z. B. 买 / 卖. */
export type Verwechslung = {
  id: string
  a: { zh: string; py: string; de: string }
  b: { zh: string; py: string; de: string }
  merk?: string
}

export type Einheit = {
  id: string
  titel: string
  beschreibung: string
  emoji: string
  /** Schwierigkeit 1 (Anfang) … 6 (fortgeschritten): steuert Hilfen, Optionen, Eingabeaufgaben */
  stufe: number
  /** kurze Grammatik-/Lerntipps (Markdown), werden vor der Einheit angezeigt */
  tipps?: string
  woerter: Wort[]
  saetze: Satz[]
  zeichen?: Zeichen[]
  verwechslungen?: Verwechslung[]
}

export type PfadKurs = {
  id: string
  titel: string
  sprache?: string
  pfad: { einheiten: string[] }
}

// ---------- Pfad (berechnet) ----------

export type KnotenArt = 'lernen' | 'saetze' | 'zeichen' | 'hoeren' | 'truhe' | 'praxis' | 'test'

export type Knoten = {
  /** dauerhafte ID: "<einheit>.<art><nr>", z. B. "begruessung.lernen1" */
  id: string
  art: KnotenArt
  titel: string
  einheit: string
  /** bei "lernen": die neuen Wörter dieses Knotens */
  woerter?: string[]
}

export type PfadEinheit = Einheit & {
  index: number
  farbe: string
  knoten: Knoten[]
  /** endlos generierte Meisterrunde */
  endlos?: boolean
}

// ---------- Übungen ----------

/** Text mit optionalem Pinyin, Teile Wort für Wort. */
export type Zh = { teile: string[]; py?: string[] }

export type Option = { text: string; zh?: boolean; py?: string }

type Basis = { woerter: string[]; erklaerung?: string }

export type Aufgabe = Basis &
  (
    | { typ: 'neu'; wort: Wort }
    | {
        typ: 'auswahl'
        titel: string
        /** große Anzeige (Zeichen oder deutscher Text) */
        vorgabe?: { zh?: Zh; text?: string }
        /** Text, der vorgelesen wird (Hörübung: Vorgabe wird ausgeblendet) */
        audio?: string
        nurAudio?: boolean
        optionen: Option[]
        richtig: number
        /** Lückentext: Satzteile mit null an der Lücke */
        luecke?: { teile: (string | null)[]; py?: (string | null)[]; de: string }
      }
    | { typ: 'paare'; titel: string; paare: { links: Option; rechts: Option }[] }
    | {
        typ: 'bauen'
        titel: string
        richtung: 'zh' | 'de'
        vorgabe?: { zh?: Zh; text?: string }
        audio?: string
        nurAudio?: boolean
        kacheln: Option[]
        /** akzeptierte Lösungen als Kachel-Texte */
        loesungen: string[][]
        anzeige: string
      }
    | {
        typ: 'eingabe'
        titel: string
        vorgabe?: { zh?: Zh; text?: string }
        audio?: string
        nurAudio?: boolean
        /** "pinyin" vergleicht tonbewusst (Ziffern erlaubt), "zh" akzeptiert Zeichen oder Pinyin */
        modus: 'pinyin' | 'de' | 'zh'
        antworten: string[]
        /** für modus "zh": Pinyin, das ebenfalls akzeptiert wird */
        pinyin?: string
        platzhalter: string
      }
    | { typ: 'zeichnen'; zeichen: Zeichen | Wort }
    | { typ: 'sprechen'; zh: Zh; de: string; ziel: string }
  )

export type Pinyinmodus = 'auto' | 'immer' | 'nie'
