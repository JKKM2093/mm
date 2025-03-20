import { NextResponse } from "next/server"

// Simple in-memory cache
const cache: Record<string, { data: any; timestamp: number }> = {}
const CACHE_DURATION = 30 * 60 * 1000 // 30 minutes

// Rate limiting
const REQUESTS_PER_MINUTE = 3
const requestTimestamps: number[] = []

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const searchParams = url.searchParams
    const symbol = searchParams.get("symbol")
    const period1 = searchParams.get("period1")
    const period2 = searchParams.get("period2")
    const interval = searchParams.get("interval") || "1d"

    if (!symbol) {
      return NextResponse.json({ error: "Symbol parameter is required" }, { status: 400 })
    }

    // Create a cache key
    const cacheKey = `${symbol}-${period1 || ""}-${period2 || ""}-${interval}`

    // Check rate limiting
    const now = Date.now()
    // Remove timestamps older than 1 minute
    while (requestTimestamps.length > 0 && requestTimestamps[0] < now - 60000) {
      requestTimestamps.shift()
    }

    // Check cache first (regardless of rate limit)
    if (cache[cacheKey] && now - cache[cacheKey].timestamp < CACHE_DURATION) {
      console.log(`Returning cached data for ${symbol}`)
      return NextResponse.json(cache[cacheKey].data)
    }

    // If we've made too many requests in the last minute, return a proper error
    if (requestTimestamps.length >= REQUESTS_PER_MINUTE) {
      console.log(`Rate limit exceeded for ${symbol}, returning cached data if available or error`)

      // If we have cached data, return it even if it's expired
      const cachedKeys = Object.keys(cache)
      const matchingKey = cachedKeys.find((key) => key.startsWith(symbol))
      if (matchingKey && cache[matchingKey]) {
        console.log(`Returning expired cached data for ${symbol} due to rate limiting`)
        return NextResponse.json({
          ...cache[matchingKey].data,
          _cached: true,
          _cacheAge: Math.floor((now - cache[matchingKey].timestamp) / 1000),
        })
      }

      // No cached data available, return error
      return NextResponse.json(
        {
          error: "Rate limit exceeded. Please try again later.",
          rateLimited: true,
        },
        { status: 429 },
      )
    }

    // Add current timestamp to the list
    requestTimestamps.push(now)

    // Budujemy URL do Yahoo Finance API
    let yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=${interval}`

    // Dodajemy parametry period1 i period2 jeśli są dostępne
    if (period1 && period2) {
      yahooUrl += `&period1=${period1}&period2=${period2}`
    } else {
      yahooUrl += `&range=1d`
    }

    console.log(`Fetching data from Yahoo Finance for ${symbol}`)

    // Wykonujemy zapytanie do Yahoo Finance API
    let response
    try {
      response = await fetch(yahooUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
        cache: "no-store",
      })
    } catch (fetchError) {
      console.error(
        `Network error fetching Yahoo Finance data: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`,
      )

      // Check if we have cached data
      const cachedKeys = Object.keys(cache)
      const matchingKey = cachedKeys.find((key) => key.startsWith(symbol))
      if (matchingKey && cache[matchingKey]) {
        return NextResponse.json({
          ...cache[matchingKey].data,
          _cached: true,
          _cacheAge: Math.floor((now - cache[matchingKey].timestamp) / 1000),
          _error: "Network error, using cached data",
        })
      }

      throw new Error(`Network error: ${fetchError instanceof Error ? fetchError.message : String(fetchError)}`)
    }

    // Check if response is OK
    if (!response.ok) {
      // Try to get the error message
      let errorText = ""
      try {
        errorText = await response.text()
      } catch (e) {
        errorText = `Status: ${response.status} ${response.statusText}`
      }

      console.error(`Yahoo Finance API error: ${response.status} ${response.statusText} - ${errorText}`)

      // If we get a 429 Too Many Requests, check if we have cached data
      if (response.status === 429) {
        // If we have cached data, return it even if it's expired
        const cachedKeys = Object.keys(cache)
        const matchingKey = cachedKeys.find((key) => key.startsWith(symbol))
        if (matchingKey && cache[matchingKey]) {
          console.log(`Returning expired cached data for ${symbol} due to rate limiting`)
          return NextResponse.json({
            ...cache[matchingKey].data,
            _cached: true,
            _cacheAge: Math.floor((now - cache[matchingKey].timestamp) / 1000),
          })
        }

        return NextResponse.json(
          {
            error: "Rate limit exceeded by Yahoo Finance API",
            rateLimited: true,
          },
          { status: 429 },
        )
      }

      throw new Error(`Yahoo Finance API error: ${response.status} ${response.statusText}`)
    }

    // Try to parse as JSON
    let data
    try {
      const text = await response.text()

      // Check if the response is "Too Many Requests" before trying to parse
      if (text.includes("Too Many Requests")) {
        console.error("Yahoo Finance returned 'Too Many Requests' in the response body")

        // If we have cached data, return it even if it's expired
        const cachedKeys = Object.keys(cache)
        const matchingKey = cachedKeys.find((key) => key.startsWith(symbol))
        if (matchingKey && cache[matchingKey]) {
          console.log(`Returning expired cached data for ${symbol} due to rate limiting`)
          return NextResponse.json({
            ...cache[matchingKey].data,
            _cached: true,
            _cacheAge: Math.floor((now - cache[matchingKey].timestamp) / 1000),
          })
        }

        return NextResponse.json(
          {
            error: "Rate limit exceeded by Yahoo Finance API",
            rateLimited: true,
            message: text.substring(0, 100),
          },
          { status: 429 },
        )
      }

      try {
        data = JSON.parse(text)
      } catch (parseError) {
        console.error(
          `Failed to parse Yahoo Finance response as JSON: ${parseError instanceof Error ? parseError.message : String(parseError)}`,
        )
        throw new Error(
          `Failed to parse Yahoo Finance response as JSON: ${parseError instanceof Error ? parseError.message : String(parseError)}`,
        )
      }

      // Cache the successful response
      cache[cacheKey] = { data, timestamp: now }

      return NextResponse.json(data)
    } catch (error) {
      console.error(
        `Failed to process Yahoo Finance response: ${error instanceof Error ? error.message : String(error)}`,
      )
      throw new Error(
        `Failed to process Yahoo Finance response: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  } catch (error) {
    console.error("Error in Yahoo Finance proxy:", error)

    // Return a more detailed error message
    return NextResponse.json(
      {
        error: "Failed to fetch data from Yahoo Finance",
        details: error instanceof Error ? error.message : String(error),
        message: "Using fallback data due to Yahoo Finance API issues",
      },
      { status: 500 },
    )
  }
}

