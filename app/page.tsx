"use client"

import { useState, useEffect, useMemo } from "react"
import {
  ChevronDown,
  ChevronUp,
  BarChart2,
  Search,
  X,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCcw,
  Star,
  BrainCircuit,
  Database,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "@/components/ui/use-toast"
// Dodaj import dla updateStockPrice z actions.ts
import { seedStockData, initializeDatabaseSchema } from "./actions"
import { getLatestStockPrices } from "@/lib/stock-service"
import { supabase } from "@/lib/supabase"
// Dodaj import dla MLPanel
import { MLPanel } from "./ml-panel"
// W sekcji importów dodaj:
import { DatabaseStatus } from "@/components/database-status"
// Import updateStockPrice action
import { updateStockPrice } from "./actions"
import { TradingViewEmbed } from "@/components/tradingview-embed"
// Dodaj import dla nowego serwisu TradingView
import { getMultipleTradingViewData, getTradingViewData } from "@/lib/tradingview-service"
import { RealtimeStockPrice } from "@/components/realtime-stock-price"

// Dodajemy deklarację dla TradingView
declare global {
  interface Window {
    TradingView: any
  }
}

// Definiujemy interfejs dla danych akcji
interface StockPrice {
  symbol: string
  price: number
  changePercent: number
}

// All GPW stock symbols without the .WA suffix
const ALL_STOCKS = [
  "PKO",
  "PZU",
  "CDR",
  "KGH",
  "LPP",
  "PEO",
  "PKN",
  "DNP",
  "CPS",
  "ALR",
  "JSW",
  "PGE",
  "OPL",
  "MBK",
  "SPL",
  "CCC",
  "PLW",
  "TPE",
  "ENG",
  "MIL",
  "WPL",
  "ALE",
  "ING",
  "MOL",
  "GPW",
  "BDZ",
  "KTY",
  "XTB",
  "TEN",
  "PCR",
]

export default function InvestmentSignalsSystem() {
  const [visibleCharts, setVisibleCharts] = useState({})
  const [searchTerm, setSearchTerm] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [stockData, setStockData] = useState({})
  const [activeTab, setActiveTab] = useState("all")
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [favorites, setFavorites] = useState([])
  const [user, setUser] = useState(null)
  // W komponencie InvestmentSignalsSystem, dodaj stan dla panelu ML
  const [showMLPanel, setShowMLPanel] = useState(false)
  const [selectedStock, setSelectedStock] = useState(null)
  const [predictionLoading, setPredictionLoading] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  // W komponencie InvestmentSignalsSystem, dodaj stan dla automatycznego odświeżania
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [refreshInterval, setRefreshInterval] = useState<NodeJS.Timeout | null>(null)
  const itemsPerPage = 10

  // Check for authenticated user
  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session?.user) {
        setUser(data.session.user)
      }

      // Subscribe to auth changes
      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        setUser(session?.user || null)
      })

      return () => {
        authListener.subscription.unsubscribe()
      }
    }

    checkUser()
  }, [])

  // Fetch user's favorites if logged in
  useEffect(() => {
    const fetchFavorites = async () => {
      if (!user) {
        setFavorites([])
        return
      }

      const { data, error } = await supabase.from("favorites").select("symbol").eq("user_id", user.id)

      if (error) {
        console.error("Error fetching favorites:", error)
        return
      }

      setFavorites(data.map((item) => item.symbol))
    }

    fetchFavorites()
  }, [user])

  // Inicjalizacja schematu bazy danych
  const initializeDatabase = async () => {
    setIsInitializing(true)
    try {
      const result = await initializeDatabaseSchema()
      if (!result.success) {
        throw new Error(result.message)
      }
      toast({
        title: "Schemat bazy danych zainicjalizowany",
        description: "Tabele zostały utworzone pomyślnie.",
      })
      return true
    } catch (error) {
      console.error("Błąd podczas inicjalizacji schematu bazy danych:", error)
      toast({
        title: "Błąd inicjalizacji",
        description: `Nie udało się zainicjalizować schematu bazy danych: ${error.message}`,
        variant: "destructive",
      })
      return false
    } finally {
      setIsInitializing(false)
    }
  }

  // Seed database if needed and fetch initial stock data
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true)
      try {
        // Najpierw inicjalizuj schemat bazy danych
        await initializeDatabase()

        // Check if we have any stock data
        const latestPrices = await getLatestStockPrices()

        if (Object.keys(latestPrices).length === 0) {
          const seedResult = await seedStockData()
          if (!seedResult.success) {
            throw new Error(seedResult.message)
          }
          toast({
            title: "Database Initialized",
            description: "Initial stock data has been loaded.",
          })
          // Fetch the data again after seeding
          const latestPrices = await getLatestStockPrices()
        }

        setStockData(latestPrices)
      } catch (error) {
        console.error("Error initializing data:", error)
        toast({
          title: "Error",
          description: `Failed to load stock data: ${error.message}`,
          variant: "destructive",
        })
      } finally {
        setIsLoading(false)
      }
    }

    initializeData()
  }, [])

  // Refresh stock data periodically
  useEffect(() => {
    const refreshInterval = setInterval(async () => {
      try {
        // Update prices in the database
        // await updateStockPrices() - removed from actions

        // Fetch the updated prices
        const latestPrices = await getLatestStockPrices()
        setStockData(latestPrices)
      } catch (error) {
        console.error("Error refreshing stock data:", error)
      }
    }, 60000) // Refresh every minute

    return () => clearInterval(refreshInterval)
  }, [])

  // Manual refresh function
  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      // Update prices in the database
      // const result = await updateStockPrices() - removed from actions

      // if (result.success) {
      // Fetch the updated prices
      const latestPrices = await getLatestStockPrices()
      setStockData(latestPrices)
      toast({
        title: "Data Refreshed",
        description: "Stock prices have been updated.",
      })
      // } else {
      //   throw new Error(result.message)
      // }
    } catch (error) {
      console.error("Error refreshing data:", error)
      toast({
        title: "Refresh Failed",
        description: `Could not update stock prices: ${error.message}`,
        variant: "destructive",
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Funkcja do ręcznej inicjalizacji bazy danych
  const handleInitializeDatabase = async () => {
    const success = await initializeDatabase()
    if (success) {
      // Po inicjalizacji spróbuj załadować dane
      handleRefresh()
    }
  }

  // Toggle favorite status
  const toggleFavorite = async (symbol) => {
    if (!user) {
      toast({
        title: "Authentication Required",
        description: "Please log in to save favorites.",
        variant: "destructive",
      })
      return
    }

    try {
      if (favorites.includes(symbol)) {
        // Remove from favorites
        const { error } = await supabase.from("favorites").delete().eq("user_id", user.id).eq("symbol", symbol)

        if (error) throw error

        setFavorites(favorites.filter((s) => s !== symbol))
        toast({
          title: "Removed from Favorites",
          description: `${symbol} has been removed from your favorites.`,
        })
      } else {
        // Add to favorites
        const { error } = await supabase.from("favorites").insert([{ user_id: user.id, symbol }])

        if (error) throw error

        setFavorites([...favorites, symbol])
        toast({
          title: "Added to Favorites",
          description: `${symbol} has been added to your favorites.`,
        })
      }
    } catch (error) {
      console.error("Error toggling favorite:", error)
      toast({
        title: "Error",
        description: "Failed to update favorites. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Initialize visible charts state
  useEffect(() => {
    const initialVisibleCharts = {}
    ALL_STOCKS.forEach((stock, index) => {
      // Only make the first few charts visible by default to improve initial load time
      initialVisibleCharts[`chart-${stock}`] = index < 3
    })
    setVisibleCharts(initialVisibleCharts)
  }, [])

  // Sortuj spółki według zmiany procentowej
  const sortedStocks = useMemo(() => {
    if (Object.keys(stockData).length === 0) return { gainers: [], losers: [] }

    const stocks = Object.values(stockData)
    const sortedByChange = [...stocks].sort((a, b) => b.changePercent - a.changePercent)

    return {
      gainers: sortedByChange.filter((stock) => stock.changePercent > 0).slice(0, 5),
      losers: sortedByChange
        .filter((stock) => stock.changePercent < 0)
        .slice(-5)
        .reverse(),
    }
  }, [stockData])

  // Filter stocks based on search term and active tab
  const filteredStocks = useMemo(() => {
    let filtered = ALL_STOCKS.filter((stock) => stock.toLowerCase().includes(searchTerm.toLowerCase()))

    // Filter by active tab
    if (activeTab === "gainers" && Object.keys(stockData).length > 0) {
      filtered = filtered
        .filter((stock) => stockData[stock] && stockData[stock].changePercent > 0)
        .sort((a, b) => (stockData[b]?.changePercent || 0) - (stockData[a]?.changePercent || 0))
    } else if (activeTab === "losers" && Object.keys(stockData).length > 0) {
      filtered = filtered
        .filter((stock) => stockData[stock] && stockData[stock].changePercent < 0)
        .sort((a, b) => (stockData[a]?.changePercent || 0) - (stockData[b]?.changePercent || 0))
    } else if (activeTab === "favorites") {
      filtered = filtered.filter((stock) => favorites.includes(stock))
    }

    return filtered
  }, [searchTerm, stockData, activeTab, favorites])

  // Calculate pagination
  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage)
  const currentStocks = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    return filteredStocks.slice(startIndex, startIndex + itemsPerPage)
  }, [filteredStocks, currentPage])

  // Toggle chart visibility
  const toggleChart = (stock) => {
    const chartId = `chart-${stock}`

    setVisibleCharts((prev) => {
      const newState = {
        ...prev,
        [chartId]: !prev[chartId],
      }

      return newState
    })
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  // Clear search
  const clearSearch = () => {
    setSearchTerm("")
    setCurrentPage(1)
  }

  // Format price with PLN
  const formatPrice = (price) => {
    return `${price.toFixed(2)} zł`
  }

  // Format change percent
  const formatChangePercent = (percent) => {
    return `${percent > 0 ? "+" : ""}${percent.toFixed(2)}%`
  }

  // Funkcja do generowania predykcji ML
  const generatePrediction = async (symbol) => {
    setPredictionLoading(true)
    setSelectedStock(symbol)
    setShowMLPanel(true)

    // Symulacja ładowania predykcji
    setTimeout(() => {
      setPredictionLoading(false)
    }, 2000)
  }

  // Funkcja do generowania losowych danych giełdowych
  const generateRandomStockData = (symbol: string): StockPrice => {
    const price = Math.random() * 100 + 10 // Cena od 10 do 110
    const changePercent = (Math.random() - 0.5) * 10 // Zmiana procentowa od -5% do +5%
    return {
      symbol,
      price,
      changePercent,
    }
  }

  // Zaktualizuj funkcję fetchYahooData, aby używała TradingView zamiast Yahoo Finance
  const fetchYahooData = async () => {
    setIsRefreshing(true)
    try {
      const symbols = ALL_STOCKS

      // Pobierz dane z TradingView zamiast Yahoo Finance
      const tradingViewData = await getMultipleTradingViewData(symbols)

      if (Object.keys(tradingViewData).length > 0) {
        // Aktualizuj stan lokalny
        setStockData((prevData) => ({
          ...prevData,
          ...tradingViewData,
        }))

        // Zapisz dane do bazy danych
        for (const symbol in tradingViewData) {
          await updateStockPrice(tradingViewData[symbol])
        }

        toast({
          title: "Dane zaktualizowane",
          description: `Pobrano aktualne dane dla ${Object.keys(tradingViewData).length} spółek z TradingView`,
        })
      } else {
        toast({
          title: "Błąd",
          description: "Nie udało się pobrać danych z TradingView. Użyto danych zastępczych.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching TradingView data:", error)

      // Generate random data for all stocks as a fallback
      const randomData: Record<string, StockPrice> = {}

      for (const symbol of ALL_STOCKS) {
        randomData[symbol] = generateRandomStockData(symbol)
      }

      // Update local state
      setStockData((prevData) => ({
        ...prevData,
        ...randomData,
      }))

      // Save to database
      for (const symbol in randomData) {
        await updateStockPrice(randomData[symbol])
      }

      toast({
        title: "Błąd",
        description: "Nie udało się pobrać danych z TradingView. Użyto danych zastępczych.",
        variant: "destructive",
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Zaktualizuj funkcję refreshStockData, aby używała TradingView zamiast Yahoo Finance
  const refreshStockData = async (symbol: string) => {
    try {
      // Set refreshing state for this specific stock
      setIsRefreshing(true)

      const tradingViewData = await getTradingViewData(symbol)

      if (tradingViewData) {
        // Aktualizuj stan lokalny
        setStockData((prevData) => ({
          ...prevData,
          [symbol]: tradingViewData,
        }))

        // Zapisz dane do bazy danych
        await updateStockPrice(tradingViewData)

        toast({
          title: "Dane zaktualizowane",
          description: `Pobrano aktualne dane dla ${symbol} z TradingView`,
        })
      } else {
        // Jeśli nie udało się pobrać danych z TradingView, użyj losowych danych
        const randomData = generateRandomStockData(symbol)

        // Aktualizuj stan lokalny
        setStockData((prevData) => ({
          ...prevData,
          [symbol]: randomData,
        }))

        // Zapisz dane do bazy danych
        await updateStockPrice(randomData)

        toast({
          title: "Dane zaktualizowane (tryb offline)",
          description: `Wygenerowano losowe dane dla ${symbol}`,
        })
      }
    } catch (error) {
      console.error(`Error refreshing data for ${symbol}:`, error)

      // Generate random data as a fallback
      const randomData = generateRandomStockData(symbol)

      // Update local state
      setStockData((prevData) => ({
        ...prevData,
        [symbol]: randomData,
      }))

      // Save to database
      await updateStockPrice(randomData)

      toast({
        title: "Błąd",
        description: `Nie udało się pobrać danych dla ${symbol}. Użyto danych zastępczych.`,
        variant: "destructive",
      })
    } finally {
      setIsRefreshing(false)
    }
  }

  // Dodaj funkcję do włączania/wyłączania automatycznego odświeżania
  const toggleAutoRefresh = () => {
    if (autoRefresh) {
      // Wyłącz automatyczne odświeżanie
      if (refreshInterval) {
        clearInterval(refreshInterval)
        setRefreshInterval(null)
      }
      setAutoRefresh(false)
      toast({
        title: "Automatyczne odświeżanie wyłączone",
        description: "Dane nie będą automatycznie odświeżane.",
      })
    } else {
      // Włącz automatyczne odświeżanie
      const interval = setInterval(async () => {
        await fetchYahooData()
      }, 60000) // Odświeżaj co minutę

      setRefreshInterval(interval)
      setAutoRefresh(true)
      toast({
        title: "Automatyczne odświeżanie włączone",
        description: "Dane będą automatycznie odświeżane co minutę.",
      })
    }
  }

  // Dodaj efekt do czyszczenia interwału przy odmontowaniu komponentu
  useEffect(() => {
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval)
      }
    }
  }, [refreshInterval])

  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-primary mb-2 flex items-center">
          <BarChart2 className="mr-2" />
          System Wykresów Giełdowych
        </h1>
        <div className="flex items-center mb-4">
          <a href="/dashboard" className="text-primary hover:underline flex items-center">
            <BarChart2 className="mr-1 h-4 w-4" />
            <span>Przejdź do dashboardu z danymi w czasie rzeczywistym</span>
          </a>
        </div>
        <p className="text-muted-foreground mb-4">Monitoruj wykresy dla wybranych spółek GPW</p>

        {/* Database status and actions */}
        <div className="flex flex-col md:flex-row justify-between mb-4 gap-4">
          <DatabaseStatus />
          <div className="flex flex-col md:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleInitializeDatabase}
              disabled={isInitializing}
              className="flex items-center gap-2"
            >
              <Database className={`h-4 w-4 ${isInitializing ? "animate-pulse" : ""}`} />
              {isInitializing ? "Inicjalizacja..." : "Inicjalizuj bazę danych"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchYahooData}
              disabled={isRefreshing}
              className="flex items-center gap-2"
            >
              <RefreshCcw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Pobieranie..." : "Pobierz dane z Yahoo"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMLPanel(!showMLPanel)}
              className="flex items-center gap-2"
            >
              <BrainCircuit className="h-4 w-4" />
              {showMLPanel ? "Ukryj panel ML" : "Pokaż panel ML"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2"
            >
              <RefreshCcw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
              {isRefreshing ? "Odświeżanie..." : "Odśwież dane"}
            </Button>
            {/* Dodaj przycisk do włączania/wyłączania automatycznego odświeżania w sekcji przycisków */}
            <Button
              variant={autoRefresh ? "default" : "outline"}
              size="sm"
              onClick={toggleAutoRefresh}
              className="flex items-center gap-2"
            >
              <RefreshCcw className={`h-4 w-4 ${autoRefresh ? "animate-spin" : ""}`} />
              {autoRefresh ? "Auto odświeżanie: Wł." : "Auto odświeżanie: Wył."}
            </Button>
          </div>
        </div>

        {/* Machine Learning Panel */}
        {showMLPanel && (
          <div className="mb-8">
            <MLPanel selectedStock={selectedStock} stockData={stockData} />
          </div>
        )}

        {/* Top Movers Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {/* Top Gainers */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <TrendingUp className="mr-2 h-5 w-5 text-green-500" />
                Największe wzrosty
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {isLoading ? (
                  <div className="text-center text-muted-foreground py-2">Ładowanie danych...</div>
                ) : (
                  <>
                    {sortedStocks.gainers.map((stock) => (
                      <div
                        key={stock.symbol}
                        className="flex justify-between items-center p-2 hover:bg-muted/50 rounded-md cursor-pointer"
                        onClick={() => {
                          setSearchTerm(stock.symbol)
                          setActiveTab("all")
                          setCurrentPage(1)
                        }}
                      >
                        <div className="font-medium">{stock.symbol}</div>
                        <div className="flex items-center">
                          <div className="mr-3 font-medium">{formatPrice(stock.price)}</div>
                          <div className="flex items-center text-green-500">
                            <ArrowUpRight className="h-4 w-4 mr-1" />
                            {formatChangePercent(stock.changePercent)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {sortedStocks.gainers.length === 0 && (
                      <div className="text-center text-muted-foreground py-2">Brak danych</div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top Losers */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center">
                <TrendingDown className="mr-2 h-5 w-5 text-red-500" />
                Największe spadki
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {isLoading ? (
                  <div className="text-center text-muted-foreground py-2">Ładowanie danych...</div>
                ) : (
                  <>
                    {sortedStocks.losers.map((stock) => (
                      <div
                        key={stock.symbol}
                        className="flex justify-between items-center p-2 hover:bg-muted/50 rounded-md cursor-pointer"
                        onClick={() => {
                          setSearchTerm(stock.symbol)
                          setActiveTab("all")
                          setCurrentPage(1)
                        }}
                      >
                        <div className="font-medium">{stock.symbol}</div>
                        <div className="flex items-center">
                          <div className="mr-3 font-medium">{formatPrice(stock.price)}</div>
                          <div className="flex items-center text-red-500">
                            <ArrowDownRight className="h-4 w-4 mr-1" />
                            {formatChangePercent(stock.changePercent)}
                          </div>
                        </div>
                      </div>
                    ))}
                    {sortedStocks.losers.length === 0 && (
                      <div className="text-center text-muted-foreground py-2">Brak danych</div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="all" className="mb-6" value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">Wszystkie</TabsTrigger>
            <TabsTrigger value="gainers">Wzrosty</TabsTrigger>
            <TabsTrigger value="losers">Spadki</TabsTrigger>
            <TabsTrigger value="favorites" disabled={!user}>
              Ulubione
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search bar */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Szukaj spółki (np. PKO, PZU, CDR...)"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              setCurrentPage(1)
            }}
            className="pl-10 pr-10"
          />
          {searchTerm && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
              onClick={clearSearch}
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Wyczyść wyszukiwanie</span>
            </Button>
          )}
        </div>

        {/* Results summary */}
        <div className="text-sm text-muted-foreground mb-4">
          {isLoading ? (
            <p>Ładowanie danych...</p>
          ) : filteredStocks.length === 0 ? (
            <p>Nie znaleziono spółek pasujących do wyszukiwania</p>
          ) : (
            <p>
              Znaleziono {filteredStocks.length} spółek {searchTerm && `dla "${searchTerm}"`}
            </p>
          )}
        </div>
      </header>

      {/* Stock charts */}
      <div className="grid grid-cols-1 gap-6 mb-8">
        {isLoading ? (
          <Card className="p-8">
            <div className="flex justify-center items-center">
              <RefreshCcw className="h-8 w-8 animate-spin text-primary" />
              <span className="ml-2 text-lg">Ładowanie danych giełdowych...</span>
            </div>
          </Card>
        ) : (
          currentStocks.map((stock) => {
            const chartId = `chart-${stock}`
            const data = stockData[stock]
            const isFavorite = favorites.includes(stock)

            return (
              <Card key={stock}>
                <CardHeader
                  className="bg-card hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => toggleChart(stock)}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center">
                      <CardTitle className="text-xl mr-3 flex items-center">
                        <span className="font-bold">{stock}</span>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 ml-2"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleFavorite(stock)
                                }}
                              >
                                <Star
                                  className={`h-5 w-5 ${
                                    isFavorite ? "text-yellow-400 fill-yellow-400" : "text-muted-foreground"
                                  }`}
                                />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>{isFavorite ? "Usuń z ulubionych" : "Dodaj do ulubionych"}</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </CardTitle>

                      <RealtimeStockPrice symbol={stock} />
                    </div>

                    {/* W komponencie karty akcji, dodaj przycisk ML */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="hidden sm:flex items-center gap-1"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedStock(stock)
                          setShowMLPanel(true)
                        }}
                      >
                        <BrainCircuit className="h-3 w-3" />
                        ML
                      </Button>
                      {/* Dodaj przycisk do odświeżania danych dla pojedynczej spółki w karcie akcji */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="hidden sm:flex items-center gap-1"
                        onClick={(e) => {
                          e.stopPropagation()
                          refreshStockData(stock)
                        }}
                      >
                        <RefreshCcw className="h-3 w-3" />
                        Odśwież
                      </Button>
                      <Button variant="ghost" size="icon">
                        {visibleCharts[chartId] ? <ChevronUp /> : <ChevronDown />}
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent
                  className={`p-0 transition-all duration-300 ${
                    visibleCharts[chartId] ? "max-h-[450px]" : "max-h-0 overflow-hidden"
                  }`}
                >
                  {visibleCharts[chartId] && <TradingViewEmbed symbol={stock} height={400} />}
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination className="my-8">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage > 1) handlePageChange(currentPage - 1)
                }}
                className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              // Show pages around current page
              let pageNum
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (currentPage <= 3) {
                pageNum = i + 1
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = currentPage - 2 + i
              }

              return (
                <PaginationItem key={pageNum}>
                  <PaginationLink
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      handlePageChange(pageNum)
                    }}
                    isActive={currentPage === pageNum}
                  >
                    {pageNum}
                  </PaginationLink>
                </PaginationItem>
              )
            })}

            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage < totalPages) handlePageChange(currentPage + 1)
                }}
                className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  )
}

