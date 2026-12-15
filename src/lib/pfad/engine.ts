// Die Pfad-Engine ist sprachunabhängig: Übersicht, Übungsrunde, Fortschritt, XP und Karteikarten sind für alle
// Lernpfad-Kurse gleich. Welche Übungen es gibt, legt das Profil in kurs.json fest (pfad.profil):
//   "chinesisch" (Standard) → generator.ts mit Hanzi, Pinyin, Tönen, Radikalen, Nachzeichnen
//   "sprache"              → generator-sprache.ts mit GER-Niveaus, Einstufungstest und Übungen für Fortgeschrittene
import type { Kurs } from '../content'
import type { Aufgabe, Einheit, EinheitBasis, Knoten, NiveauInfo, PfadEinheit, PfadProfil, RohEinheit, SprachEinheit } from './typen'
import { ueberspringen, type PfadStand } from './fortschritt'
import { baueSitzung, bauePfad } from './generator'
import { NIVEAUS_STANDARD, baueSitzungS, bauePfadS } from './generator-sprache'

export type Sitzung = {
  aufgaben: Aufgabe[]
  stufe: number
  knoten: Knoten | null
  einheit: PfadEinheit<EinheitBasis>
  /** Sprungtest: so viele Fehler sind erlaubt (Standard 2) */
  maxFehler?: number
}

export type Engine = {
  profil: PfadProfil
  /** Sprachcode der Fremdsprache für Vorlesen/Spracherkennung (Standardstimme) */
  sprache: string
  stimmen: string[]
  niveaus: NiveauInfo[] | null
  bauePfad: (endlos: number) => PfadEinheit<EinheitBasis>[]
  baueSitzung: (knotenId: string, stand: PfadStand, opt: { audio: boolean }) => Sitzung | null
  /** Lob nach richtigen Antworten */
  lob: string[]
  maskottchen: string
}

export function erzeugeEngine(kurs: Kurs, einheiten: RohEinheit[]): Engine {
  const profil = kurs.pfad?.profil ?? 'chinesisch'
  if (profil === 'sprache') {
    const es = einheiten as SprachEinheit[]
    const niveaus = kurs.pfad?.niveaus?.length ? kurs.pfad.niveaus : NIVEAUS_STANDARD
    const sprache = kurs.sprache ?? 'en-GB'
    return {
      profil,
      sprache,
      stimmen: kurs.pfad?.stimmen?.length ? kurs.pfad.stimmen : [sprache],
      niveaus,
      bauePfad: (n) => bauePfadS(es, n),
      baueSitzung: (id, stand, opt) => baueSitzungS(id, bauePfadS(es, stand.endlos + 1), es, stand, { ...opt, niveaus, uebungen: kurs.pfad?.uebungen }),
      lob: ['Super!', 'Richtig!', 'Klasse!', 'Well done!', 'Spot on!', 'Excellent!', 'Brilliant!', 'Nailed it!'],
      maskottchen: '🦉',
    }
  }
  const es = einheiten as Einheit[]
  const sprache = kurs.sprache ?? 'zh-CN'
  return {
    profil: 'chinesisch',
    sprache,
    stimmen: [sprache],
    niveaus: null,
    bauePfad: (n) => bauePfad(es, n),
    baueSitzung: (id, stand, opt) => baueSitzung(id, bauePfad(es, stand.endlos + 1), es, stand, opt),
    lob: ['Super!', 'Richtig!', 'Klasse!', 'Stark!', 'Genau so!', 'Perfekt!', '太好了!', '很好!'],
    maskottchen: '🐼',
  }
}

/** Stimme, mit der vorgelesen/zugehört wird (eigene Wahl, sonst Kursstandard). */
export const stimmeVon = (engine: Engine, stand: PfadStand) =>
  stand.stimme && engine.stimmen.includes(stand.stimme) ? stand.stimme : engine.sprache

export const STIMMEN_NAME: Record<string, string> = {
  'en-GB': '🇬🇧 Britisch',
  'en-US': '🇺🇸 Amerikanisch',
  'en-AU': '🇦🇺 Australisch',
}

/**
 * Startniveau setzen (nach Einstufungstest oder eigener Wahl): Alle Einheiten unterhalb gelten als übersprungen,
 * bleiben aber offen. Bereits Erledigtes bleibt erhalten – es wird nie Fortschritt gelöscht.
 */
export function niveauSetzen(s: PfadStand, engine: Engine, niveau: string, vorschlag?: string): PfadStand {
  const niveaus = engine.niveaus ?? []
  const ziel = niveaus.findIndex((n) => n.id === niveau)
  const darunter = engine
    .bauePfad(1)
    .filter((e) => !e.endlos && niveaus.findIndex((n) => n.id === e.niveau) < ziel)
    .flatMap((e) => e.knoten.map((k) => k.id))
  return {
    ...s,
    erledigt: ueberspringen(s.erledigt, darunter),
    einstufung: { niveau, vorschlag, datum: new Date().toISOString() },
  }
}
