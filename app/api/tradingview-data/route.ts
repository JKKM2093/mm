import { NextResponse } from "next/server"
import { getTradingViewData, getMultipleTradingViewData } from "@/lib/tradingview-service"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const symbol = searchParams.get("symbol")
    const symbols = searchParams.get("symbols")

    if (symbol) {
      // Pobierz dane dla pojedynczej spółki
      const data = await getTradingViewData(symbol)

      if (!data) {
        return NextResponse.json({ error: "Nie udało się pobrać danych dla podanej spółki" }, { status: 404 })
      }

      return NextResponse.json(data)
    } else if (symbols) {
      // Pobierz dane dla wielu spółek
      const symbolsList = symbols.split(",")
      const data = await getMultipleTradingViewData(symbolsList)

      return NextResponse.json(data)
    } else {
      return NextResponse.json({ error: "Brak parametru symbol lub symbols" }, { status: 400 })
    }
  } catch (error) {
    console.error("Error in TradingView data API:", error)
    return NextResponse.json({ error: "Wystąpił błąd podczas pobierania danych z TradingView" }, { status: 500 })
  }
}

