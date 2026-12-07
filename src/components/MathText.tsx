import { memo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { splitMath } from '../core/math'

export const MathText = memo(function MathText({ text, className = '' }: { text: string; className?: string }) {
  return <div className={`math-text ${className}`}>
    {splitMath(text).map((part, index) => {
      if (!part.math) return <span key={index}>{part.text}</span>
      const html = katex.renderToString(part.text, {
        displayMode: part.display,
        throwOnError: false,
        trust: false,
        output: 'htmlAndMathml',
      })
      return <span className={part.display ? 'math-display' : 'math-inline'} key={index} dangerouslySetInnerHTML={{ __html: html }} />
    })}
  </div>
})
