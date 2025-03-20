"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { RefreshCcw, Database, CheckCircle, XCircle, AlertTriangle } from "lucide-react"

export function DatabaseStatus() {
  const [isChecking, setIsChecking] = useState(false)
  const [status, setStatus] = useState<"unknown" | "connected" | "error" | "fallback">("unknown")
  const [provider, setProvider] = useState<"neon" | "supabase" | "fallback" | "unknown">("unknown")
  const [message, setMessage] = useState<string>("")
  const [serverTime, setServerTime] = useState<string>("")

  const checkConnection = async () => {
    setIsChecking(true)
    setStatus("unknown")
    setMessage("Sprawdzanie połączenia...")

    try {
      const response = await fetch("/api/check-db-connection")

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        if (data.provider === "fallback" || data.warning) {
          setStatus("fallback")
          setProvider("fallback")
          setMessage(`Używam danych zastępczych: ${data.warning || "Brak połączenia z bazą danych"}`)
        } else {
          setStatus("connected")
          setProvider(data.provider || "unknown")
          setMessage(
            `Połączono z bazą danych (${data.provider || "unknown"}). Czas serwera: ${
              data.serverTime ? new Date(data.serverTime).toLocaleString() : "N/A"
            }`,
          )
        }

        setServerTime(data.serverTime || new Date().toISOString())
      } else {
        setStatus("error")
        setProvider("unknown")
        setMessage(`Błąd połączenia: ${data.error || "Nieznany błąd"}`)
      }
    } catch (error) {
      console.error("Error checking connection:", error)
      setStatus("error")
      setProvider("unknown")
      setMessage(`Błąd podczas sprawdzania połączenia: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setIsChecking(false)
    }
  }

  // Sprawdź połączenie przy pierwszym renderowaniu
  useEffect(() => {
    checkConnection()
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Status bazy danych
        </CardTitle>
        <CardDescription>Sprawdź połączenie z bazą danych</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge
              variant={
                status === "connected"
                  ? "default"
                  : status === "error"
                    ? "destructive"
                    : status === "fallback"
                      ? "outline"
                      : "secondary"
              }
              className={
                status === "connected" ? "bg-green-500" : status === "fallback" ? "bg-amber-100 text-amber-800" : ""
              }
            >
              {status === "connected" ? (
                <CheckCircle className="h-3 w-3 mr-1" />
              ) : status === "error" ? (
                <XCircle className="h-3 w-3 mr-1" />
              ) : status === "fallback" ? (
                <AlertTriangle className="h-3 w-3 mr-1" />
              ) : null}
              {status === "connected"
                ? `Połączono (${provider})`
                : status === "error"
                  ? "Błąd"
                  : status === "fallback"
                    ? "Tryb offline"
                    : "Sprawdzanie..."}
            </Badge>
          </div>

          {status === "fallback" && (
            <div className="flex items-center mt-2 text-amber-600">
              <AlertTriangle className="h-4 w-4 mr-1" />
              <span className="text-sm">Używam danych zastępczych</span>
            </div>
          )}

          <div className="mt-2">
            <span className="text-sm">{message}</span>
          </div>

          {serverTime && (
            <div className="mt-1 text-xs text-muted-foreground">
              Ostatnia aktualizacja: {new Date(serverTime).toLocaleString()}
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter>
        <Button variant="outline" size="sm" onClick={checkConnection} disabled={isChecking} className="w-full">
          {isChecking ? (
            <>
              <RefreshCcw className="h-4 w-4 mr-2 animate-spin" />
              Sprawdzanie...
            </>
          ) : (
            <>
              <RefreshCcw className="h-4 w-4 mr-2" />
              Sprawdź połączenie
            </>
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}

