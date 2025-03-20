import { NextResponse } from "next/server"
import { scrapeTradingViewData } from "@/lib/tradingview-scraper"
import { supabase } from "@/lib/supabase"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const symbol = searchParams.get("symbol")
    const days = Number.parseInt(searchParams.get("days") || "30")

    if (!symbol) {
      return NextResponse.json({ error: "Symbol parameter is required" }, { status: 400 })
    }

    // Pobierz aktualne dane
    const currentData = await scrapeTradingViewData(symbol)

    if (!currentData) {
      return NextResponse.json({ error: "Failed to fetch current data" }, { status: 500 })
    }

    // Pobierz dane historyczne z bazy danych
    const { data: stockData, error: stockError } = await supabase
      .from("stocks")
      .select("id")
      .eq("symbol", symbol)
      .single()

    if (stockError || !stockData) {
      return NextResponse.json({ error: "Stock not found in database" }, { status: 404 })
    }

    const { data: historicalData, error: historyError } = await supabase
      .from("stock_prices")
      .select("*")
      .eq("stock_id", stockData.id)
      .order("timestamp", { ascending: false })
      .limit(days)

    if (historyError) {
      return NextResponse.json({ error: "Failed to fetch historical data" }, { status: 500 })
    }

    // Przygotuj dane do wykresu
    const chartData = historicalData
      .map((item) => ({
        date: new Date(item.timestamp).toISOString().split("T")[0],
        price: Number(item.price),
        change: Number(item.change),
        changePercent: Number(item.change_percent),
        volume: item.volume,
      }))
      .reverse()

    // Dodaj aktualne dane na koniec
    chartData.push({
      date: new Date().toISOString().split("T")[0],
      price: currentData.price,
      change: currentData.change,
      changePercent: currentData.changePercent,
      volume: currentData.volume || 0,
    })

    return NextResponse.json({
      symbol,
      current: currentData,
      historical: chartData,
    })
  } catch (error) {
    console.error("Error in historical data API:", error)
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}

