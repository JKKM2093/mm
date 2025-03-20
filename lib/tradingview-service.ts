// Funkcja do pobierania aktualnych danych z TradingView
// Ponieważ TradingView nie ma publicznego API, będziemy symulować dane
// W rzeczywistej implementacji należałoby użyć scrapera lub innego rozwiązania

import type { StockPrice } from "./stock-service"

// Cache dla danych, aby uniknąć zbyt częstych zapytań
const dataCache: Record<string, { data: StockPrice; timestamp: number }> = {}
const CACHE_DURATION = 5 * 60 * 1000 // 5 minut

// Dane bazowe dla głównych spółek GPW
const BASE_PRICES = {
  PKO: 48.5,
  PZU: 39.75,
  CDR: 142.3,
  KGH: 138.9,
  LPP: 19250.0,
  // Dodaj więcej spółek według potrzeb
}

export async function getTradingViewData(symbol: string): Promise<StockPrice | null> {
  // Sprawdź cache
  const now = Date.now()
  if (dataCache[symbol] && now - dataCache[symbol].timestamp < CACHE_DURATION) {
    return dataCache[symbol].data
  }

  try {
    // W rzeczywistej implementacji, tutaj byłoby zapytanie do API lub scrapera
    // Dla celów demonstracyjnych, generujemy realistyczne dane

    // Bazowa cena dla danej spółki
    const basePrice = BASE_PRICES[symbol] || 100 + Math.random() * 100

    // Dodaj niewielką losową zmianę, aby symulować aktualne dane
    const priceChange = basePrice * (Math.random() * 0.04 - 0.02) // -2% do +2%
    const currentPrice = basePrice + priceChange

    // Oblicz zmianę procentową
    const changePercent = (priceChange / basePrice) * 100

    // Utwórz obiekt StockPrice
    const stockPrice: StockPrice = {
      symbol,
      price: Number(currentPrice.toFixed(2)),
      change: Number(priceChange.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      volume: Math.floor(Math.random() * 100000) + 10000,
      timestamp: new Date(),
    }

    // Zapisz do cache
    dataCache[symbol] = {
      data: stockPrice,
      timestamp: now,
    }

    return stockPrice
  } catch (error) {
    console.error(`Błąd podczas pobierania danych z TradingView dla ${symbol}:`, error)
    return null
  }
}

// Funkcja do pobierania danych dla wielu spółek
export async function getMultipleTradingViewData(symbols: string[]): Promise<Record<string, StockPrice>> {
  const result: Record<string, StockPrice> = {}

  // Pobierz dane dla każdej spółki równolegle
  const promises = symbols.map((symbol) => getTradingViewData(symbol))
  const stocksData = await Promise.all(promises)

  // Dodaj dane do wynikowego obiektu
  symbols.forEach((symbol, index) => {
    const data = stocksData[index]
    if (data) {
      result[symbol] = data
    }
  })

  return result
}

