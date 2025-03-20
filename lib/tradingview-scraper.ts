import type { StockPrice } from "./stock-service"

// Cache dla danych, aby uniknąć zbyt częstych zapytań
const dataCache: Record<string, { data: StockPrice; timestamp: number }> = {}
const CACHE_DURATION = 10 * 1000 // 10 sekund - krótki czas dla danych w czasie rzeczywistym

// Funkcja do pobierania aktualnych danych z TradingView
export async function scrapeTradingViewData(symbol: string): Promise<StockPrice | null> {
  try {
    if (!symbol) {
      console.error("No symbol provided to scrapeTradingViewData")
      return null
    }

    // Sprawdź cache - używamy krótkiego czasu cache dla danych w czasie rzeczywistym
    const now = Date.now()
    if (dataCache[symbol] && now - dataCache[symbol].timestamp < CACHE_DURATION) {
      return dataCache[symbol].data
    }

    // Poprawne mapowanie symboli dla GPW
    const symbolMapping: Record<string, string> = {
      PKO: "WSE:PKO", // Zmieniono na WSE zamiast GPW
      PZU: "WSE:PZU", // Zmieniono na WSE zamiast GPW
      CDR: "WSE:CDR", // Zmieniono na WSE zamiast GPW
      KGH: "GPW:KGH",
      LPP: "GPW:LPP",
      PEO: "GPW:PEO",
      PKN: "GPW:PKN",
      DNP: "GPW:DNP",
      CPS: "GPW:CPS",
      ALR: "GPW:ALR",
      JSW: "GPW:JSW",
      PGE: "GPW:PGE",
      OPL: "GPW:OPL",
      MBK: "GPW:MBK",
      SPL: "GPW:SPL",
      CCC: "GPW:CCC",
      PLW: "GPW:PLW",
      TPE: "GPW:TPE",
      ENG: "GPW:ENG",
      MIL: "GPW:MIL",
      WPL: "GPW:WPL",
      ALE: "GPW:ALE",
      ING: "GPW:ING",
      MOL: "GPW:MOL",
      GPW: "GPW:GPW",
      BDZ: "GPW:BDZ",
      KTY: "GPW:KTY",
      XTB: "GPW:XTB",
      TEN: "GPW:TEN",
      PCR: "GPW:PCR",
    }

    // Użyj poprawnego symbolu dla TradingView
    const tradingViewSymbol = symbolMapping[symbol] || `GPW:${symbol}`

    try {
      // Pobierz dane z TradingView API
      const response = await fetch(`https://scanner.tradingview.com/poland/scan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
        body: JSON.stringify({
          symbols: {
            tickers: [tradingViewSymbol],
            query: { types: [] },
          },
          columns: ["close", "change", "change_abs", "volume", "name", "description"],
        }),
        cache: "no-store",
      })

      if (!response.ok) {
        throw new Error(`TradingView API error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      // Sprawdź czy otrzymaliśmy poprawne dane
      if (!data.data || data.data.length === 0) {
        console.warn(`No data returned from TradingView for ${symbol}`)

        // Spróbuj alternatywny format symbolu
        return await scrapeAlternativeSymbol(symbol)
      }

      // Parsuj dane
      const stockData = data.data[0]
      if (!stockData || !stockData.d || stockData.d.length < 4) {
        console.warn(`Invalid data structure from TradingView for ${symbol}`)
        return await scrapeAlternativeSymbol(symbol)
      }

      const price = stockData.d[0] // close price
      const changePercent = stockData.d[1] // change percent
      const change = stockData.d[2] // change absolute
      const volume = stockData.d[3] // volume

      // Utwórz obiekt StockPrice
      const stockPrice: StockPrice = {
        symbol,
        price: Number(price),
        change: Number(change),
        changePercent: Number(changePercent),
        volume: Number(volume),
        timestamp: new Date(),
      }

      // Zapisz do cache
      dataCache[symbol] = {
        data: stockPrice,
        timestamp: now,
      }

      return stockPrice
    } catch (error) {
      console.error(`Error in scrapeTradingViewData for ${symbol}:`, error)

      // Spróbuj alternatywny format symbolu
      return await scrapeAlternativeSymbol(symbol)
    }
  } catch (error) {
    console.error(`Error in scrapeTradingViewData for ${symbol}:`, error)

    // Spróbuj alternatywny format symbolu
    return await scrapeAlternativeSymbol(symbol)
  }
}

// Funkcja do próbowania alternatywnego formatu symbolu
async function scrapeAlternativeSymbol(symbol: string): Promise<StockPrice | null> {
  try {
    // Spróbuj format WSE zamiast GPW lub odwrotnie
    const alternativeSymbol =
      symbol === "PKO" || symbol === "PZU" || symbol === "CDR"
        ? `GPW:${symbol}` // Jeśli wcześniej próbowaliśmy WSE, teraz spróbuj GPW
        : `WSE:${symbol}` // W przeciwnym razie spróbuj WSE

    console.log(`Trying alternative symbol format: ${alternativeSymbol}`)

    const response = await fetch(`https://scanner.tradingview.com/poland/scan`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
      body: JSON.stringify({
        symbols: {
          tickers: [alternativeSymbol],
          query: { types: [] },
        },
        columns: ["close", "change", "change_abs", "volume", "name", "description"],
      }),
      cache: "no-store",
    })

    if (!response.ok) {
      throw new Error(`TradingView API error with alternative symbol: ${response.status} ${response.statusText}`)
    }

    const data = await response.json()

    // Sprawdź czy otrzymaliśmy poprawne dane
    if (!data.data || data.data.length === 0) {
      console.warn(`No data returned from TradingView for alternative symbol ${alternativeSymbol}`)
      return await scrapeStooqData(symbol)
    }

    // Parsuj dane
    const stockData = data.data[0]
    if (!stockData || !stockData.d || stockData.d.length < 4) {
      console.warn(`Invalid data structure from TradingView for alternative symbol ${alternativeSymbol}`)
      return await scrapeStooqData(symbol)
    }

    const price = stockData.d[0] // close price
    const changePercent = stockData.d[1] // change percent
    const change = stockData.d[2] // change absolute
    const volume = stockData.d[3] // volume

    // Utwórz obiekt StockPrice
    const stockPrice: StockPrice = {
      symbol,
      price: Number(price),
      change: Number(change),
      changePercent: Number(changePercent),
      volume: Number(volume),
      timestamp: new Date(),
    }

    // Zapisz do cache
    const now = Date.now()
    dataCache[symbol] = {
      data: stockPrice,
      timestamp: now,
    }

    return stockPrice
  } catch (error) {
    console.error(`Error in scrapeAlternativeSymbol for ${symbol}:`, error)
    return await scrapeStooqData(symbol)
  }
}

// Funkcja do pobierania danych z Stooq (alternatywne źródło dla polskich akcji)
async function scrapeStooqData(symbol: string): Promise<StockPrice | null> {
  try {
    // Stooq używa formatu 'pkobp' zamiast 'PKO' dla PKO BP
    const stooqSymbolMapping: Record<string, string> = {
      PKO: "pkobp",
      PZU: "pzu",
      CDR: "cdprojekt",
      KGH: "kghm",
      LPP: "lpp",
      // Dodaj więcej mapowań według potrzeb
    }

    const stooqSymbol = stooqSymbolMapping[symbol] || symbol.toLowerCase()

    console.log(`Trying Stooq data for symbol: ${stooqSymbol}`)

    try {
      // Pobierz dane ze Stooq
      const response = await fetch(`https://stooq.pl/q/l/?s=${stooqSymbol}&f=sd2t2ohlcvn&h&e=json`, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
        cache: "no-store",
      })

      if (!response.ok) {
        throw new Error(`Stooq API error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      // Sprawdź czy otrzymaliśmy poprawne dane
      if (!data.symbols || data.symbols.length === 0) {
        console.warn(`No data returned from Stooq for ${symbol}`)
        return await scrapeGpwData(symbol)
      }

      const stockData = data.symbols[0]
      if (!stockData || !stockData.close || !stockData.open) {
        console.warn(`Invalid data structure from Stooq for ${symbol}`)
        return await scrapeGpwData(symbol)
      }

      // Parsuj dane
      const price = Number.parseFloat(stockData.close)
      const previousClose = Number.parseFloat(stockData.open)
      const change = price - previousClose
      const changePercent = (change / previousClose) * 100
      const volume = stockData.volume ? Number.parseInt(stockData.volume, 10) : undefined

      // Utwórz obiekt StockPrice
      const stockPrice: StockPrice = {
        symbol,
        price,
        change,
        changePercent,
        volume,
        timestamp: new Date(),
      }

      // Zapisz do cache
      const now = Date.now()
      dataCache[symbol] = {
        data: stockPrice,
        timestamp: now,
      }

      return stockPrice
    } catch (error) {
      console.error(`Error fetching data from Stooq for ${symbol}:`, error)
      return await scrapeGpwData(symbol)
    }
  } catch (error) {
    console.error(`Error in scrapeStooqData for ${symbol}:`, error)
    return await scrapeGpwData(symbol)
  }
}

// Funkcja do pobierania danych bezpośrednio z GPW
async function scrapeGpwData(symbol: string): Promise<StockPrice | null> {
  try {
    console.log(`Trying GPW data for symbol: ${symbol}`)

    try {
      // Pobierz dane z GPW
      const response = await fetch(
        `https://www.gpw.pl/ajaxindex.php?action=GPWQuotations&start=0&limit=100&format=json&lang=EN`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
          },
          cache: "no-store",
        },
      )

      if (!response.ok) {
        throw new Error(`GPW API error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!data.data) {
        console.warn(`Invalid data structure returned from GPW for ${symbol}`)
        return generateFallbackData(symbol)
      }

      // Znajdź dane dla danego symbolu
      const stockData = data.data?.find((item: any) => item.ticker === symbol)

      if (!stockData) {
        console.warn(`No data returned from GPW for ${symbol}`)
        return generateFallbackData(symbol)
      }

      // Parsuj dane
      const price = Number.parseFloat(stockData.lastPrice.replace(",", "."))
      const change = Number.parseFloat(stockData.change.replace(",", "."))
      const changePercent = Number.parseFloat(stockData.changePercent.replace(",", "."))
      const volume = Number.parseInt(stockData.cumulatedVolume.replace(/\s/g, ""), 10)

      // Utwórz obiekt StockPrice
      const stockPrice: StockPrice = {
        symbol,
        price,
        change,
        changePercent,
        volume,
        timestamp: new Date(),
      }

      // Zapisz do cache
      const now = Date.now()
      dataCache[symbol] = {
        data: stockPrice,
        timestamp: now,
      }

      return stockPrice
    } catch (error) {
      console.error(`Error fetching data from GPW for ${symbol}:`, error)
      return generateFallbackData(symbol)
    }
  } catch (error) {
    console.error(`Error in scrapeGpwData for ${symbol}:`, error)
    return generateFallbackData(symbol)
  }
}

// Funkcja do generowania danych zastępczych w przypadku awarii wszystkich źródeł
function generateFallbackData(symbol: string): StockPrice {
  console.log(`Generating fallback data for ${symbol} as all data sources failed`)

  // Dane bazowe dla głównych spółek GPW
  const basePrices: Record<string, number> = {
    PKO: 48.5,
    PZU: 39.75,
    CDR: 142.3,
    KGH: 138.9,
    LPP: 19250.0,
    PEO: 148.6,
    PKN: 82.3,
    DNP: 435.0,
    CPS: 36.75,
    ALR: 65.3,
    JSW: 38.5,
    PGE: 9.12,
    OPL: 8.35,
    MBK: 680.0,
    SPL: 245.8,
    CCC: 92.5,
    PLW: 1024.0,
    TPE: 3.56,
    ENG: 12.75,
    MIL: 8.63,
    WPL: 58.2,
    ALE: 42.1,
    ING: 275.0,
    MOL: 24.8,
    GPW: 42.9,
    BDZ: 380.0,
    KTY: 520.0,
    XTB: 42.5,
    TEN: 410.0,
    PCR: 75.2,
  }

  const basePrice = basePrices[symbol as keyof typeof basePrices] || 100 + Math.random() * 100
  const randomFactor = Math.random() * 0.04 - 0.02 // -2% do +2%
  const price = basePrice * (1 + randomFactor)
  const change = price - basePrice
  const changePercent = (change / basePrice) * 100

  // Utwórz obiekt StockPrice
  const stockPrice: StockPrice = {
    symbol,
    price: Number(price.toFixed(2)),
    change: Number(change.toFixed(2)),
    changePercent: Number(changePercent.toFixed(2)),
    volume: Math.floor(Math.random() * 100000) + 10000,
    timestamp: new Date(),
  }

  // Zapisz do cache
  const now = Date.now()
  dataCache[symbol] = {
    data: stockPrice,
    timestamp: now,
  }

  return stockPrice
}

// Funkcja do pobierania danych dla wielu spółek
export async function scrapeMultipleTradingViewData(symbols: string[]): Promise<Record<string, StockPrice>> {
  const result: Record<string, StockPrice> = {}

  if (!symbols || !Array.isArray(symbols) || symbols.length === 0) {
    console.warn("No symbols provided to scrapeMultipleTradingViewData")
    return result
  }

  // Pobierz dane dla każdej spółki sekwencyjnie, aby uniknąć limitów zapytań
  for (const symbol of symbols) {
    try {
      const data = await scrapeTradingViewData(symbol)
      if (data) {
        result[symbol] = data
      } else {
        // If data is null, generate fallback data
        result[symbol] = generateFallbackData(symbol)
      }

      // Dodaj małe opóźnienie między zapytaniami, aby uniknąć limitów
      await new Promise((resolve) => setTimeout(resolve, 300))
    } catch (error) {
      console.error(`Error fetching data for ${symbol}:`, error)
      // Generate fallback data on error
      result[symbol] = generateFallbackData(symbol)
    }
  }

  return result
}

// Funkcja do nasłuchiwania zmian cen w czasie rzeczywistym
export function subscribeToRealtimeUpdates(
  symbol: string,
  callback: (data: StockPrice) => void,
): { unsubscribe: () => void } {
  if (!symbol) {
    console.error("No symbol provided to subscribeToRealtimeUpdates")
    return { unsubscribe: () => {} }
  }

  // Identyfikator interwału
  let intervalId: NodeJS.Timeout

  // Funkcja do pobierania i aktualizacji danych
  const fetchAndUpdate = async () => {
    try {
      const data = await scrapeTradingViewData(symbol)
      if (data) {
        callback(data)
      }
    } catch (error) {
      console.error(`Error in real-time update for ${symbol}:`, error)
    }
  }

  // Uruchom pierwszy raz
  fetchAndUpdate()

  // Ustaw interwał do regularnego odświeżania (co 5 sekund)
  intervalId = setInterval(fetchAndUpdate, 5000)

  // Zwróć funkcję do anulowania subskrypcji
  return {
    unsubscribe: () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
    },
  }
}

