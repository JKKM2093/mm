"use client"

import { useEffect, useRef } from "react"

interface SimpleChartProps {
  symbol: string
  data: {
    price: number
    change: number
    changePercent: number
  }
}

export function SimpleChart({ symbol, data }: SimpleChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Ustawienia wykresu
    const width = canvas.width
    const height = canvas.height
    const padding = 40
    const chartWidth = width - 2 * padding
    const chartHeight = height - 2 * padding

    // Wygeneruj losowe dane dla wykresu (30 dni)
    const days = 30
    const prices = []
    let price = data.price * 0.9 // Zaczynamy od 90% aktualnej ceny

    for (let i = 0; i < days; i++) {
      // Losowa zmiana ceny (-2% do +2%)
      const change = price * (Math.random() * 0.04 - 0.02)
      price += change
      prices.push(price)
    }

    // Znajdź min i max cenę
    const minPrice = Math.min(...prices) * 0.95
    const maxPrice = Math.max(...prices) * 1.05

    // Wyczyść canvas
    ctx.clearRect(0, 0, width, height)

    // Narysuj tło
    ctx.fillStyle = "#f8f9fa"
    ctx.fillRect(0, 0, width, height)

    // Narysuj siatkę
    ctx.strokeStyle = "#e9ecef"
    ctx.lineWidth = 1

    // Poziome linie siatki
    const gridLines = 5
    for (let i = 0; i <= gridLines; i++) {
      const y = padding + (chartHeight / gridLines) * i
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(width - padding, y)
      ctx.stroke()

      // Etykiety cen
      const price = maxPrice - ((maxPrice - minPrice) / gridLines) * i
      ctx.fillStyle = "#6c757d"
      ctx.font = "10px Arial"
      ctx.textAlign = "right"
      ctx.fillText(price.toFixed(2), padding - 5, y + 3)
    }

    // Pionowe linie siatki
    for (let i = 0; i <= days; i += 5) {
      const x = padding + (chartWidth / days) * i
      ctx.beginPath()
      ctx.moveTo(x, padding)
      ctx.lineTo(x, height - padding)
      ctx.stroke()

      // Etykiety dat
      const date = new Date()
      date.setDate(date.getDate() - (days - i))
      const dateStr = `${date.getDate()}/${date.getMonth() + 1}`
      ctx.fillStyle = "#6c757d"
      ctx.font = "10px Arial"
      ctx.textAlign = "center"
      ctx.fillText(dateStr, x, height - padding + 15)
    }

    // Narysuj wykres
    ctx.strokeStyle = data.changePercent >= 0 ? "#28a745" : "#dc3545"
    ctx.lineWidth = 2
    ctx.beginPath()

    for (let i = 0; i < days; i++) {
      const x = padding + (chartWidth / days) * i
      const y = padding + chartHeight - ((prices[i] - minPrice) / (maxPrice - minPrice)) * chartHeight

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }

    ctx.stroke()

    // Dodaj tytuł
    ctx.fillStyle = "#212529"
    ctx.font = "bold 14px Arial"
    ctx.textAlign = "center"
    ctx.fillText(`${symbol} - Wykres cen`, width / 2, 20)

    // Dodaj informacje o cenie
    ctx.fillStyle = "#212529"
    ctx.font = "12px Arial"
    ctx.textAlign = "left"
    ctx.fillText(`Cena: ${data.price.toFixed(2)} zł`, padding, height - 10)

    // Dodaj informacje o zmianie
    ctx.fillStyle = data.changePercent >= 0 ? "#28a745" : "#dc3545"
    ctx.font = "12px Arial"
    ctx.textAlign = "right"
    ctx.fillText(
      `Zmiana: ${data.changePercent >= 0 ? "+" : ""}${data.changePercent.toFixed(2)}%`,
      width - padding,
      height - 10,
    )
  }, [symbol, data])

  return (
    <div className="w-full h-[400px] flex items-center justify-center bg-white">
      <canvas ref={canvasRef} width={800} height={400} className="w-full h-full" />
    </div>
  )
}

