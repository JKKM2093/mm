"use client"

import { useState } from "react"
import { RealtimeStockTable } from "@/components/realtime-stock-table"
import { RealtimeStockPrice } from "@/components/realtime-stock-price"
import { TradingViewEmbed } from "@/components/tradingview-embed"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ALL_STOCKS } from "@/lib/constants"
import { RealtimeHistoricalChart } from "@/components/realtime-historical-chart"
import { PriceAlert } from "@/components/price-alert"

export default function Dashboard() {
  const [selectedStock, setSelectedStock] = useState<string | null>("PKO")
  const [favorites, setFavorites] = useState<string[]>(["PKO", "PZU", "CDR"])
  const [activeTab, setActiveTab] = useState<"all" | "favorites">("all")

  // Funkcja do przełączania ulubionych
  const toggleFavorite = (symbol: string) => {
    if (favorites.includes(symbol)) {
      setFavorites(favorites.filter((s) => s !== symbol))
    } else {
      setFavorites([...favorites, symbol])
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard Giełdowy</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          {selectedStock && (
            <Card className="mb-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-xl">{selectedStock} - Wykres w czasie rzeczywistym</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <TradingViewEmbed symbol={selectedStock} height={500} />
              </CardContent>
            </Card>
          )}
          {selectedStock && <RealtimeHistoricalChart symbol={selectedStock} />}
        </div>

        <div>
          {selectedStock && (
            <Card className="mb-6">
              <CardHeader className="pb-2">
                <CardTitle className="text-lg">Szczegóły notowań</CardTitle>
              </CardHeader>
              <CardContent>
                <RealtimeStockPrice symbol={selectedStock} showDetails />
              </CardContent>
            </Card>
          )}
          {selectedStock && <PriceAlert symbol={selectedStock} />}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "all" | "favorites")} className="mb-6">
        <TabsList>
          <TabsTrigger value="all">Wszystkie spółki</TabsTrigger>
          <TabsTrigger value="favorites">Ulubione</TabsTrigger>
        </TabsList>
      </Tabs>

      <RealtimeStockTable
        symbols={activeTab === "all" ? ALL_STOCKS : favorites}
        onSelectStock={setSelectedStock}
        favorites={favorites}
        onToggleFavorite={toggleFavorite}
      />
    </div>
  )
}

