"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LineChart, BrainCircuit, Zap, RefreshCcw } from "lucide-react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface MLPredictionProps {
  symbol: string
  currentPrice: number
  onClose: () => void
}

export function MLPrediction({ symbol, currentPrice, onClose }: MLPredictionProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [predictionDays, setPredictionDays] = useState<"7" | "14" | "30">("7")
  const [selectedModel, setSelectedModel] = useState<"lstm" | "prophet" | "arima">("lstm")

  // Funkcja do generowania predykcji (symulacja)
  const generatePrediction = () => {
    setIsLoading(true)
    setTimeout(() => {
      setIsLoading(false)
    }, 2000)
  }

  // Symulacja predykcji ceny
  const getPredictedPrice = () => {
    const randomFactor = Math.random() * 0.2 - 0.1 // -10% do +10%
    return currentPrice * (1 + randomFactor)
  }

  // Formatowanie ceny
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg flex items-center">
            <BrainCircuit className="mr-2 h-5 w-5 text-primary" />
            Predykcja ML dla {symbol}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            ✕
          </Button>
        </div>
        <CardDescription>Analiza predykcyjna cen akcji z wykorzystaniem algorytmów uczenia maszynowego</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Wybierz model</h4>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="model-lstm"
                    name="model"
                    checked={selectedModel === "lstm"}
                    onChange={() => setSelectedModel("lstm")}
                  />
                  <label htmlFor="model-lstm">LSTM (Deep Learning)</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="model-prophet"
                    name="model"
                    checked={selectedModel === "prophet"}
                    onChange={() => setSelectedModel("prophet")}
                  />
                  <label htmlFor="model-prophet">Prophet (Facebook)</label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="model-arima"
                    name="model"
                    checked={selectedModel === "arima"}
                    onChange={() => setSelectedModel("arima")}
                  />
                  <label htmlFor="model-arima">ARIMA (Statystyczny)</label>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium mb-2">Horyzont predykcji</h4>
              <Tabs value={predictionDays} onValueChange={(v) => setPredictionDays(v as "7" | "14" | "30")}>
                <TabsList className="w-full">
                  <TabsTrigger value="7" className="flex-1">
                    7 dni
                  </TabsTrigger>
                  <TabsTrigger value="14" className="flex-1">
                    14 dni
                  </TabsTrigger>
                  <TabsTrigger value="30" className="flex-1">
                    30 dni
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="pt-4">
              <Button className="w-full" onClick={generatePrediction} disabled={isLoading}>
                {isLoading ? (
                  <>
                    <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                    Generowanie...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Generuj predykcję
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="col-span-2">
            <div className="mb-4 grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="py-2">
                  <CardTitle className="text-sm">Aktualna cena</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatPrice(currentPrice)}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-2">
                  <CardTitle className="text-sm">Predykcja ({predictionDays} dni)</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-primary">{formatPrice(getPredictedPrice())}</p>
                </CardContent>
              </Card>
            </div>

            <div className="bg-muted/30 rounded-md h-[200px] flex items-center justify-center">
              <div className="text-center">
                <LineChart className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">Wykres predykcji (w przygotowaniu)</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between text-xs text-muted-foreground">
        <div>
          <p>Model: {selectedModel.toUpperCase()}</p>
          <p>Dokładność: {Math.floor(70 + Math.random() * 20)}%</p>
        </div>
        <div className="text-right">
          <p>Dane historyczne: 365 dni</p>
          <p>Ostatnia aktualizacja: {new Date().toLocaleDateString()}</p>
        </div>
      </CardFooter>
    </Card>
  )
}

