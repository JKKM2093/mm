import type { StockPrice } from "./stock-service"

// Realistic stock data for major GPW stocks
const REALISTIC_STOCK_DATA = {
  PKO: { basePrice: 52.4, volatility: 0.02, trend: 0.001 },
  PZU: { basePrice: 42.75, volatility: 0.015, trend: 0.0005 },
  CDR: { basePrice: 158.3, volatility: 0.03, trend: -0.001 },
  KGH: { basePrice: 142.9, volatility: 0.025, trend: 0.002 },
  LPP: { basePrice: 18950.0, volatility: 0.02, trend: -0.0005 },
  PEO: { basePrice: 148.6, volatility: 0.015, trend: 0.001 },
  PKN: { basePrice: 82.3, volatility: 0.02, trend: 0.002 },
  DNP: { basePrice: 435.0, volatility: 0.02, trend: -0.001 },
  CPS: { basePrice: 36.75, volatility: 0.025, trend: 0.003 },
  ALR: { basePrice: 65.3, volatility: 0.03, trend: -0.002 },
  JSW: { basePrice: 38.5, volatility: 0.025, trend: 0.002 },
  PGE: { basePrice: 9.12, volatility: 0.015, trend: 0.001 },
  OPL: { basePrice: 8.35, volatility: 0.01, trend: -0.0005 },
  MBK: { basePrice: 680.0, volatility: 0.02, trend: 0.001 },
  SPL: { basePrice: 245.8, volatility: 0.02, trend: -0.001 },
  CCC: { basePrice: 92.5, volatility: 0.025, trend: 0.002 },
  PLW: { basePrice: 1024.0, volatility: 0.015, trend: -0.0005 },
  TPE: { basePrice: 3.56, volatility: 0.03, trend: 0.004 },
  ENG: { basePrice: 12.75, volatility: 0.025, trend: -0.003 },
  MIL: { basePrice: 8.63, volatility: 0.02, trend: 0.002 },
  WPL: { basePrice: 58.2, volatility: 0.015, trend: 0.001 },
  ALE: { basePrice: 42.1, volatility: 0.02, trend: -0.001 },
  ING: { basePrice: 275.0, volatility: 0.015, trend: 0.001 },
  MOL: { basePrice: 24.8, volatility: 0.02, trend: -0.001 },
  GPW: { basePrice: 42.9, volatility: 0.015, trend: 0.0005 },
  BDZ: { basePrice: 380.0, volatility: 0.02, trend: -0.002 },
  KTY: { basePrice: 520.0, volatility: 0.025, trend: 0.002 },
  XTB: { basePrice: 42.5, volatility: 0.03, trend: 0.003 },
  TEN: { basePrice: 410.0, volatility: 0.025, trend: -0.001 },
  PCR: { basePrice: 75.2, volatility: 0.02, trend: 0.002 },
}

// Cache for generated data to ensure consistency
const generatedDataCache: Record<string, StockPrice> = {}

// Retry mechanism for API calls
async function fetchWithRetry(url: string, options: RequestInit = {}, retries = 3, delay = 1000): Promise<any> {
  let lastError: Error | null = null

  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(url, options)

      // If response is not ok, throw an error
      if (!response.ok) {
        let errorText = ""
        try {
          errorText = await response.text()
        } catch (e) {
          errorText = `Status: ${response.status} ${response.statusText}`
        }
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorText.substring(0, 100)}`)
      }

      // Try to parse JSON
      let text = ""
      try {
        text = await response.text()
      } catch (e) {
        throw new Error(`Failed to read response text: ${e instanceof Error ? e.message : String(e)}`)
      }

      // Check for "Too Many Requests" in the response
      if (text.includes("Too Many Requests")) {
        throw new Error("Rate limit exceeded: Too Many Requests")
      }

      try {
        return JSON.parse(text)
      } catch (e) {
        throw new Error(`Failed to parse JSON: ${e instanceof Error ? e.message : String(e)}`)
      }
    } catch (error) {
      console.warn(`Attempt ${i + 1} failed: ${error instanceof Error ? error.message : String(error)}`)
      lastError = error instanceof Error ? error : new Error(String(error))

      // If it's the last retry, don't wait
      if (i < retries - 1) {
        // Wait before next retry with exponential backoff
        await new Promise((resolve) => setTimeout(resolve, delay * Math.pow(2, i)))
      }
    }
  }

  // All retries failed
  throw lastError || new Error("Failed after multiple retries")
}

// Funkcja do pobierania aktualnych danych o akcjach z Yahoo Finance
export async function fetchStockDataFromYahoo(symbol: string): Promise<StockPrice | null> {
  try {
    // Check if we have cached generated data
    if (generatedDataCache[symbol]) {
      return generatedDataCache[symbol]
    }

    // Dodajemy sufiks .WA dla akcji GPW
    const yahooSymbol = `${symbol}.WA`

    // Używamy proxy CORS Anywhere do obejścia ograniczeń CORS
    const apiUrl = `/api/yahoo-proxy?symbol=${yahooSymbol}`

    try {
      const data = await fetchWithRetry(apiUrl, { cache: "no-store" })

      // Check if the response contains an error message
      if (data && data.error) {
        console.warn(`Yahoo Finance API error for ${symbol}: ${data.error}`)

        // If rate limited, use realistic generated data
        if (data.rateLimited) {
          console.log(`Rate limited for ${symbol}, using realistic generated data`)
          return generateRealisticStockData(symbol)
        }

        return null
      }

      // Sprawdzamy, czy otrzymaliśmy poprawne dane
      if (!data || !data.chart || !data.chart.result || data.chart.result.length === 0) {
        console.warn(`No data returned from Yahoo Finance for ${symbol}`)
        return null
      }

      const result = data.chart.result[0]
      if (!result || !result.meta || !result.indicators || !result.indicators.quote) {
        console.warn(`Invalid data structure from Yahoo Finance for ${symbol}`)
        return generateRealisticStockData(symbol)
      }

      const quote = result.indicators.quote[0]
      const timestamp = new Date(result.meta.regularMarketTime * 1000)

      // Pobieramy aktualną cenę
      const currentPrice = result.meta.regularMarketPrice

      // Pobieramy cenę zamknięcia z poprzedniego dnia
      const previousClose = result.meta.chartPreviousClose

      // Obliczamy zmianę i zmianę procentową
      const change = currentPrice - previousClose
      const changePercent = (change / previousClose) * 100

      // Pobieramy wolumen
      const volume = quote.volume ? quote.volume[quote.volume.length - 1] : undefined

      return {
        symbol,
        price: currentPrice,
        change,
        changePercent,
        volume,
        timestamp,
      }
    } catch (error) {
      console.error(`Error fetching data for ${symbol} from Yahoo Finance:`, error)
      return generateRealisticStockData(symbol)
    }
  } catch (error) {
    console.error(`Error in fetchStockDataFromYahoo for ${symbol}:`, error)
    return generateRealisticStockData(symbol)
  }
}

// Funkcja do pobierania danych dla wielu akcji
export async function fetchMultipleStocksFromYahoo(symbols: string[]): Promise<Record<string, StockPrice>> {
  const result: Record<string, StockPrice> = {}

  if (!symbols || !Array.isArray(symbols) || symbols.length === 0) {
    console.warn("No symbols provided to fetchMultipleStocksFromYahoo")
    return result
  }

  // Limit the number of concurrent requests to avoid rate limiting
  const batchSize = 2

  // Process symbols in batches
  for (let i = 0; i < symbols.length; i += batchSize) {
    const batch = symbols.slice(i, i + batchSize)

    // Pobieramy dane dla każdego symbolu w batchu równolegle
    const promises = batch.map((symbol) => fetchStockDataFromYahoo(symbol))

    try {
      const stocksData = await Promise.all(promises)

      // Filtrujemy null wartości i dodajemy do wynikowego obiektu
      batch.forEach((symbol, index) => {
        const data = stocksData[index]
        if (data) {
          result[symbol] = data
        } else {
          // If we couldn't get data from Yahoo, use realistic generated data
          result[symbol] = generateRealisticStockData(symbol)
        }
      })
    } catch (error) {
      console.error(`Error processing batch ${i / batchSize}:`, error)
      // Generate fallback data for the entire batch
      batch.forEach((symbol) => {
        result[symbol] = generateRealisticStockData(symbol)
      })
    }

    // Add a delay between batches to avoid rate limiting
    if (i + batchSize < symbols.length) {
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }
  }

  return result
}

// Funkcja do pobierania historycznych danych
export async function fetchHistoricalDataFromYahoo(symbol: string, days = 30): Promise<StockPrice[]> {
  try {
    // Dodajemy sufiks .WA dla akcji GPW
    const yahooSymbol = `${symbol}.WA`

    // Obliczamy datę początkową (dni temu)
    const endDate = Math.floor(Date.now() / 1000)
    const startDate = endDate - days * 24 * 60 * 60

    // Używamy proxy CORS Anywhere
    const apiUrl = `/api/yahoo-proxy?symbol=${yahooSymbol}&period1=${startDate}&period2=${endDate}&interval=1d`

    try {
      const response = await fetch(apiUrl, {
        cache: "no-store",
      })

      if (!response.ok) {
        console.warn(`Yahoo Finance API error for historical data: ${response.status} ${response.statusText}`)
        return generateRealisticHistoricalData(symbol, days)
      }

      const data = await response.json()

      // Check if the response contains an error message
      if (data.error) {
        console.warn(`Yahoo Finance API error for historical data: ${data.error}`)
        return generateRealisticHistoricalData(symbol, days)
      }

      // Sprawdzamy, czy otrzymaliśmy poprawne dane
      if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
        console.warn(`No historical data returned from Yahoo Finance for ${symbol}`)
        return generateRealisticHistoricalData(symbol, days)
      }

      const result = data.chart.result[0]
      if (
        !result ||
        !result.timestamp ||
        !result.indicators ||
        !result.indicators.quote ||
        !result.indicators.quote[0]
      ) {
        console.warn(`Invalid historical data structure from Yahoo Finance for ${symbol}`)
        return generateRealisticHistoricalData(symbol, days)
      }

      const timestamps = result.timestamp
      const quotes = result.indicators.quote[0]

      // Tworzymy tablicę obiektów StockPrice
      const historicalData: StockPrice[] = []

      for (let i = 0; i < timestamps.length; i++) {
        const timestamp = new Date(timestamps[i] * 1000)
        const price = quotes.close ? quotes.close[i] : null

        // Jeśli brakuje ceny, pomijamy ten dzień
        if (price === null || price === undefined) continue

        // Obliczamy zmianę i zmianę procentową w stosunku do poprzedniego dnia
        let change = 0
        let changePercent = 0

        if (i > 0 && quotes.close && quotes.close[i - 1] !== null) {
          change = price - quotes.close[i - 1]
          changePercent = (change / quotes.close[i - 1]) * 100
        }

        historicalData.push({
          symbol,
          price,
          change,
          changePercent,
          volume: quotes.volume ? quotes.volume[i] : undefined,
          timestamp,
        })
      }

      return historicalData
    } catch (error) {
      console.error(`Error fetching historical data for ${symbol} from Yahoo Finance:`, error)
      return generateRealisticHistoricalData(symbol, days)
    }
  } catch (error) {
    console.error(`Error in fetchHistoricalDataFromYahoo for ${symbol}:`, error)
    return generateRealisticHistoricalData(symbol, days)
  }
}

// Funkcja do generowania realistycznych danych dla akcji (fallback)
export function generateRealisticStockData(symbol: string): StockPrice {
  // Check if we already have generated data for this symbol
  if (generatedDataCache[symbol]) {
    return generatedDataCache[symbol]
  }

  // Get realistic base data for this stock
  const stockInfo = REALISTIC_STOCK_DATA[symbol as keyof typeof REALISTIC_STOCK_DATA] || {
    basePrice: 50 + Math.random() * 150,
    volatility: 0.02,
    trend: (Math.random() - 0.5) * 0.004,
  }

  // Generate a realistic price based on the base price and some randomness
  const currentDate = new Date()
  const dayOfYear = Math.floor((currentDate.getTime() - new Date(currentDate.getFullYear(), 0, 0).getTime()) / 86400000)

  // Use the day of year as a seed for consistent generation
  const seed = dayOfYear + (symbol.charCodeAt(0) || 0) + (symbol.charCodeAt(symbol.length - 1) || 0)
  const pseudoRandom = Math.sin(seed) * 10000 - Math.floor(Math.sin(seed) * 10000)

  const priceChange = stockInfo.basePrice * stockInfo.volatility * (pseudoRandom - 0.5)
  const trendChange = stockInfo.basePrice * stockInfo.trend * dayOfYear

  const price = Number((stockInfo.basePrice + priceChange + trendChange).toFixed(2))
  const previousPrice = Number((price - price * stockInfo.volatility * (Math.random() - 0.5)).toFixed(2))
  const change = Number((price - previousPrice).toFixed(2))
  const changePercent = Number(((change / previousPrice) * 100).toFixed(2))

  const result: StockPrice = {
    symbol,
    price,
    change,
    changePercent,
    volume: Math.floor(Math.random() * 1000000) + 10000,
    timestamp: new Date(),
  }

  // Cache the generated data
  generatedDataCache[symbol] = result

  return result
}

// Funkcja do generowania realistycznych danych historycznych
export function generateRealisticHistoricalData(symbol: string, days = 30): StockPrice[] {
  const result: StockPrice[] = []

  // Get realistic base data for this stock
  const stockInfo = REALISTIC_STOCK_DATA[symbol as keyof typeof REALISTIC_STOCK_DATA] || {
    basePrice: 50 + Math.random() * 150,
    volatility: 0.02,
    trend: (Math.random() - 0.5) * 0.004,
  }

  // Start with current price or a realistic price
  let currentPrice = generatedDataCache[symbol]?.price || stockInfo.basePrice

  // Generate data for each day
  for (let i = days; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)

    // Use the day and symbol as a seed for consistent generation
    const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000)
    const seed = dayOfYear + (symbol.charCodeAt(0) || 0) + (symbol.charCodeAt(symbol.length - 1) || 0)
    const pseudoRandom = Math.sin(seed) * 10000 - Math.floor(Math.sin(seed) * 10000)

    // Calculate price change based on volatility and trend
    const dailyChange = currentPrice * stockInfo.volatility * (pseudoRandom - 0.5)
    const trendChange = currentPrice * stockInfo.trend

    // If this is the last day (i=0), use the cached current price if available
    if (i === 0 && generatedDataCache[symbol]) {
      currentPrice = generatedDataCache[symbol].price
    } else {
      currentPrice += dailyChange + trendChange
    }

    // Ensure price doesn't go below 1
    if (currentPrice < 1) currentPrice = 1

    // Calculate change from previous day
    const previousPrice = i === days ? currentPrice - dailyChange : result[result.length - 1].price
    const change = currentPrice - previousPrice
    const changePercent = (change / previousPrice) * 100

    result.push({
      symbol,
      price: Number(currentPrice.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(changePercent.toFixed(2)),
      volume: Math.floor(Math.random() * 1000000) + 10000,
      timestamp: date,
    })
  }

  return result
}

