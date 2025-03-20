"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowUpRight, ArrowDownRight, RefreshCcw, Star, AlertCircle } from "lucide-react"
import type { StockPrice } from "@/lib/stock-service"
import { toast } from "@/components/ui/use-toast"

interface RealtimeStockTableProps {
  symbols: string[]
  onSelectStock?: (symbol: string) => void
  favorites?: string[]
  onToggleFavorite?: (symbol: string) => void
}

export function RealtimeStockTable({
  symbols,
  onSelectStock,
  favorites = [],
  onToggleFavorite,
}: RealtimeStockTableProps) {
  const [stockData, setStockData] = useState<Record<string, StockPrice>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [sortColumn, setSortColumn] = useState<"symbol" | "price" | "change">("symbol")
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc")
  const [error, setError] = useState<Error | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const MAX_RETRIES = 3

  // Function to fetch data
  const fetchData = async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Use the API endpoint instead of direct scraping
      const symbolsParam = symbols.join(",")
      const response = await fetch(`/api/tradingview-data?symbols=${symbolsParam}`)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (Object.keys(data).length > 0) {
        setStockData(data)
        setLastUpdated(new Date())
        // Reset retry count on success
        setRetryCount(0)
      } else {
        throw new Error("No data returned")
      }
    } catch (error) {
      console.error("Error fetching stock data:", error)
      setError(error instanceof Error ? error : new Error(String(error)))

      // Implement retry logic
      if (retryCount < MAX_RETRIES) {
        const newRetryCount = retryCount + 1
        setRetryCount(newRetryCount)
        console.log(`Retrying data fetch (${newRetryCount}/${MAX_RETRIES})...`)

        // Wait before retrying
        setTimeout(() => {
          fetchData()
        }, 2000)
      } else {
        toast({
          title: "Błąd pobierania danych",
          description: "Nie udało się pobrać danych po kilku próbach. Spróbuj odświeżyć stronę.",
          variant: "destructive",
        })
      }
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch data on first render
  useEffect(() => {
    fetchData()

    // Set interval for regular refresh (every 10 seconds)
    const intervalId = setInterval(fetchData, 10000)

    return () => clearInterval(intervalId)
  }, [symbols])

  // Function to sort data
  const sortedSymbols = [...symbols].sort((a, b) => {
    const dataA = stockData[a]
    const dataB = stockData[b]

    if (!dataA && !dataB) return 0
    if (!dataA) return 1
    if (!dataB) return -1

    if (sortColumn === "symbol") {
      return sortDirection === "asc" ? a.localeCompare(b) : b.localeCompare(a)
    } else if (sortColumn === "price") {
      return sortDirection === "asc" ? dataA.price - dataB.price : dataB.price - dataA.price
    } else {
      // sortColumn === "change"
      return sortDirection === "asc"
        ? dataA.changePercent - dataB.changePercent
        : dataB.changePercent - dataA.changePercent
    }
  })

  // Function to change sorting
  const handleSort = (column: "symbol" | "price" | "change") => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortColumn(column)
      setSortDirection("asc")
    }
  }

  // Format price with PLN
  const formatPrice = (price: number) => {
    return `${price.toFixed(2)} zł`
  }

  // Format change percent
  const formatChangePercent = (percent: number) => {
    return `${percent > 0 ? "+" : ""}${percent.toFixed(2)}%`
  }

  // Handle manual refresh
  const handleManualRefresh = () => {
    // Reset retry count
    setRetryCount(0)
    fetchData()
    toast({
      title: "Odświeżanie danych",
      description: "Pobieranie aktualnych danych giełdowych...",
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg">Notowania w czasie rzeczywistym</CardTitle>
        <div className="flex items-center text-sm text-muted-foreground">
          {isLoading ? (
            <RefreshCcw className="h-3 w-3 animate-spin mr-1" />
          ) : error ? (
            <AlertCircle className="h-3 w-3 text-red-500 mr-1" />
          ) : (
            <span>Ostatnia aktualizacja: {lastUpdated ? lastUpdated.toLocaleTimeString() : "Nigdy"}</span>
          )}
          <Button variant="ghost" size="sm" className="ml-2" onClick={handleManualRefresh} disabled={isLoading}>
            <RefreshCcw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {error && retryCount >= MAX_RETRIES ? (
          <div className="bg-red-50 text-red-800 p-4 rounded-md mb-4 flex items-center">
            <AlertCircle className="h-5 w-5 mr-2" />
            <div>
              <p className="font-medium">Błąd pobierania danych</p>
              <p className="text-sm">Nie udało się pobrać aktualnych danych. Wyświetlane są ostatnie dostępne dane.</p>
            </div>
            <Button variant="outline" size="sm" className="ml-auto" onClick={handleManualRefresh}>
              Spróbuj ponownie
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="cursor-pointer" onClick={() => handleSort("symbol")}>
                  Symbol {sortColumn === "symbol" && (sortDirection === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="text-right cursor-pointer" onClick={() => handleSort("price")}>
                  Cena {sortColumn === "price" && (sortDirection === "asc" ? "↑" : "↓")}
                </TableHead>
                <TableHead className="text-right cursor-pointer" onClick={() => handleSort("change")}>
                  Zmiana {sortColumn === "change" && (sortDirection === "asc" ? "↑" : "↓")}
                </TableHead>
                {onToggleFavorite && <TableHead className="w-10"></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedSymbols.map((symbol) => {
                const data = stockData[symbol]
                const isFavorite = favorites.includes(symbol)

                return (
                  <TableRow
                    key={symbol}
                    className={onSelectStock ? "cursor-pointer hover:bg-muted/50" : ""}
                    onClick={() => onSelectStock && onSelectStock(symbol)}
                  >
                    <TableCell className="font-medium">{symbol}</TableCell>
                    <TableCell className="text-right">{data ? formatPrice(data.price) : "-"}</TableCell>
                    <TableCell className="text-right">
                      {data ? (
                        <div className="flex items-center justify-end">
                          {data.changePercent > 0 ? (
                            <ArrowUpRight className="h-4 w-4 text-green-500 mr-1" />
                          ) : (
                            <ArrowDownRight className="h-4 w-4 text-red-500 mr-1" />
                          )}
                          <span className={data.changePercent > 0 ? "text-green-500" : "text-red-500"}>
                            {formatChangePercent(data.changePercent)}
                          </span>
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    {onToggleFavorite && (
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation()
                            onToggleFavorite(symbol)
                          }}
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isFavorite ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"
                            }`}
                          />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

