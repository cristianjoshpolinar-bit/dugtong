import type { ReactNode } from 'react'

// Minimal, safe renderer for IEC content: "## heading", "- bullet", "1. step", paragraphs.
// Renders text nodes only (no HTML injection).
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flush = () => {
    if (!list) return
    const items = list.items.map((t, i) => <li key={i}>{t}</li>)
    out.push(list.ordered ? <ol key={out.length}>{items}</ol> : <ul key={out.length}>{items}</ul>)
    list = null
  }
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { flush(); continue }
    if (line.startsWith('## ')) { flush(); out.push(<h2 key={out.length}>{line.slice(3)}</h2>); continue }
    const b = line.match(/^[-•]\s+(.*)/)
    const o = line.match(/^\d+\.\s+(.*)/)
    if (b || o) {
      const ordered = !!o
      if (!list || list.ordered !== ordered) { flush(); list = { ordered, items: [] } }
      list.items.push((b ?? o)![1])
      continue
    }
    flush()
    out.push(<p key={out.length}>{line}</p>)
  }
  flush()
  return <div className="prose-dg text-[15px] text-gray-700">{out}</div>
}
