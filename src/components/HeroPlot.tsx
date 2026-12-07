import { useEffect, useRef } from 'react'

export function HeroPlot() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context) return
    const paint = () => {
      const width = element.clientWidth
      const height = element.clientHeight
      const ratio = window.devicePixelRatio || 1
      element.width = width * ratio
      element.height = height * ratio
      context.scale(ratio, ratio)
      const origin = { x: width * .23, y: height * .62 }
      context.lineWidth = 1
      context.strokeStyle = 'rgba(173, 156, 253, 0.13)'
      const grid = 32
      context.beginPath()
      for (let x = origin.x % grid; x <= width; x += grid) {
        context.moveTo(x, 0)
        context.lineTo(x, height)
      }
      for (let y = origin.y % grid; y <= height; y += grid) {
        context.moveTo(0, y)
        context.lineTo(width, y)
      }
      context.stroke()
      context.strokeStyle = 'rgba(193, 183, 255, 0.34)'
      context.beginPath()
      context.moveTo(origin.x, 14)
      context.lineTo(origin.x, height)
      context.moveTo(0, origin.y)
      context.lineTo(width - 12, origin.y)
      context.stroke()

      for (const [initial, opacity, weight] of [[-.40, .39, 1.4], [.34, .47, 1.6], [1, 1, 2.4]]) {
        const amplitude = height * .40 * initial
        context.strokeStyle = `rgba(177, 151, 255, ${opacity})`
        context.lineWidth = weight
        context.beginPath()
        for (let x = 0; x < width - 22; x += 1) {
          const t = (x - origin.x) / (width * .55)
          const y = origin.y - amplitude * Math.exp(-.62 * t) * Math.sin(5.55 * t + .23)
          if (!x) context.moveTo(x, y)
          else context.lineTo(x, y)
        }
        context.stroke()
      }
      const markerT = .183
      const markerX = origin.x + markerT * width * .55
      const markerY = origin.y - height * .40 * Math.exp(-.62 * markerT) * Math.sin(5.55 * markerT + .23)
      context.beginPath()
      context.arc(markerX, markerY, 8, 0, Math.PI * 2)
      context.fillStyle = 'rgba(173, 149, 255, .22)'
      context.fill()
      context.beginPath()
      context.arc(markerX, markerY, 3.4, 0, Math.PI * 2)
      context.fillStyle = '#c7b4ff'
      context.fill()
    }
    const observer = new ResizeObserver(paint)
    observer.observe(element)
    paint()
    return () => observer.disconnect()
  }, [])
  return <div className="hero-plot" aria-hidden="true">
    <canvas ref={canvas} />
    <span className="plot-equation">y″ + ay′ + by = 0</span>
  </div>
}
