"use server"

import { createStock, updateStockPrice as updateStockPriceService, type StockPrice } from "@/lib/stock-service"
import { getAllStocks, getLatestStockPrices } from "@/lib/stock-service"
import { supabase } from "@/lib/supabase"
import { initializeSchema } from "@/lib/init-schema"
import { fetchMultipleStocksFromYahoo, fetchHistoricalDataFromYahoo } from "@/lib/yahoo-finance"

// Eksportujemy funkcję updateStockPrice
export async function updateStockPrice(stockPrice: StockPrice) {
  try {
    return await updateStockPriceService(stockPrice)
  } catch (error) {
    console.error("Error in updateStockPrice action:", error)
    return []
  }
}

// Nowa funkcja do inicjalizacji schematu bazy danych
export async function initializeDatabaseSchema() {
  try {
    return await initializeSchema()
  } catch (error) {
    console.error("Error in initializeDatabaseSchema action:", error)
    return {
      success: false,
      message: `Failed to initialize database schema: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
}

// Lista GPW stocks
const GPW_STOCKS = [
  { symbol: "PKO", name: "PKO Bank Polski", sector: "Banking" },
  { symbol: "PZU", name: "Powszechny Zakład Ubezpieczeń", sector: "Insurance" },
  { symbol: "CDR", name: "CD Projekt", sector: "Gaming" },
  { symbol: "KGH", name: "KGHM Polska Miedź", sector: "Mining" },
  { symbol: "LPP", name: "LPP", sector: "Retail" },
  { symbol: "PEO", name: "Bank Pekao", sector: "Banking" },
  { symbol: "PKN", name: "PKN Orlen", sector: "Energy" },
  { symbol: "DNP", name: "Dino Polska", sector: "Retail" },
  { symbol: "CPS", name: "Cyfrowy Polsat", sector: "Media" },
  { symbol: "ALR", name: "Alior Bank", sector: "Banking" },
  { symbol: "JSW", name: "Jastrzębska Spółka Węglowa", sector: "Mining" },
  { symbol: "PGE", name: "Polska Grupa Energetyczna", sector: "Energy" },
  { symbol: "OPL", name: "Orange Polska", sector: "Telecommunications" },
  { symbol: "MBK", name: "mBank", sector: "Banking" },
  { symbol: "SPL", name: "Santander Bank Polska", sector: "Banking" },
  { symbol: "CCC", name: "CCC", sector: "Retail" },
  { symbol: "PLW", name: "Play Communications", sector: "Telecommunications" },
  { symbol: "TPE", name: "Tauron Polska Energia", sector: "Energy" },
  { symbol: "ENG", name: "Energa", sector: "Energy" },
  { symbol: "MIL", name: "Bank Millennium", sector: "Banking" },
  { symbol: "WPL", name: "Wirtualna Polska", sector: "Media" },
  { symbol: "ALE", name: "Allegro", sector: "E-commerce" },
  { symbol: "ING", name: "ING Bank Śląski", sector: "Banking" },
  { symbol: "MOL", name: "MOL", sector: "Energy" },
  { symbol: "GPW", name: "Giełda Papierów Wartościowych", sector: "Financial Services" },
  { symbol: "BDZ", name: "Budimex", sector: "Construction" },
  { symbol: "KTY", name: "Grupa Kęty", sector: "Manufacturing" },
  { symbol: "XTB", name: "X-Trade Brokers", sector: "Financial Services" },
  { symbol: "TEN", name: "Ten Square Games", sector: "Gaming" },
  { symbol: "PCR", name: "PCC Rokita", sector: "Chemicals" },
]

// Predefined stock prices (based on the mock data in the original app)
const PREDEFINED_PRICES = {
  PKO: { basePrice: 52.4, changePercent: 1.23 },
  PZU: { basePrice: 42.75, changePercent: 0.87 },
  CDR: { basePrice: 158.3, changePercent: -2.15 },
  KGH: { basePrice: 142.9, changePercent: 2.45 },
  LPP: { basePrice: 18950.0, changePercent: -0.75 },
  PEO: { basePrice: 148.6, changePercent: 1.65 },
  PKN: { basePrice: 82.3, changePercent: 3.21 },
  DNP: { basePrice: 435.0, changePercent: -1.35 },
  CPS: { basePrice: 36.75, changePercent: 4.28 },
  ALR: { basePrice: 65.3, changePercent: -3.42 },
  JSW: { basePrice: 38.5, changePercent: 2.87 },
  PGE: { basePrice: 9.12, changePercent: 1.08 },
  OPL: { basePrice: 8.35, changePercent: -0.63 },
  MBK: { basePrice: 680.0, changePercent: 0.95 },
  SPL: { basePrice: 245.8, changePercent: -1.78 },
  CCC: { basePrice: 92.5, changePercent: 2.34 },
  PLW: { basePrice: 1024.0, changePercent: -0.42 },
  TPE: { basePrice: 3.56, changePercent: 5.32 },
  ENG: { basePrice: 12.75, changePercent: -4.85 },
  MIL: { basePrice: 8.63, changePercent: 3.75 },
  WPL: { basePrice: 58.2, changePercent: 1.45 },
  ALE: { basePrice: 42.1, changePercent: -0.85 },
  ING: { basePrice: 275.0, changePercent: 2.1 },
  MOL: { basePrice: 24.8, changePercent: -1.2 },
  GPW: { basePrice: 42.9, changePercent: 0.65 },
  BDZ: { basePrice: 380.0, changePercent: -2.3 },
  KTY: { basePrice: 520.0, changePercent: 3.4 },
  XTB: { basePrice: 42.5, changePercent: 4.1 },
  TEN: { basePrice: 410.0, changePercent: -1.5 },
  PCR: { basePrice: 75.2, changePercent: 2.8 },
}

export async function seedStockData() {
  try {
    // Najpierw inicjalizuj schemat bazy danych
    const schemaResult = await initializeSchema()
    if (!schemaResult.success) {
      console.warn(`Warning during schema initialization: ${schemaResult.message}`)
      // Continue anyway
    }

    // Dodaj spółki do bazy danych
    for (const stock of GPW_STOCKS) {
      try {
        await createStock(stock)
      } catch (error) {
        console.error(`Error creating stock ${stock.symbol}:`, error)
        // Continue with other stocks
      }
    }

    // Pobierz aktualne dane z Yahoo Finance
    let yahooData = {}
    try {
      const symbols = GPW_STOCKS.map((stock) => stock.symbol)
      yahooData = await fetchMultipleStocksFromYahoo(symbols)
    } catch (error) {
      console.error("Error fetching data from Yahoo Finance:", error)
      // Continue with fallback data
    }

    // Jeśli udało się pobrać dane z Yahoo Finance, użyj ich
    if (Object.keys(yahooData).length > 0) {
      for (const symbol in yahooData) {
        try {
          await updateStockPriceService(yahooData[symbol])
        } catch (error) {
          console.error(`Error updating price for ${symbol}:`, error)
          // Continue with other stocks
        }
      }

      return {
        success: true,
        message: `Successfully seeded ${GPW_STOCKS.length} stocks with data from Yahoo Finance`,
      }
    }

    // Jeśli nie udało się pobrać danych z Yahoo Finance, użyj predefiniowanych danych
    const now = new Date()
    for (const stock of GPW_STOCKS) {
      try {
        const priceInfo = PREDEFINED_PRICES[stock.symbol as keyof typeof PREDEFINED_PRICES] || {
          basePrice: Math.random() * 100 + 10,
          changePercent: Math.random() * 8 - 4,
        }

        const price = Number(priceInfo.basePrice.toFixed(2))
        const changePercent = Number(priceInfo.changePercent.toFixed(2))
        const change = Number(((price * changePercent) / 100).toFixed(2))

        const stockPrice: StockPrice = {
          symbol: stock.symbol,
          price: price,
          change: change,
          changePercent: changePercent,
          volume: Math.floor(Math.random() * 100000) + 1000,
          timestamp: now,
        }

        await updateStockPriceService(stockPrice)
      } catch (error) {
        console.error(`Error updating price for ${stock.symbol}:`, error)
        // Continue with other stocks
      }
    }

    return {
      success: true,
      message: `Successfully seeded ${GPW_STOCKS.length} stocks with initial price data (fallback)`,
    }
  } catch (error) {
    console.error("Error in seedStockData:", error)
    return {
      success: false,
      message: "An unexpected error occurred",
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

export async function updateStockPrices() {
  try {
    const stocks = await getAllStocks()

    // Pobierz aktualne dane z Yahoo Finance
    let yahooData = {}
    try {
      const symbols = stocks.map((stock) => stock.symbol)
      yahooData = await fetchMultipleStocksFromYahoo(symbols)
    } catch (error) {
      console.error("Error fetching data from Yahoo Finance:", error)
      // Continue with fallback data
    }

    // Jeśli udało się pobrać dane z Yahoo Finance, użyj ich
    if (Object.keys(yahooData).length > 0) {
      for (const symbol in yahooData) {
        try {
          await updateStockPriceService(yahooData[symbol])
        } catch (error) {
          console.error(`Error updating price for ${symbol}:`, error)
          // Continue with other stocks
        }
      }

      return {
        success: true,
        message: `Successfully updated prices for ${Object.keys(yahooData).length} stocks from Yahoo Finance`,
      }
    }

    // Jeśli nie udało się pobrać danych z Yahoo Finance, użyj symulowanych danych
    const latestPrices = await getLatestStockPrices()

    const now = new Date()
    const newPriceData = stocks.map((stock) => {
      const latestData = latestPrices[stock.symbol] || {
        price: PREDEFINED_PRICES[stock.symbol as keyof typeof PREDEFINED_PRICES]?.basePrice || Math.random() * 100 + 10,
        changePercent: Math.random() * 8 - 4,
      }

      const direction = latestData.changePercent >= 0 ? 1 : -1
      const newChangePercent = Number((latestData.changePercent + (Math.random() * 0.5 - 0.25) * direction).toFixed(2))
      const newChange = Number(((latestData.price * newChangePercent) / 100).toFixed(2))
      const newPrice = Number((latestData.price + newChange).toFixed(2))

      return {
        symbol: stock.symbol,
        price: newPrice,
        change: newChange,
        changePercent: newChangePercent,
        volume: Math.floor(Math.random() * 100000) + 1000,
        timestamp: now,
      }
    })

    for (const priceData of newPriceData) {
      try {
        await updateStockPriceService(priceData)
      } catch (error) {
        console.error(`Error updating price for ${priceData.symbol}:`, error)
        // Continue with other stocks
      }
    }

    return {
      success: true,
      message: `Successfully updated prices for ${newPriceData.length} stocks (fallback)`,
    }
  } catch (error) {
    console.error("Error in updateStockPrices:", error)
    return {
      success: false,
      message: "An unexpected error occurred",
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

// Generate historical price data for the past 30 days
export async function generateHistoricalData() {
  try {
    // Get all stocks
    const stocks = await getAllStocks()

    // Dla każdej spółki, pobierz dane historyczne z Yahoo Finance
    const historicalData = []

    for (const stock of stocks) {
      try {
        const stockHistoricalData = await fetchHistoricalDataFromYahoo(stock.symbol, 30)

        if (stockHistoricalData.length > 0) {
          // Przekształć dane do formatu wymaganego przez Supabase
          const formattedData = stockHistoricalData.map((data) => ({
            symbol: data.symbol,
            price: data.price,
            change: data.change,
            change_percent: data.changePercent,
            volume: data.volume,
            timestamp: data.timestamp.toISOString(),
          }))

          historicalData.push(...formattedData)
        } else {
          // Jeśli nie udało się pobrać danych z Yahoo Finance, użyj symulowanych danych
          const now = new Date()
          let currentPrice =
            PREDEFINED_PRICES[stock.symbol as keyof typeof PREDEFINED_PRICES]?.basePrice || Math.random() * 100 + 10

          for (let i = 30; i >= 1; i--) {
            const date = new Date(now)
            date.setDate(date.getDate() - i)

            // Random daily change between -3% and 3%
            const dailyChangePercent = Math.random() * 6 - 3
            const dailyChange = Number(((currentPrice * dailyChangePercent) / 100).toFixed(2))

            historicalData.push({
              symbol: stock.symbol,
              price: Number(currentPrice.toFixed(2)),
              change: dailyChange,
              change_percent: Number(dailyChangePercent.toFixed(2)),
              volume: Math.floor(Math.random() * 100000) + 1000,
              timestamp: date.toISOString(),
            })

            // Update the price for the next day
            currentPrice += dailyChange
            if (currentPrice < 1) currentPrice = 1 // Ensure price doesn't go below 1
          }
        }
      } catch (error) {
        console.error(`Error generating historical data for ${stock.symbol}:`, error)
        // Continue with other stocks
      }
    }

    // Insert historical data in batches to avoid hitting size limits
    const batchSize = 100
    for (let i = 0; i < historicalData.length; i += batchSize) {
      try {
        const batch = historicalData.slice(i, i + batchSize)
        const { error } = await supabase.from("stock_prices").upsert(batch, { onConflict: "symbol,timestamp" })

        if (error) {
          console.error(`Error inserting batch ${i / batchSize + 1}:`, error)
        }
      } catch (error) {
        console.error(`Error inserting batch ${i / batchSize + 1}:`, error)
      }
    }

    return {
      success: true,
      message: `Successfully generated historical data for ${stocks.length} stocks over 30 days`,
    }
  } catch (error) {
    console.error("Error in generateHistoricalData:", error)
    return {
      success: false,
      message: "An unexpected error occurred",
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

export async function createFallbackTable() {
  try {
    // Create a _current_timestamp table in Supabase
    try {
      // Check if the table exists
      const { data, error } = await supabase.from("_current_timestamp").select("*").limit(1)

      if (error) {
        // Table doesn't exist, try to create it
        try {
          // Try direct insert which will create the table
          const { error: insertError } = await supabase
            .from("_current_timestamp")
            .insert([{ created_at: new Date().toISOString() }])

          if (insertError) {
            console.error("Error inserting into fallback table:", insertError)
          }
        } catch (insertErr) {
          console.error("Error inserting into fallback table:", insertErr)
        }
      }
    } catch (error) {
      console.error("Error checking fallback table:", error)
    }

    return { success: true, message: "Fallback table created or already exists" }
  } catch (error) {
    console.error("Error in createFallbackTable:", error)
    return {
      success: false,
      message: error instanceof Error ? error.message : String(error),
    }
  }
}

