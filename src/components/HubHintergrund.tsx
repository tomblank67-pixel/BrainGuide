// Dekorativer, animierter Hintergrund für die Hub-Seiten (Start, Entdecken, Kalender, Einstellungen, Login).
// Reine CSS-Animationen auf transform/opacity → flüssig auch auf dem iPhone. Bei "Bewegung reduzieren" ruhig.

const SYMBOLE = ['文', 'A', '∑', 'π', '?', '✦', 'あ', '★', 'Ω', '✎', '學', 'é', '√', '!', '♪', 'ß']

export function HubHintergrund({ variante = 'hell' }: { variante?: 'hell' | 'rot' }) {
  return (
    <div className={`hub-bg hub-bg-${variante}`} aria-hidden="true">
      <div className="hub-blob b1" />
      <div className="hub-blob b2" />
      <div className="hub-blob b3" />
      <div className="hub-blob b4" />
      <div className="hub-muster" />
      <div className="hub-symbole">
        {SYMBOLE.map((s, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 61 + 7) % 100}%`,
              animationDuration: `${22 + ((i * 7) % 18)}s`,
              animationDelay: `${-((i * 13) % 30)}s`,
              fontSize: `${1 + ((i * 5) % 9) / 6}rem`,
            }}
          >
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
