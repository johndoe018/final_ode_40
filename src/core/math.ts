const mathPattern = /(\$\$[\s\S]*?\$\$|\$(?:\\.|[^$\n])+\$)/g

export function splitMath(text: string) {
  return text.split(mathPattern).map((part, index) => {
    if (index % 2 === 0) return { text: part, math: false, display: false }
    const display = part.startsWith('$$')
    const delimiter = display ? 2 : 1
    return { text: part.slice(delimiter, -delimiter), math: true, display }
  })
}
