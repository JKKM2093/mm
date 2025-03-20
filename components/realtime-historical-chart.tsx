"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { RefreshCcw } from "lucide-react"
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts"

interface RealtimeHistoricalChartProps {
  symbol: string
}

export function RealtimeHistoricalChart({ symbol }: RealtimeHistoricalChartProps) {
  const [data, setData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [period, setPeriod] = useState<"7" | "14" | "30">("14")

  // Funkcja do pobierania danych
  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch(`/api/historical-data?symbol=${symbol}&days=${period}`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const result = await response.json()
      setData(result.historical)
    } catch (err) {
      console.error("Error fetching historical data:", err)
      setError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setIsLoading(false)
    }
  }

  // Pobierz dane przy pierwszym renderowaniu i zmianie symbolu lub okresu
  useEffect(() => {
    if (symbol) {
      fetchData()
    }
  }, [symbol, period])

  // Ustaw interwał do regularnego odświeżania (co 30 sekund)
  useEffect(() => {
    if (!symbol) return

    const intervalId = setInterval(fetchData, 30000)

    return () => clearInterval(intervalId)
  }, [symbol, period])

  // Format daty
  const formatDate = (date: string) => {
    const d = new Date(date)
    return `${d.getDate()}.${d.getMonth() + 1}`
  }

  // Format ceny
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Wykres historyczny - {symbol}</CardTitle>
        <div className="flex items-center space-x-2">
          <Tabs value={period} onValueChange={(v) => setPeriod(v as "7" | "14" | "30")}>
            <TabsList>
              <TabsTrigger value="7">7 dni</TabsTrigger>
              <TabsTrigger value="14">14 dni</TabsTrigger>
              <TabsTrigger value="30">30 dni</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="ghost" size="icon" onClick={fetchData} disabled={isLoading}>
            <RefreshCcw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && data.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center">
            <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="h-[300px] flex items-center justify-center text-red-500">Błąd: {error.message}</div>
        ) : data.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center text-muted-foreground">
            Brak danych historycznych
          </div>
        ) : (
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={formatDate} minTickGap={20} />
                <YAxis domain={["auto", "auto"]} tickFormatter={formatPrice} />
                <Tooltip
                  formatter={(value) => [formatPrice(value as number), "Cena"]}
                  labelFormatter={(label) => new Date(label).toLocaleDateString()}
                />
                <Legend />
                <ReferenceLine
                  y={data[data.length - 1]?.price}
                  stroke="#666"
                  strokeDasharray="3 3"
                  label={{ value: "Aktualna cena", position: "right" }}
                />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#8884d8"
                  name="Cena"
                  dot={{ r: 1 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

