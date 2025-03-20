"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import type { StockPrice } from "@/lib/stock-service"
import { scrapeTradingViewData } from "@/lib/tradingview-scraper"

export function useRealtimeStock(symbol: string) {
  const [data, setData] = useState<StockPrice | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [usePolling, setUsePolling] = useState(false)
  const eventSourceRef = useRef<EventSource | null>(null)
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const retryCountRef = useRef(0)
  const MAX_RETRIES = 3
  const RETRY_DELAY = 3000 // 3 sekundy
  const POLLING_INTERVAL = 5000 // 5 sekund

  // Funkcja do pobierania danych
  const fetchData = useCallback(async () => {
    try {
      const fetchedData = await scrapeTradingViewData(symbol)
      if (fetchedData) {
        setData(fetchedData)
        setError(null)
      }
    } catch (err) {
      console.error(`Error fetching data for ${symbol}:`, err)
      setError(err instanceof Error ? err : new Error(String(err)))
    } finally {
      setIsLoading(false)
    }
  }, [symbol])

  // Funkcja do rozpoczęcia pollingu
  const startPolling = useCallback(() => {
    console.log(`Starting polling for ${symbol}`)
    setUsePolling(true)

    // Wyczyść istniejący interwał
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current)
    }

    // Pobierz dane natychmiast
    fetchData()

    // Ustaw interwał pollingu
    pollingIntervalRef.current = setInterval(fetchData, POLLING_INTERVAL)

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current)
        pollingIntervalRef.current = null
      }
    }
  }, [fetchData, symbol])

  // Funkcja do konfiguracji EventSource
  const setupEventSource = useCallback(() => {
    // Zamknij istniejące połączenie, jeśli istnieje
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
      eventSourceRef.current = null
    }

    try {
      console.log(`Setting up SSE connection for ${symbol}`)

      // Utwórz nowe połączenie EventSource z timestampem, aby uniknąć cachowania
      const timestamp = new Date().getTime()
      const eventSource = new EventSource(`/api/realtime-stock?symbol=${symbol}&t=${timestamp}`)
      eventSourceRef.current = eventSource

      // Obsługa przychodzących wiadomości
      eventSource.onmessage = (event) => {
        try {
          // Resetuj licznik prób po udanej wiadomości
          retryCountRef.current = 0

          const newData = JSON.parse(event.data)

          // Sprawdź czy to heartbeat
          if (newData.type === "heartbeat") {
            console.log("Received heartbeat from server")
            return
          }

          // Sprawdź czy to błąd
          if (newData.type === "error") {
            console.warn("Received error from server:", newData.message)
            return
          }

          setData(newData)
          setIsLoading(false)
          setError(null)
        } catch (err) {
          console.error("Error parsing SSE data:", err)
        }
      }

      // Obsługa otwarcia połączenia
      eventSource.onopen = () => {
        console.log(`SSE connection opened for ${symbol}`)
        // Resetuj licznik prób po udanym połączeniu
        retryCountRef.current = 0
        setError(null)
      }

      // Obsługa błędów
      eventSource.onerror = (err) => {
        console.error("SSE error:", err)

        // Zamknij błędne połączenie
        eventSource.close()
        eventSourceRef.current = null

        // Zaimplementuj logikę ponownych prób
        if (retryCountRef.current < MAX_RETRIES) {
          retryCountRef.current += 1
          console.log(`Retrying SSE connection (${retryCountRef.current}/${MAX_RETRIES}) in ${RETRY_DELAY}ms...`)

          // Wyczyść istniejący timeout
          if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current)
          }

          // Ustaw timeout do ponownej próby
          retryTimeoutRef.current = setTimeout(() => {
            setupEventSource()
          }, RETRY_DELAY)
        } else {
          // Osiągnięto maksymalną liczbę prób, przejdź do pollingu
          console.log(`Max SSE retries (${MAX_RETRIES}) reached, falling back to polling`)
          setError(new Error("Failed to establish real-time connection. Falling back to polling."))
          startPolling()
        }
      }
    } catch (err) {
      console.error("Error setting up EventSource:", err)
      setError(err instanceof Error ? err : new Error(String(err)))
      startPolling()
    }
  }, [symbol, startPolling])

  // Główny efekt do konfiguracji połączenia
  useEffect(() => {
    if (!symbol) return

    setIsLoading(true)
    setError(null)
    retryCountRef.current = 0

    // Funkcja czyszcząca
    let cleanup: (() => void) | undefined

    // Jeśli używamy pollingu, skonfiguruj polling
    if (usePolling) {
      cleanup = startPolling()
    } else {
      // W przeciwnym razie spróbuj SSE
      fetchData() // Pobierz początkowe dane
      setupEventSource() // Skonfiguruj SSE
    }

    // Funkcja czyszcząca
    return () => {
      // Wywołaj funkcję czyszczącą z pollingu, jeśli istnieje
      if (cleanup) {
        cleanup()
      }

      // Zamknij EventSource, jeśli istnieje
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
        eventSourceRef.current = null
      }

      // Wyczyść timeout ponownych prób
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
        retryTimeoutRef.current = null
      }
    }
  }, [symbol, usePolling, fetchData, setupEventSource, startPolling])

  // Funkcja do ręcznego odświeżania danych
  const refreshData = useCallback(async () => {
    return await fetchData()
  }, [fetchData])

  return {
    data,
    isLoading,
    error,
    refreshData,
    isPolling: usePolling,
  }
}

