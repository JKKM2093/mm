"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/use-toast"
import { Bell, BellOff, Plus, Trash } from "lucide-react"
import { useRealtimeStock } from "@/hooks/use-realtime-stock"

interface PriceAlertProps {
  symbol: string
}

interface Alert {
  id: string
  type: "above" | "below"
  price: number
  active: boolean
  triggered: boolean
}

export function PriceAlert({ symbol }: PriceAlertProps) {
  const { data } = useRealtimeStock(symbol)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [newAlertType, setNewAlertType] = useState<"above" | "below">("above")
  const [newAlertPrice, setNewAlertPrice] = useState<string>("")

  // Załaduj zapisane alerty z localStorage
  useEffect(() => {
    if (symbol) {
      const savedAlerts = localStorage.getItem(`price-alerts-${symbol}`)
      if (savedAlerts) {
        setAlerts(JSON.parse(savedAlerts))
      }
    }
  }, [symbol])

  // Zapisz alerty do localStorage
  useEffect(() => {
    if (symbol && alerts.length > 0) {
      localStorage.setItem(`price-alerts-${symbol}`, JSON.stringify(alerts))
    }
  }, [symbol, alerts])

  // Sprawdź alerty przy zmianie ceny
  useEffect(() => {
    if (data && data.price) {
      const currentPrice = data.price

      // Sprawdź każdy alert
      alerts.forEach((alert) => {
        if (alert.active && !alert.triggered) {
          let isTriggered = false

          if (alert.type === "above" && currentPrice >= alert.price) {
            isTriggered = true
          } else if (alert.type === "below" && currentPrice <= alert.price) {
            isTriggered = true
          }

          if (isTriggered) {
            // Oznacz alert jako wyzwolony
            setAlerts((prevAlerts) => prevAlerts.map((a) => (a.id === alert.id ? { ...a, triggered: true } : a)))

            // Pokaż powiadomienie
            toast({
              title: `Alert cenowy dla ${symbol}`,
              description: `Cena ${alert.type === "above" ? "przekroczyła" : "spadła poniżej"} ${alert.price.toFixed(2)} zł`,
              variant: "default",
            })

            // Odtwórz dźwięk powiadomienia
            const audio = new Audio("/notification.mp3")
            audio.play().catch((e) => console.error("Error playing notification sound:", e))
          }
        }
      })
    }
  }, [data, alerts, symbol])

  // Dodaj nowy alert
  const addAlert = () => {
    const price = Number.parseFloat(newAlertPrice)

    if (isNaN(price) || price <= 0) {
      toast({
        title: "Błąd",
        description: "Wprowadź poprawną cenę",
        variant: "destructive",
      })
      return
    }

    const newAlert: Alert = {
      id: Date.now().toString(),
      type: newAlertType,
      price,
      active: true,
      triggered: false,
    }

    setAlerts([...alerts, newAlert])
    setNewAlertPrice("")

    toast({
      title: "Alert dodany",
      description: `Alert zostanie wyzwolony, gdy cena ${newAlertType === "above" ? "przekroczy" : "spadnie poniżej"} ${price.toFixed(2)} zł`,
    })
  }

  // Usuń alert
  const removeAlert = (id: string) => {
    setAlerts(alerts.filter((alert) => alert.id !== id))
  }

  // Przełącz stan aktywności alertu
  const toggleAlert = (id: string) => {
    setAlerts(alerts.map((alert) => (alert.id === id ? { ...alert, active: !alert.active } : alert)))
  }

  // Resetuj wyzwolony alert
  const resetAlert = (id: string) => {
    setAlerts(alerts.map((alert) => (alert.id === id ? { ...alert, triggered: false } : alert)))
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Alerty cenowe - {symbol}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Label htmlFor="alert-type">Typ alertu</Label>
              <select
                id="alert-type"
                className="w-full p-2 border rounded-md"
                value={newAlertType}
                onChange={(e) => setNewAlertType(e.target.value as "above" | "below")}
              >
                <option value="above">Powyżej ceny</option>
                <option value="below">Poniżej ceny</option>
              </select>
            </div>
            <div className="flex-1">
              <Label htmlFor="alert-price">Cena (zł)</Label>
              <Input
                id="alert-price"
                type="number"
                step="0.01"
                min="0"
                value={newAlertPrice}
                onChange={(e) => setNewAlertPrice(e.target.value)}
                placeholder={data ? data.price.toFixed(2) : "0.00"}
              />
            </div>
            <Button onClick={addAlert}>
              <Plus className="h-4 w-4 mr-1" />
              Dodaj
            </Button>
          </div>

          {alerts.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">Brak alertów cenowych</div>
          ) : (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`flex items-center justify-between p-2 rounded-md border ${
                    alert.triggered ? "bg-muted/50" : ""
                  }`}
                >
                  <div className="flex items-center">
                    <Switch
                      checked={alert.active}
                      onCheckedChange={() => toggleAlert(alert.id)}
                      disabled={alert.triggered}
                    />
                    <span className="ml-2">
                      {alert.type === "above" ? "Powyżej" : "Poniżej"}{" "}
                      <span className="font-bold">{alert.price.toFixed(2)} zł</span>
                    </span>
                  </div>
                  <div className="flex items-center">
                    {alert.triggered ? (
                      <Button variant="outline" size="sm" onClick={() => resetAlert(alert.id)}>
                        <BellOff className="h-3 w-3 mr-1" />
                        Resetuj
                      </Button>
                    ) : alert.active ? (
                      <Bell className="h-4 w-4 text-primary mr-2" />
                    ) : (
                      <BellOff className="h-4 w-4 text-muted-foreground mr-2" />
                    )}
                    <Button variant="ghost" size="icon" onClick={() => removeAlert(alert.id)}>
                      <Trash className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

