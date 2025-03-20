"use client"

import { useState, useEffect } from "react"
import { useRealtimeStock } from "@/hooks/use-realtime-stock"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowUpRight, ArrowDownRight, RefreshCcw, AlertCircle, Wifi, WifiOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "@/components/ui/use-toast"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

interface RealtimeStockPriceProps {
  symbol: string
  showDetails?: boolean
}

export function RealtimeStockPrice({ symbol, showDetails = false }: RealtimeStockPriceProps) {
  const { data, isLoading, error, refreshData, isPolling } = useRealtimeStock(symbol)
  const [flashState, setFlashState] = useState<"none" | "up" | "down">("none")
  const [prevPrice, setPrevPrice] = useState<number | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Efekt do obsługi animacji zmiany ceny
  useEffect(() => {
    if (data && prevPrice !== null) {
      if (data.price > prevPrice) {
        setFlashState("up")
      } else if (data.price < prevPrice) {
        setFlashState("down")
      }

      // Reset animacji po 1 sekundzie
      const timer = setTimeout(() => {
        setFlashState("none")
      }, 1000)

      return () => clearTimeout(timer)
    }

    if (data) {
      setPrevPrice(data.price)
    }
  }, [data, prevPrice])

  // Funkcja do ręcznego odświeżania
  const handleManualRefresh = async () => {
    setIsRefreshing(true)
    try {
      setPrevPrice(data?.price || null)
      await refreshData()
      toast({
        title: "Dane odświeżone",
        description: `Pobrano aktualne dane dla ${symbol}`,
      })
    } catch (err) {
      console.error("Error manually refreshing data:", err)
      toast({
        title: "Błąd odświeżania",
        description: "Nie udało się pobrać aktualnych danych",
        variant: "destructive",
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Format ceny z PLN
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  // Format zmiany procentowej
  const formatChangePercent = (percent: number) => {
    return `${percent > 0 ? "+" : ""}${percent.toFixed(2)}%`
  }

  // Klasa dla animacji zmiany ceny
  const getPriceClass = () => {
    if (flashState === "up") return "text-green-500 transition-colors duration-500"
    if (flashState === "down") return "text-red-500 transition-colors duration-500"
    return ""
  }

  if (showDetails) {
    return (
      <Card>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            {symbol}
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="ml-2">
                    {isPolling ? (
                      <WifiOff className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Wifi className="h-4 w-4 text-green-500" />
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  {isPolling ? "Tryb polling (odświeżanie okresowe)" : "Tryb real-time (SSE)"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={handleManualRefresh} disabled={isRefreshing}>
            <RefreshCcw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center">
              <RefreshCcw className="h-4 w-4 animate-spin mr-2" />
              <span>Ładowanie...</span>
            </div>
          ) : error ? (
            <div className="text-red-500 flex items-center">
              <AlertCircle className="h-4 w-4 mr-2" />
              <span>Błąd pobierania danych</span>
            </div>
          ) : data ? (
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Cena:</span>
                <span className={`text-xl font-bold ${getPriceClass()}`}>{formatPrice(data.price)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Zmiana:</span>
                <div className="flex items-center">
                  {data.changePercent > 0 ? (
                    <ArrowUpRight className="h-4 w-4 text-green-500 mr-1" />
                  ) : (
                    <ArrowDownRight className="h-4 w-4 text-red-500 mr-1" />
                  )}
                  <span className={data.changePercent > 0 ? "text-green-500" : "text-red-500"}>
                    {formatChangePercent(data.changePercent)}
                  </span>
                </div>
              </div>
              {data.volume > 0 && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Wolumen:</span>
                  <span>{data.volume.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs text-muted-foreground">
                <span>Ostatnia aktualizacja:</span>
                <span>{new Date(data.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
          ) : (
            <div className="text-muted-foreground">Brak danych</div>
          )}
        </CardContent>
      </Card>
    )
  }

  // Wersja kompaktowa (tylko badge)
  return (
    <>
      {isLoading ? (
        <div className="flex items-center">
          <RefreshCcw className="h-3 w-3 animate-spin mr-1" />
          <span className="text-xs">Ładowanie...</span>
        </div>
      ) : error ? (
        <Badge variant="destructive" className="flex items-center">
          <AlertCircle className="h-3 w-3 mr-1" />
          <span>Błąd</span>
        </Badge>
      ) : data ? (
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className={`font-medium ${getPriceClass()}`}>
            {formatPrice(data.price)}
          </Badge>

          <Badge
            variant={data.changePercent > 0 ? "default" : "destructive"}
            className={`font-medium ${data.changePercent > 0 ? "bg-green-500 hover:bg-green-600" : ""}`}
          >
            {data.changePercent > 0 ? (
              <ArrowUpRight className="h-3 w-3 mr-1" />
            ) : (
              <ArrowDownRight className="h-3 w-3 mr-1" />
            )}
            {formatChangePercent(data.changePercent)}
          </Badge>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  {isPolling ? (
                    <WifiOff className="h-3 w-3 text-amber-500" />
                  ) : (
                    <Wifi className="h-3 w-3 text-green-500" />
                  )}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {isPolling ? "Tryb polling (odświeżanie okresowe)" : "Tryb real-time (SSE)"}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleManualRefresh} disabled={isRefreshing}>
            <RefreshCcw className={`h-3 w-3 ${isRefreshing ? "animate-spin" : ""}`} />
          </Button>
        </div>
      ) : (
        <Badge variant="outline">Brak danych</Badge>
      )}
    </>
  )
}

