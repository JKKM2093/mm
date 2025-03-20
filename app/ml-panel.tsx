"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BrainCircuit } from "lucide-react"
import { MLPredictionChart } from "@/components/ml-prediction-chart"

interface MLPanelProps {
  selectedStock: string | null
  stockData: Record<string, any>
}

export function MLPanel({ selectedStock, stockData }: MLPanelProps) {
  const [predictionLoading, setPredictionLoading] = useState(false)
  const [currentPrice, setCurrentPrice] = useState<number | null>(null)

  // Update current price when selectedStock or stockData changes
  useEffect(() => {
    if (selectedStock && stockData && stockData[selectedStock]) {
      setCurrentPrice(stockData[selectedStock].price)
      console.log(`Current price for ${selectedStock}: ${stockData[selectedStock].price}`)
    } else {
      setCurrentPrice(null)
    }
  }, [selectedStock, stockData])

  // Format ceny z PLN
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  if (!selectedStock) {
    return (
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center">
            <BrainCircuit className="mr-2 h-5 w-5 text-primary" />
            Panel Uczenia Maszynowego
          </CardTitle>
          <CardDescription>Wybierz spółkę, aby zobaczyć predykcje</CardDescription>
        </CardHeader>
        <CardContent className="h-[200px] flex items-center justify-center">
          <p className="text-muted-foreground">Wybierz spółkę z listy, aby zobaczyć predykcję</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <MLPredictionChart symbol={selectedStock} currentPrice={currentPrice} />
    </>
  )
}

