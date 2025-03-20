"use client"

import { useEffect, useRef, useState } from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"

interface TradingViewEmbedProps {
  symbol: string
  height?: number
  width?: string
  theme?: "light" | "dark"
  showSymbolLogo?: boolean
}

export function TradingViewEmbed({
  symbol,
  height = 400,
  width = "100%",
  theme = "light",
  showSymbolLogo = true,
}: TradingViewEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [symbolToUse, setSymbolToUse] = useState<string>("")

  useEffect(() => {
    // Try different symbol formats for problematic stocks
    let formattedSymbol = `GPW:${symbol}`

    // Special handling for problematic stocks
    if (symbol === "PKO" || symbol === "PZU" || symbol === "CDR") {
      // For these stocks, we'll try a different format
      formattedSymbol = `WSE:${symbol}`
    }

    setSymbolToUse(formattedSymbol)

    // Set loading to false after a delay to allow iframe to load
    const timer = setTimeout(() => {
      setIsLoading(false)
    }, 1500)

    return () => clearTimeout(timer)
  }, [symbol])

  const [hasError, setHasError] = useState(false)

  // Create direct TradingView embed URL
  const embedUrl = `https://www.tradingview.com/widgetembed/?frameElementId=tradingview_${symbol.toLowerCase()}&symbol=${symbolToUse}&interval=D&hidesidetoolbar=0&symboledit=1&saveimage=1&toolbarbg=f1f3f6&studies=%5B%5D&theme=${theme}&style=1&timezone=exchange&withdateranges=1&showpopupbutton=1&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&showpopupbutton=1&locale=pl&utm_source=&utm_medium=widget&utm_campaign=chart&utm_term=${symbolToUse}`

  return (
    <div className="w-full relative" style={{ height: `${height}px` }}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background">
          <Skeleton className="w-full h-full" />
        </div>
      )}
      {hasError ? (
        <div className="absolute inset-0 flex items-center justify-center bg-background">
          <div className="text-center p-4">
            <p className="text-red-500 mb-2">Failed to load chart</p>
            <Button size="sm" onClick={() => setHasError(false)}>
              Retry
            </Button>
          </div>
        </div>
      ) : (
        <iframe
          id={`tradingview_${symbol.toLowerCase()}`}
          src={embedUrl}
          style={{ width, height: `${height}px` }}
          frameBorder="0"
          allowTransparency={true}
          scrolling="no"
          allowFullScreen={true}
          onLoad={() => setIsLoading(false)}
          onError={() => setHasError(true)}
        ></iframe>
      )}
    </div>
  )
}

