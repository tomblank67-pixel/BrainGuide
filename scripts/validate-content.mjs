#!/usr/bin/env node
// Prüft alle Lerninhalte unter public/content/ gegen das Format aus CONTENT.md.
// Läuft automatisch vor jedem Build (npm run build) – fehlerhafte Inhalte gehen so nie online.
// Manuell: npm run check-content
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = new URL('../public/content/', import.meta.url).pathname
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/
const fehler = []
const warnungen = []
const benutzt = new Set()
let stats = { lernfelder: 0, kurse: 0, lektionen: 0, karten: 0, fragen: 0, einheiten: 0, woerter: 0, saetze: 0 }

const rel = (p) => relative(ROOT, p) || '.'
const err = (datei, msg) => fehler.push(`${rel(datei)}: ${msg}`)

function lese(datei) {
  benutzt.add(datei)
  if (!existsSync(datei)) return err(datei, 'Datei fehlt'), null
  try {
    return JSON.parse(readFileSync(datei, 'utf8'))
  } catch (e) {
    return err(datei, `kein gültiges JSON (${e.message})`), null
  }
}

function text(datei, obj, feld, pflicht = true) {
  const v = obj?.[feld]
  if (v === undefined) return pflicht ? err(datei, `Feld "${feld}" fehlt`) : undefined
  if (typeof v !== 'string' || !v.trim()) err(datei, `Feld "${feld}" muss ein nicht-leerer Text sein`)
}

function liste(datei, obj, feld) {
  const v = obj?.[feld]
  if (!Array.isArray(v)) return err(datei, `Feld "${feld}" muss eine Liste sein`), []
  return v
}

function ids(datei, eintraege, was) {
  const gesehen = new Set()
  eintraege.forEach((e, i) => {
    if (typeof e?.id !== 'string' || !ID.test(e.id))
      err(datei, `${was} #${i + 1}: "id" muss aus Kleinbuchstaben, Zahlen und - bestehen (ist: ${JSON.stringify(e?.id)})`)
    else if (gesehen.has(e.id)) err(datei, `${was}: id "${e.id}" ist doppelt`)
    else gesehen.add(e.id)
  })
}

function pruefeLektion(datei, info) {
  const l = lese(datei)
  if (!l) return
  stats.lektionen++
  if (l.id !== info.id) err(datei, `"id" (${l.id}) passt nicht zum Eintrag in kurs.json (${info.id})`)
  text(datei, l, 'titel')
  for (const f of ['beschreibung', 'lerntext', 'zusammenfassung']) text(datei, l, f, false)
  const karten = l.karten === undefined ? [] : liste(datei, l, 'karten')
  const quiz = l.quiz === undefined ? [] : liste(datei, l, 'quiz')
  if (!l.lerntext && !karten.length && !quiz.length) warnungen.push(`${rel(datei)}: Lektion ist noch leer`)
  ids(datei, karten, 'Karte')
  karten.forEach((k, i) => {
    stats.karten++
    const wo = `Karte ${k?.id ?? '#' + (i + 1)}`
    for (const f of ['vorne', 'hinten']) if (typeof k?.[f] !== 'string' || !k[f].trim()) err(datei, `${wo}: "${f}" fehlt`)
    for (const f of ['aussprache', 'beispiel', 'hinweis'])
      if (k?.[f] !== undefined && typeof k[f] !== 'string') err(datei, `${wo}: "${f}" muss Text sein`)
    if (k?.vorlesen !== undefined && !['vorne', 'hinten', false].includes(k.vorlesen))
      err(datei, `${wo}: "vorlesen" muss "vorne", "hinten" oder false sein`)
  })
  ids(datei, quiz, 'Quizfrage')
  quiz.forEach((q, i) => {
    stats.fragen++
    const wo = `Quizfrage ${q?.id ?? '#' + (i + 1)}`
    if (typeof q?.frage !== 'string' || !q.frage.trim()) err(datei, `${wo}: "frage" fehlt`)
    if (q?.typ === 'auswahl') {
      if (!Array.isArray(q.optionen) || q.optionen.length < 2) err(datei, `${wo}: "optionen" braucht mindestens 2 Einträge`)
      else if (!Number.isInteger(q.richtig) || q.richtig < 0 || q.richtig >= q.optionen.length)
        err(datei, `${wo}: "richtig" muss der Index (ab 0) einer Option sein`)
    } else if (q?.typ === 'eingabe') {
      if (!Array.isArray(q.antworten) || !q.antworten.length || q.antworten.some((a) => typeof a !== 'string'))
        err(datei, `${wo}: "antworten" braucht mindestens eine richtige Antwort (Text)`)
    } else err(datei, `${wo}: "typ" muss "auswahl" oder "eingabe" sein`)
  })
}

// Lernpfad-Einheit (z. B. Chinesisch), Format: CONTENT.md → „Lernpfad“
function pruefeEinheit(datei, id) {
  const e = lese(datei)
  if (!e) return
  stats.einheiten++
  if (e.id !== id) err(datei, `"id" (${e.id}) passt nicht zum Eintrag in kurs.json (${id})`)
  for (const f of ['titel', 'beschreibung', 'emoji']) text(datei, e, f)
  text(datei, e, 'tipps', false)
  if (!Number.isInteger(e.stufe) || e.stufe < 1 || e.stufe > 9) err(datei, `"stufe" muss eine ganze Zahl von 1 bis 9 sein`)
  const woerter = liste(datei, e, 'woerter')
  const saetze = liste(datei, e, 'saetze')
  if (woerter.length < 4) err(datei, 'eine Einheit braucht mindestens 4 Wörter')
  ids(datei, woerter, 'Wort')
  woerter.forEach((w, i) => {
    stats.woerter++
    const wo = `Wort ${w?.id ?? '#' + (i + 1)}`
    for (const f of ['zh', 'py', 'de']) if (typeof w?.[f] !== 'string' || !w[f].trim()) err(datei, `${wo}: "${f}" fehlt`)
    if (w?.alt !== undefined && (!Array.isArray(w.alt) || w.alt.some((x) => typeof x !== 'string'))) err(datei, `${wo}: "alt" muss eine Liste von Texten sein`)
    if (/[0-9]/.test(w?.py ?? '')) err(datei, `${wo}: Pinyin bitte mit Tonzeichen (nǐ), nicht mit Ziffern`)
  })
  ids(datei, saetze, 'Satz')
  saetze.forEach((s, i) => {
    stats.saetze++
    const wo = `Satz ${s?.id ?? '#' + (i + 1)}`
    for (const f of ['zh', 'py', 'de']) if (typeof s?.[f] !== 'string' || !s[f].trim()) return err(datei, `${wo}: "${f}" fehlt`)
    const zh = s.zh.trim().split(/\s+/), py = s.py.trim().split(/\s+/)
    if (zh.length !== py.length) err(datei, `${wo}: zh hat ${zh.length} Teile, py hat ${py.length} – sie müssen Wort für Wort zusammenpassen`)
    if (/[。，！？.,!?]/.test(s.zh)) err(datei, `${wo}: keine Satzzeichen in "zh" (werden aus "de" abgeleitet)`)
    if (s.luecke !== undefined) {
      if (!Number.isInteger(s.luecke) || s.luecke < 0 || s.luecke >= zh.length) err(datei, `${wo}: "luecke" muss ein Index (ab 0) in zh sein`)
      if (!Array.isArray(s.falsch) || !s.falsch.length) err(datei, `${wo}: zu "luecke" gehört "falsch" (Liste falscher Optionen)`)
      else if (s.falsch.includes(zh[s.luecke])) err(datei, `${wo}: die richtige Lösung steht auch in "falsch"`)
    }
  })
  ;(e.zeichen ?? []).forEach((z, i) => {
    const wo = `Zeichen ${z?.id ?? '#' + (i + 1)}`
    for (const f of ['id', 'zh', 'py', 'de']) if (typeof z?.[f] !== 'string') err(datei, `${wo}: "${f}" fehlt`)
    if (!Array.isArray(z?.teile) || z.teile.length < 2 || z.teile.some((t) => !t?.zh || !t?.de)) err(datei, `${wo}: "teile" braucht mindestens 2 Einträge mit zh und de`)
  })
  ;(e.verwechslungen ?? []).forEach((v, i) => {
    for (const s of ['a', 'b']) if (!v?.[s]?.zh || !v?.[s]?.py || !v?.[s]?.de) err(datei, `Verwechslung #${i + 1}: "${s}" braucht zh, py und de`)
  })
}

function pruefeKurs(ordner, info) {
  const datei = join(ordner, 'kurs.json')
  const k = lese(datei)
  if (!k) return
  stats.kurse++
  if (k.id !== info.id) err(datei, `"id" (${k.id}) passt nicht zum Eintrag in lernfeld.json (${info.id})`)
  text(datei, k, 'titel')
  if (k.sprache !== undefined && !/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(k.sprache))
    err(datei, `"sprache" muss ein Sprachcode wie "zh-CN" oder "es-ES" sein`)
  if (k.pfad !== undefined) {
    const einheiten = liste(datei, k.pfad, 'einheiten')
    const gesehen = new Set()
    for (const id of einheiten) {
      if (typeof id !== 'string' || !ID.test(id)) err(datei, `pfad.einheiten: ungültige ID ${JSON.stringify(id)}`)
      else if (gesehen.has(id)) err(datei, `pfad.einheiten: "${id}" ist doppelt`)
      else gesehen.add(id), pruefeEinheit(join(ordner, 'einheiten', `${id}.json`), id)
    }
  }
  const lektionen = liste(datei, k, 'lektionen')
  ids(datei, lektionen, 'Lektion')
  lektionen.forEach((l) => {
    text(datei, l, 'titel')
    if (l?.id && ID.test(l.id)) pruefeLektion(join(ordner, `${l.id}.json`), l)
  })
}

function pruefeLernfeld(info) {
  const ordner = join(ROOT, info.id)
  const datei = join(ordner, 'lernfeld.json')
  const f = lese(datei)
  if (!f) return
  stats.lernfelder++
  if (f.id !== info.id) err(datei, `"id" (${f.id}) passt nicht zum Eintrag in index.json (${info.id})`)
  for (const feld of ['titel', 'beschreibung', 'emoji']) text(datei, f, feld)
  const kurse = liste(datei, f, 'kurse')
  ids(datei, kurse, 'Kurs')
  kurse.forEach((k) => {
    text(datei, k, 'titel')
    if (k?.id && ID.test(k.id)) pruefeKurs(join(ordner, k.id), k)
  })
}

const indexDatei = join(ROOT, 'index.json')
const index = lese(indexDatei)
if (index) {
  const felder = liste(indexDatei, index, 'lernfelder')
  ids(indexDatei, felder, 'Lernfeld')
  felder.forEach((f, i) => {
    for (const feld of ['titel', 'beschreibung', 'emoji']) if (!f?.[feld]) err(indexDatei, `Lernfeld #${i + 1}: "${feld}" fehlt`)
    if (f?.farbe !== undefined && !/^#[0-9a-fA-F]{6}$/.test(f.farbe)) err(indexDatei, `Lernfeld ${f.id}: "farbe" muss z. B. "#E63946" sein`)
    if (f?.id && ID.test(f.id)) pruefeLernfeld(f)
  })
}

// Dateien, die nirgends verlinkt sind, tauchen in der App nie auf.
;(function verwaist(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) verwaist(p)
    else if (name.endsWith('.json') && !benutzt.has(p)) warnungen.push(`${rel(p)}: wird nirgends eingebunden (fehlt der Eintrag in kurs.json/lernfeld.json?)`)
  }
})(ROOT)

for (const w of warnungen) console.warn(`⚠️  ${w}`)
if (fehler.length) {
  console.error(`\n❌ ${fehler.length} Fehler in den Lerninhalten:\n`)
  for (const f of fehler) console.error(`   • ${f}`)
  console.error('')
  process.exit(1)
}
console.log(
  `✅ Inhalte ok: ${stats.lernfelder} Lernfelder, ${stats.kurse} Kurse, ${stats.lektionen} Lektionen, ${stats.karten} Karten, ${stats.fragen} Quizfragen` +
    (stats.einheiten ? `, ${stats.einheiten} Pfad-Einheiten (${stats.woerter} Wörter, ${stats.saetze} Sätze)` : ''),
)
