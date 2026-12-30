import React from 'react'

interface HighlightTextProps {
  text: string
  terms: string[]
  highlightClassName?: string
}

/**
 * Highlights matched terms or prefixes inside a display string safely.
 */
export const HighlightText: React.FC<HighlightTextProps> = ({
  text,
  terms,
  highlightClassName = 'bg-[#f1dffb] text-[#5b1d80] rounded px-0.5 font-semibold',
}) => {
  const cleanTerms = terms
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2)

  if (cleanTerms.length === 0) {
    return <>{text}</>
  }

  const escaped = cleanTerms
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(regex)

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = cleanTerms.some((t) => part.toLowerCase() === t)
        if (isMatch) {
          return (
            <mark key={idx} className={highlightClassName}>
              {part}
            </mark>
          )
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>
      })}
    </>
  )
}
