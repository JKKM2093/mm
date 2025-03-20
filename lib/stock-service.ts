import { db } from "./db"
import { stocks, stockPrices } from "./schema"
import { eq, desc, sql } from "drizzle-orm"

export interface StockData {
  symbol: string
  price: number
  change: number
  changePercent: number
  lastUpdated: Date
  name?: string
  sector?: string
}

export interface StockPrice {
  symbol: string
  price: number
  change: number
  changePercent: number
  volume?: number
  timestamp: Date
}

// Funkcja pomocnicza do sprawdzania czy tabela istnieje
async function tableExists(tableName: string) {
  try {
    const result = await db.execute(sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public'
        AND table_name = ${tableName}
      );
    `)
    return result && result[0] ? result[0].exists : false
  } catch (error) {
    console.error(`Błąd podczas sprawdzania czy tabela ${tableName} istnieje:`, error)
    return false
  }
}

// Modify the handleDatabaseError function to better handle JSON parsing errors
const handleDatabaseError = (error: any, operation: string) => {
  console.error(`Błąd podczas ${operation}:`, error)

  // Check if it's a JSON parsing error
  if (error && error.message && error.message.includes("Unexpected token")) {
    // If it's a "Too Many Requests" error, provide a more specific message
    if (error.message.includes("Too Many R")) {
      throw new Error(`Limit zapytań do Yahoo Finance przekroczony. Spróbuj ponownie później.`)
    } else {
      throw new Error(`Błąd parsowania JSON: ${error.message}`)
    }
  }

  // Sprawdź czy to błąd związany z brakiem tabeli
  if (error && error.message && (error.message.includes("relation") || error.message.includes("does not exist"))) {
    throw new Error(`Tabela nie istnieje. Uruchom inicjalizację schematu bazy danych: ${error.message}`)
  }

  // Sprawdź czy to błąd połączenia
  if (
    error &&
    error.message &&
    (error.message.includes("connection") || error.message.includes("connect") || error.message.includes("URL"))
  ) {
    throw new Error(`Błąd połączenia z bazą danych: ${error.message}`)
  }

  throw error
}

// Create a new stock
export async function createStock(stock: { symbol: string; name: string; sector?: string }) {
  try {
    const result = await db.insert(stocks).values(stock).returning()
    return Array.isArray(result) ? result : [stock]
  } catch (error) {
    console.error("Error in createStock:", error)
    return [stock] // Return the input stock as a fallback
  }
}

// Example of how to use the db instance:
export async function getAllStocks() {
  try {
    const result = await db.select().from(stocks).orderBy(stocks.symbol)
    return Array.isArray(result) ? result : []
  } catch (error) {
    // Jeśli tabela nie istnieje, zwróć pustą tablicę
    if (error && error.message && (error.message.includes("relation") || error.message.includes("does not exist"))) {
      console.warn("Tabela stocks nie istnieje. Zwracam pustą tablicę.")
    } else {
      console.error("Error in getAllStocks:", error)
    }
    return [] // Always return an array even on error
  }
}

// Update a stock
export async function updateStock(symbol: string, data: Partial<{ name: string; sector: string }>) {
  try {
    const result = await db.update(stocks).set(data).where(eq(stocks.symbol, symbol)).returning()
    return Array.isArray(result) ? result : [{ symbol, ...data }]
  } catch (error) {
    console.error("Error in updateStock:", error)
    return [{ symbol, ...data }] // Return the input data as a fallback
  }
}

// Delete a stock
export async function deleteStock(symbol: string) {
  try {
    const result = await db.delete(stocks).where(eq(stocks.symbol, symbol)).returning()
    return Array.isArray(result) ? result : []
  } catch (error) {
    console.error("Error in deleteStock:", error)
    return [] // Return empty array as fallback
  }
}

// Get latest stock prices - POPRAWIONA FUNKCJA
export async function getLatestStockPrices(): Promise<Record<string, StockData>> {
  try {
    // Najpierw pobieramy wszystkie akcje
    const allStocks = await getAllStocks() // This now always returns an array

    // Dla każdej akcji pobieramy najnowszą cenę
    const result: Record<string, StockData> = {}

    if (!allStocks || allStocks.length === 0) {
      console.log("No stocks found, returning empty result")
      return result
    }

    for (const stock of allStocks) {
      if (!stock || !stock.symbol) {
        console.warn("Invalid stock object:", stock)
        continue
      }

      try {
        // Pobierz najnowszą cenę dla danej akcji
        let latestPrice = []
        try {
          latestPrice = await db
            .select()
            .from(stockPrices)
            .where(eq(stockPrices.stockId, stock.id))
            .orderBy(desc(stockPrices.timestamp))
            .limit(1)
        } catch (queryError) {
          console.error(`Error querying latest price for ${stock.symbol}:`, queryError)
        }

        if (latestPrice && latestPrice.length > 0) {
          result[stock.symbol] = {
            symbol: stock.symbol,
            name: stock.name || "",
            sector: stock.sector || "",
            price: Number(latestPrice[0].price) || 0,
            change: Number(latestPrice[0].change) || 0,
            changePercent: Number(latestPrice[0].changePercent) || 0,
            lastUpdated: latestPrice[0].timestamp || new Date(),
          }
        }
      } catch (innerError) {
        console.error(`Błąd podczas pobierania ceny dla ${stock.symbol}:`, innerError)
        // Continue with other stocks even if one fails
      }
    }

    return result
  } catch (error) {
    console.error("Błąd podczas pobierania najnowszych cen:", error)

    // Zwróć pusty obiekt w przypadku błędu, aby aplikacja mogła kontynuować działanie
    return {}
  }
}

// Add or update stock price
export async function updateStockPrice(stockPrice: StockPrice) {
  try {
    if (!stockPrice || !stockPrice.symbol) {
      console.error("Invalid stock price object:", stockPrice)
      return []
    }

    let stock = []
    try {
      stock = await db.select().from(stocks).where(eq(stocks.symbol, stockPrice.symbol)).limit(1)
    } catch (queryError) {
      console.error(`Error querying stock for ${stockPrice.symbol}:`, queryError)
    }

    if (!stock || stock.length === 0) {
      console.warn(`Stock with symbol ${stockPrice.symbol} not found, creating it`)

      // Create the stock if it doesn't exist
      try {
        const newStock = await createStock({
          symbol: stockPrice.symbol,
          name: stockPrice.symbol,
          sector: "Unknown",
        })

        if (newStock && newStock.length > 0) {
          stock = newStock
        }
      } catch (createError) {
        console.error(`Error creating stock for ${stockPrice.symbol}:`, createError)
        return []
      }
    }

    if (!stock || stock.length === 0) {
      console.error(`Failed to find or create stock for ${stockPrice.symbol}`)
      return []
    }

    try {
      const result = await db
        .insert(stockPrices)
        .values({
          stockId: stock[0].id,
          price: stockPrice.price,
          change: stockPrice.change,
          changePercent: stockPrice.changePercent,
          volume: stockPrice.volume,
          timestamp: stockPrice.timestamp,
        })
        .returning()

      return Array.isArray(result) ? result : []
    } catch (insertError) {
      console.error(`Error inserting price for ${stockPrice.symbol}:`, insertError)
      return []
    }
  } catch (error) {
    console.error(`Error in updateStockPrice for ${stockPrice?.symbol}:`, error)
    return []
  }
}

