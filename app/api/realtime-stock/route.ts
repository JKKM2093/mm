import type { NextRequest } from "next/server"
import { scrapeTradingViewData } from "@/lib/tradingview-scraper"

// Funkcja pomocnicza do formatowania danych dla SSE
function formatSSE(data: any) {
  // Prawidłowy format SSE wymaga "data: " na początku i podwójnego znaku nowej linii na końcu
  return `data: ${JSON.stringify(data)}\n\n`
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const symbol = searchParams.get("symbol")

  if (!symbol) {
    return new Response(formatSSE({ error: "Symbol parameter is required" }), {
      status: 400,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*", // Dodaj nagłówek CORS
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    })
  }

  // Utwórz strumień SSE
  const stream = new ReadableStream({
    async start(controller) {
      // Funkcja do wysyłania aktualizacji
      const sendUpdate = async () => {
        try {
          // Wyślij początkowy komentarz, aby utrzymać połączenie
          controller.enqueue(`: ping\n\n`)

          const data = await scrapeTradingViewData(symbol)
          if (data) {
            controller.enqueue(formatSSE(data))
          } else {
            // Jeśli brak danych, wyślij heartbeat, aby utrzymać połączenie
            controller.enqueue(formatSSE({ type: "heartbeat", timestamp: new Date().toISOString() }))
          }
        } catch (error) {
          console.error(`Error fetching data for ${symbol}:`, error)
          // Wyślij komunikat o błędzie, ale nie zamykaj strumienia
          controller.enqueue(
            formatSSE({
              type: "error",
              message: `Failed to fetch data for ${symbol}`,
              timestamp: new Date().toISOString(),
            }),
          )
        }
      }

      // Wyślij pierwsze dane
      await sendUpdate()

      // Ustaw interwał do regularnego odświeżania (co 5 sekund)
      const intervalId = setInterval(sendUpdate, 5000)

      // Obsługa zamknięcia połączenia
      request.signal.addEventListener("abort", () => {
        clearInterval(intervalId)
        controller.close()
      })
    },
  })

  // Zwróć strumień SSE z odpowiednimi nagłówkami
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*", // Dodaj nagłówek CORS
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type",
      "X-Accel-Buffering": "no", // Zapobiega buforowaniu przez serwery proxy
    },
  })
}

