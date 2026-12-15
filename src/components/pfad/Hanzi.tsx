import { useState } from 'react'
import type { Zh } from '../../lib/pfad/typen'

/** zeigen = Pinyin sichtbar, tippen = verschwommen bis man tippt, aus = kein Pinyin */
export type Hilfe = 'zeigen' | 'tippen' | 'aus'

/** Chinesischer Text mit Pinyin über jedem Wort (als <ruby>). */
export function Hanzi({ zh, hilfe, gross, className = '' }: { zh: Zh; hilfe: Hilfe; gross?: boolean; className?: string }) {
  const [offen, setOffen] = useState(false)
  const mitPy = hilfe !== 'aus' && zh.py && zh.py.length === zh.teile.length
  const verdeckt = hilfe === 'tippen' && !offen
  return (
    <span
      className={`hanzi ${gross ? 'gross' : ''} ${verdeckt ? 'py-verdeckt' : ''} ${className}`}
      lang="zh-CN"
      onClick={verdeckt ? (e) => (e.stopPropagation(), setOffen(true)) : undefined}
      title={verdeckt ? 'Tippen für Pinyin' : undefined}
    >
      {zh.teile.map((t, i) =>
        mitPy ? (
          <ruby key={i}>
            {t}
            <rt>{zh.py![i]}</rt>
          </ruby>
        ) : (
          <span key={i}>{t}</span>
        ),
      )}
    </span>
  )
}
