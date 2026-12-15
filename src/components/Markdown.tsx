import { marked } from 'marked'
import { useMemo } from 'react'

// Rendert Markdown aus den (eigenen, geprüften) Inhaltsdateien.
export function Markdown({ text }: { text: string }) {
  const html = useMemo(() => marked.parse(text, { async: false, gfm: true, breaks: true }), [text])
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
}
