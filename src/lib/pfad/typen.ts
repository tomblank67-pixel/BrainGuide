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

/** Gemeinsame Felder aller Einheiten (Chinesisch und andere Sprachen). */
export type EinheitBasis = {
  id: string
  titel: string
  beschreibung: string
  emoji: string
  /** Schwierigkeit 1 (Anfang) … 9 (fortgeschritten): steuert Hilfen, Optionen, Eingabeaufgaben */
  stufe: number
  /** kurze Grammatik-/Lerntipps (Markdown), werden vor der Einheit angezeigt */
  tipps?: string
  /** nur in Kursen mit Niveaus (GER): "A1" … "C2" */
  niveau?: string
}

/** Chinesisch-Einheit (Profil "chinesisch"). */
export type Einheit = EinheitBasis & {
  woerter: Wort[]
  saetze: Satz[]
  zeichen?: Zeichen[]
  verwechslungen?: Verwechslung[]
}

// ---------- Allgemeine Sprachkurse (Profil "sprache", z. B. Englisch) ----------

/** Wort/Ausdruck in der Fremdsprache. */
export type SWort = {
  id: string
  fremd: string
  de: string
  /** weitere akzeptierte deutsche Übersetzungen */
  alt?: string[]
  /** weitere akzeptierte Schreibweisen in der Fremdsprache (z. B. US/GB) */
  varianten?: string[]
  hinweis?: string
  /** Beispielsatz in der Fremdsprache */
  beispiel?: string
}

/** Satz in der Fremdsprache mit deutscher Übersetzung. */
export type SSatz = {
  id: string
  fremd: string
  de: string
  alt?: string[]
  /** weitere richtige Formulierungen in der Fremdsprache */
  varianten?: string[]
  /** Lückentext: Wort(e) aus "fremd", die als Lücke abgefragt werden, plus falsche Optionen */
  luecke?: string
  falsch?: string[]
  erklaerung?: string
}

export type SFrage = { frage: string; optionen: string[]; richtig: number; erklaerung: string }

/** Selbst geschriebene Übungen (Fortgeschrittene). Format: CONTENT.md */
export type SAufgabe =
  | { id: string; typ: 'kollokation' | 'grammatik' | 'register' | 'idiom' | 'synonym'; frage?: string; satz?: string; optionen: string[]; richtig: number; erklaerung: string }
  | { id: string; typ: 'umformung'; satz: string; schluessel: string; anfang?: string; ende?: string; loesungen: string[]; erklaerung: string }
  | { id: string; typ: 'wortbildung'; satz: string; stamm: string; loesungen: string[]; erklaerung: string }
  | { id: string; typ: 'fehler'; satz: string; fehler: string; korrektur: string[]; erklaerung: string }
  | { id: string; typ: 'lesen'; titel?: string; text: string; fragen: SFrage[] }
  | { id: string; typ: 'hoerverstehen'; text: string; fragen: SFrage[] }

export type SprachEinheit = EinheitBasis & {
  niveau: string
  woerter: SWort[]
  saetze: SSatz[]
  aufgaben?: SAufgabe[]
}

/** Was ladePfad liefert – je nach Kursprofil. */
export type RohEinheit = Einheit | SprachEinheit

export type NiveauInfo = { id: string; titel: string; beschreibung?: string }

/** "chinesisch" = Hanzi/Pinyin/Töne/Radikale; "sprache" = allgemeine Fremdsprache (z. B. Englisch). */
export type PfadProfil = 'chinesisch' | 'sprache'

export type PfadKonfig = {
  einheiten: string[]
  profil?: PfadProfil
  /** GER-Niveaus in Reihenfolge; dann braucht jede Einheit "niveau" */
  niveaus?: NiveauInfo[]
  /** umschaltbare Stimmen für Vorlesen und Spracherkennung, z. B. ["en-GB", "en-US"] */
  stimmen?: string[]
  /** optional: nur diese Übungsarten erzeugen (Profil "sprache") */
  uebungen?: string[]
}

// ---------- Pfad (berechnet) ----------

export type KnotenArt = 'lernen' | 'saetze' | 'zeichen' | 'hoeren' | 'truhe' | 'praxis' | 'test' | 'training'

export type Knoten = {
  /** dauerhafte ID: "<einheit>.<art><nr>", z. B. "begruessung.lernen1" */
  id: string
  art: KnotenArt
  titel: string
  einheit: string
  /** bei "lernen": die neuen Wörter dieses Knotens */
  woerter?: string[]
}

export type PfadEinheit<E extends EinheitBasis = Einheit> = E & {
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

/** Große Vorgabe: Zeichen (zh), deutscher Text (text), Fremdsprachentext (fremd, "___" = Lücke), kleiner Zusatz (unter). */
export type Vorgabe = { zh?: Zh; text?: string; fremd?: string; unter?: string }

/** woerter = Schlüssel der geübten Einträge (Wörter, Sätze, Aufgaben) für die Stärke-Statistik */
type Basis = { woerter: string[]; erklaerung?: string }

export type Aufgabe = Basis &
  (
    | { typ: 'neu'; wort: Wort }
    | {
        typ: 'auswahl'
        titel: string
        /** große Anzeige (Zeichen oder deutscher Text) */
        vorgabe?: Vorgabe
        /** Lesetext (Leseverständnis) */
        kontext?: { titel?: string; text: string }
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
        richtung: 'zh' | 'de' | 'fremd'
        vorgabe?: Vorgabe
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
        vorgabe?: Vorgabe
        audio?: string
        nurAudio?: boolean
        /** "pinyin" vergleicht tonbewusst (Ziffern erlaubt), "zh" akzeptiert Zeichen oder Pinyin, "fremd" = z. B. Englisch */
        modus: 'pinyin' | 'de' | 'zh' | 'fremd'
        /** vorgegebenes Schlüssel-/Stammwort (Umformung, Wortbildung) */
        schluessel?: string
        /** Eingabe steht zwischen vor … nach (Umformung) */
        rahmen?: { vor: string; nach: string }
        antworten: string[]
        /** für modus "zh": Pinyin, das ebenfalls akzeptiert wird */
        pinyin?: string
        platzhalter: string
      }
    | { typ: 'zeichnen'; zeichen: Zeichen | Wort }
    | { typ: 'sprechen'; zh?: Zh; text?: string; de: string; ziel: string }
    | { typ: 'vokabel'; wort: SWort }
    | {
        typ: 'fehler'
        titel: string
        /** Satz in Wörtern; fehler = [von, bis] (inklusive) */
        teile: string[]
        fehler: [number, number]
        korrektur: string[]
        anzeige: string
      }
  )

export type Pinyinmodus = 'auto' | 'immer' | 'nie'
