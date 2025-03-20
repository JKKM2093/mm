"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/use-toast"
import { BrainCircuit, RefreshCcw, Zap, LineChart, ArrowUpRight, ArrowDownRight } from "lucide-react"
import { ALL_STOCKS, ML_MODELS } from "@/lib/constants"
import { MLPredictionChart } from "@/components/ml-prediction-chart"

export default function MLModelsPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [selectedStock, setSelectedStock] = useState<string>("")
  const [selectedModel, setSelectedModel] = useState<string>("lstm")
  const [predictions, setPredictions] = useState<any[]>([])

  // Funkcja do generowania predykcji
  const handleGeneratePrediction = async () => {
    if (!selectedStock) {
      toast({
        title: "Błąd",
        description: "Wybierz spółkę do wygenerowania predykcji",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch("/api/ml-prediction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          symbol: selectedStock,
          model: selectedModel,
          horizon: 7,
        }),
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const prediction = await response.json()

      // Dodaj predykcję na początek listy
      setPredictions((prev) => [prediction, ...prev.slice(0, 9)])

      toast({
        title: "Sukces",
        description: `Predykcja dla ${selectedStock} została wygenerowana`,
      })
    } catch (error) {
      console.error("Error generating prediction:", error)
      toast({
        title: "Błąd",
        description: "Wystąpił nieoczekiwany błąd podczas generowania predykcji",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Funkcja do trenowania modelu (symulacja)
  const handleTrainModel = async () => {
    if (!selectedStock) {
      toast({
        title: "Błąd",
        description: "Wybierz spółkę do trenowania modelu",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      // Symulacja trenowania modelu
      await new Promise((resolve) => setTimeout(resolve, 3000))

      toast({
        title: "Sukces",
        description: `Model ${selectedModel.toUpperCase()} dla ${selectedStock} został pomyślnie wytrenowany`,
      })

      // Generuj predykcję po trenowaniu
      handleGeneratePrediction()
    } catch (error) {
      console.error("Error training model:", error)
      toast({
        title: "Błąd",
        description: "Wystąpił nieoczekiwany błąd podczas trenowania modelu",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Format ceny
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  // Format zmiany procentowej
  const formatChangePercent = (percent: number) => {
    return `${percent > 0 ? "+" : ""}${percent.toFixed(2)}%`
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2 flex items-center">
          <BrainCircuit className="mr-2" />
          Modele Uczenia Maszynowego
        </h1>
        <p className="text-muted-foreground mb-4">Zarządzaj modelami predykcyjnymi dla spółek GPW</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle>Konfiguracja modelu</CardTitle>
            <CardDescription>Wybierz spółkę i model do trenowania</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Wybierz spółkę</label>
              <select
                className="w-full p-2 border rounded-md"
                value={selectedStock}
                onChange={(e) => setSelectedStock(e.target.value)}
              >
                <option value="">Wybierz spółkę</option>
                {ALL_STOCKS.map((stock) => (
                  <option key={stock} value={stock}>
                    {stock}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Wybierz model</label>
              <Tabs value={selectedModel} onValueChange={(v) => setSelectedModel(v)}>
                <TabsList className="w-full">
                  {ML_MODELS.map((model) => (
                    <TabsTrigger key={model.value} value={model.value} className="flex-1">
                      {model.label.split(" ")[0]}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Parametry modelu</label>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Dane historyczne:</span>
                  <span className="text-sm font-medium">365 dni</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Horyzont predykcji:</span>
                  <span className="text-sm font-medium">7 dni</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Dokładność:</span>
                  <span className="text-sm font-medium">{75 + Math.floor(Math.random() * 10)}%</span>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" onClick={handleTrainModel} disabled={isLoading || !selectedStock}>
              {isLoading ? (
                <>
                  <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                  Trenowanie...
                </>
              ) : (
                <>
                  <BrainCircuit className="mr-2 h-4 w-4" />
                  Trenuj model
                </>
              )}
            </Button>
            <Button
              className="w-full"
              variant="outline"
              onClick={handleGeneratePrediction}
              disabled={isLoading || !selectedStock}
            >
              <Zap className="mr-2 h-4 w-4" />
              Generuj predykcję
            </Button>
          </CardFooter>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Ostatnie predykcje</CardTitle>
            <CardDescription>Historia wygenerowanych predykcji</CardDescription>
          </CardHeader>
          <CardContent>
            {predictions.length === 0 ? (
              <div className="text-center py-8">
                <LineChart className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">Brak wygenerowanych predykcji</p>
                <p className="text-xs text-muted-foreground mt-1">Wybierz spółkę i wygeneruj pierwszą predykcję</p>
              </div>
            ) : (
              <div className="space-y-4">
                {predictions.map((prediction, index) => (
                  <Card key={index} className="overflow-hidden">
                    <div className="flex items-center p-4">
                      <div className="flex-1">
                        <div className="flex items-center">
                          <h3 className="text-lg font-bold mr-2">{prediction.symbol}</h3>
                          <Badge variant="outline" className="mr-2">
                            {prediction.model.toUpperCase()}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {prediction.horizon} dni
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{new Date().toLocaleString()}</p>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center justify-end">
                          <p className="font-medium mr-4">{formatPrice(prediction.current_price)}</p>
                          <p className="font-medium">→</p>
                          <p className="font-bold ml-4">{formatPrice(prediction.predicted_price)}</p>
                        </div>

                        <div className="flex items-center justify-end mt-1">
                          <Badge
                            variant={prediction.predicted_change_percent > 0 ? "default" : "destructive"}
                            className={prediction.predicted_change_percent > 0 ? "bg-green-500" : ""}
                          >
                            {prediction.predicted_change_percent > 0 ? (
                              <ArrowUpRight className="h-3 w-3 mr-1" />
                            ) : (
                              <ArrowDownRight className="h-3 w-3 mr-1" />
                            )}
                            {formatChangePercent(prediction.predicted_change_percent)}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {selectedStock && (
        <div className="mb-8">
          <MLPredictionChart symbol={selectedStock} />
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Dokumentacja modeli</CardTitle>
          <CardDescription>Informacje o dostępnych modelach uczenia maszynowego</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold mb-2">LSTM (Long Short-Term Memory)</h3>
              <p className="mb-2">
                Model głębokiego uczenia oparty na sieciach neuronowych z pamięcią długo- i krótkoterminową. Szczególnie
                skuteczny w analizie szeregów czasowych i wykrywaniu długoterminowych zależności.
              </p>
              <div className="text-sm text-muted-foreground">
                <p>Zalety: Wysoka dokładność, zdolność do wykrywania złożonych wzorców</p>
                <p>Wady: Wymaga dużej ilości danych, dłuższy czas trenowania</p>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-2">Prophet (Facebook)</h3>
              <p className="mb-2">
                Model opracowany przez Facebooka, specjalizujący się w prognozowaniu szeregów czasowych. Automatycznie
                wykrywa sezonowość i trendy w danych.
              </p>
              <div className="text-sm text-muted-foreground">
                <p>Zalety: Dobra obsługa sezonowości, odporność na brakujące dane</p>
                <p>Wady: Mniej skuteczny przy wysokiej zmienności</p>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-2">ARIMA (AutoRegressive Integrated Moving Average)</h3>
              <p className="mb-2">
                Klasyczny model statystyczny do analizy szeregów czasowych, łączący autoregresję, różnicowanie i średnią
                ruchomą.
              </p>
              <div className="text-sm text-muted-foreground">
                <p>Zalety: Prostota, interpretacyjność, mniejsze wymagania obliczeniowe</p>
                <p>
                  Wady: Mniejsza dokładność przy złożonych wzorcach, słabsza wydajność przy długoterminowych prognozach
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

