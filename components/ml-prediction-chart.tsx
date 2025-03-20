"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/use-toast"
import { BrainCircuit, LineChart, Zap, RefreshCcw, TrendingUp, TrendingDown, ArrowRight } from "lucide-react"
import { ML_MODELS, PREDICTION_HORIZONS } from "@/lib/constants"
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ReferenceArea,
} from "recharts"
import { TradingViewEmbed } from "@/components/trading-view-embed"
import { RealtimeStockPrice } from "@/components/realtime-stock-price"

interface MLPredictionChartProps {
  symbol: string
  currentPrice?: number
}

interface PredictionResult {
  symbol: string
  model: string
  horizon: number
  current_price: number
  predicted_price: number
  predicted_change: number
  predicted_change_percent: number
  confidence: number
  trend_strength: number
  trend_direction: string
  chart_data: {
    dates: string[]
    actual: (number | null)[]
    predicted: number[]
    trendLine: (number | null)[]
  }
}

export function MLPredictionChart({ symbol, currentPrice }: MLPredictionChartProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null)
  const [selectedModel, setSelectedModel] = useState<string>("lstm")
  const [predictionDays, setPredictionDays] = useState<string>("7")
  const [retryCount, setRetryCount] = useState(0)

  // Funkcja do generowania predykcji
  const generatePrediction = async () => {
    if (!symbol) return

    setIsLoading(true)

    try {
      console.log(`Generating prediction for ${symbol} with model ${selectedModel} and horizon ${predictionDays}`)

      const response = await fetch("/api/ml-prediction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          symbol,
          model: selectedModel,
          horizon: Number.parseInt(predictionDays),
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error(`HTTP error! status: ${response.status}, message: ${errorText}`)
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log(`Prediction data received:`, data)
      setPredictionResult(data)

      toast({
        title: "Predykcja wygenerowana",
        description: `Predykcja dla ${symbol} została wygenerowana pomyślnie.`,
      })
    } catch (error) {
      console.error("Error generating prediction:", error)
      toast({
        title: "Błąd",
        description: "Nie udało się wygenerować predykcji. Spróbuj ponownie.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Generuj predykcję przy pierwszym renderowaniu lub zmianie symbolu
  useEffect(() => {
    if (symbol) {
      generatePrediction()
    }
  }, [symbol, retryCount])

  // Przygotowanie danych do wykresu
  const prepareChartData = () => {
    if (!predictionResult?.chart_data) return []

    const { dates, actual, predicted, trendLine } = predictionResult.chart_data

    return dates.map((date, index) => ({
      date,
      actual: actual[index],
      predicted: predicted[index],
      trendLine: trendLine[index],
    }))
  }

  // Formatowanie ceny
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  // Find the point where prediction starts
  const findPredictionStartIndex = () => {
    if (!predictionResult?.chart_data) return -1

    const { actual } = predictionResult.chart_data
    for (let i = 0; i < actual.length; i++) {
      if (actual[i] === null) return i - 1
    }
    return actual.length - 1
  }

  // Get trend icon and color
  const getTrendInfo = () => {
    if (!predictionResult) return { icon: <ArrowRight />, color: "text-gray-500" }

    const direction = predictionResult.trend_direction

    if (direction === "strong_upward") {
      return { icon: <TrendingUp className="h-4 w-4" />, color: "text-green-600" }
    } else if (direction === "upward") {
      return { icon: <TrendingUp className="h-4 w-4" />, color: "text-green-500" }
    } else if (direction === "strong_downward") {
      return { icon: <TrendingDown className="h-4 w-4" />, color: "text-red-600" }
    } else if (direction === "downward") {
      return { icon: <TrendingDown className="h-4 w-4" />, color: "text-red-500" }
    } else {
      return { icon: <ArrowRight className="h-4 w-4" />, color: "text-gray-500" }
    }
  }

  // Format trend direction
  const formatTrendDirection = (direction: string) => {
    switch (direction) {
      case "strong_upward":
        return "Silny wzrostowy"
      case "upward":
        return "Wzrostowy"
      case "strong_downward":
        return "Silny spadkowy"
      case "downward":
        return "Spadkowy"
      default:
        return "Boczny"
    }
  }

  const trendInfo = getTrendInfo()

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <BrainCircuit className="mr-2 h-5 w-5 text-primary" />
            Predykcja ML dla {symbol}
          </div>
          {predictionResult && (
            <div className="text-sm font-normal">
              Model: <span className="font-medium">{ML_MODELS.find((m) => m.value === selectedModel)?.label}</span>
            </div>
          )}
        </CardTitle>
        <CardDescription>Analiza predykcyjna cen akcji z wykorzystaniem algorytmów uczenia maszynowego</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-1 space-y-4">
            <div>
              <h4 className="text-sm font-medium mb-2">Wybierz model</h4>
              <div className="space-y-2">
                {ML_MODELS.map((model) => (
                  <div key={model.value} className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id={`model-${model.value}`}
                      name="model"
                      checked={selectedModel === model.value}
                      onChange={() => setSelectedModel(model.value)}
                    />
                    <label htmlFor={`model-${model.value}`}>{model.label}</label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium mb-2">Horyzont predykcji</h4>
              <Tabs value={predictionDays} onValueChange={setPredictionDays}>
                <TabsList className="w-full">
                  {PREDICTION_HORIZONS.map((horizon) => (
                    <TabsTrigger key={horizon.value} value={horizon.value} className="flex-1">
                      {horizon.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
            </div>

            {predictionResult && (
              <div className="bg-muted/30 p-3 rounded-md">
                <h4 className="text-sm font-medium mb-2">Analiza trendu</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Kierunek:</span>
                    <span className={`flex items-center ${trendInfo.color}`}>
                      {formatTrendDirection(predictionResult.trend_direction)}
                      {trendInfo.icon}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Siła trendu:</span>
                    <span>{(predictionResult.trend_strength * 100).toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pewność:</span>
                    <span>{predictionResult.confidence.toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            )}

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

          <div className="md:col-span-3">
            <div className="mb-4">
              <h4 className="text-sm font-medium mb-2">Aktualny wykres TradingView</h4>
              <TradingViewEmbed symbol={symbol} height={300} />
            </div>
            <div className="mb-4 grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="py-2">
                  <CardTitle className="text-sm">Aktualna cena</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <RealtimeStockPrice symbol={symbol} showDetails={false} />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-2">
                  <CardTitle className="text-sm">Predykcja ({predictionDays} dni)</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <Skeleton className="h-8 w-24" />
                  ) : (
                    <p
                      className={`text-2xl font-bold ${predictionResult && predictionResult.predicted_change_percent > 0 ? "text-green-500" : "text-red-500"}`}
                    >
                      {predictionResult ? formatPrice(predictionResult.predicted_price) : "N/A"}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="h-[300px] w-full">
              {isLoading ? (
                <div className="h-full w-full flex items-center justify-center bg-muted/30 rounded-md">
                  <div className="text-center">
                    <RefreshCcw className="h-10 w-10 animate-spin text-primary mx-auto mb-2" />
                    <p className="text-muted-foreground">Generowanie predykcji...</p>
                  </div>
                </div>
              ) : predictionResult ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsLineChart data={prepareChartData()} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      tickFormatter={(value) => {
                        const date = new Date(value)
                        return `${date.getDate()}.${date.getMonth() + 1}`
                      }}
                    />
                    <YAxis domain={["auto", "auto"]} />
                    <Tooltip
                      formatter={(value) => [`${value} zł`, undefined]}
                      labelFormatter={(label) => {
                        const date = new Date(label)
                        return date.toLocaleDateString("pl-PL")
                      }}
                    />
                    <Legend />

                    {/* Reference line for today */}
                    <ReferenceLine
                      x={predictionResult.chart_data.dates[findPredictionStartIndex()]}
                      stroke="#666"
                      strokeDasharray="3 3"
                      label={{ value: "Dziś", position: "insideTopRight" }}
                    />

                    {/* Highlight prediction area */}
                    <ReferenceArea
                      x1={predictionResult.chart_data.dates[findPredictionStartIndex()]}
                      x2={predictionResult.chart_data.dates[predictionResult.chart_data.dates.length - 1]}
                      strokeOpacity={0.3}
                      fill={
                        predictionResult.predicted_change_percent > 0 ? "rgba(0, 255, 0, 0.1)" : "rgba(255, 0, 0, 0.1)"
                      }
                    />

                    {/* Trend line */}
                    <Line
                      type="monotone"
                      dataKey="trendLine"
                      stroke="#ff7300"
                      name="Linia trendu"
                      strokeWidth={1.5}
                      dot={false}
                      activeDot={false}
                      strokeDasharray="5 5"
                    />

                    {/* Historical data */}
                    <Line
                      type="monotone"
                      dataKey="actual"
                      stroke="#8884d8"
                      name="Historyczna"
                      strokeWidth={2}
                      dot={{ r: 1 }}
                      activeDot={{ r: 5 }}
                    />

                    {/* Prediction */}
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      stroke="#82ca9d"
                      name="Predykcja"
                      strokeWidth={2}
                      dot={{ r: 1 }}
                      activeDot={{ r: 5 }}
                    />
                  </RechartsLineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-muted/30 rounded-md">
                  <div className="text-center">
                    <LineChart className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                    <p className="text-muted-foreground">Brak danych predykcyjnych</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between text-xs text-muted-foreground">
        {predictionResult ? (
          <>
            <div>
              <p className="flex items-center">
                Trend:{" "}
                <span className={`ml-1 ${trendInfo.color} flex items-center`}>
                  {formatTrendDirection(predictionResult.trend_direction)}
                  {trendInfo.icon}
                </span>
              </p>
              <p>
                Zmiana:{" "}
                <span className={predictionResult.predicted_change_percent > 0 ? "text-green-500" : "text-red-500"}>
                  {predictionResult.predicted_change_percent > 0 ? "+" : ""}
                  {predictionResult.predicted_change_percent.toFixed(2)}%
                </span>
              </p>
            </div>
            <div className="text-right">
              <p>Dane historyczne: 90 dni</p>
              <p>Ostatnia aktualizacja: {new Date().toLocaleDateString()}</p>
            </div>
          </>
        ) : (
          <p>Wygeneruj predykcję, aby zobaczyć szczegóły</p>
        )}
      </CardFooter>
    </Card>
  )
}

