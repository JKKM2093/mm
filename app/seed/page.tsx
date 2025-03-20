"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { seedStockData, updateStockPrices, generateHistoricalData } from "../actions"
import { RefreshCcw, Check, AlertCircle, Calendar } from "lucide-react"
import { supabase } from "@/lib/supabase"

export default function SeedPage() {
  const [isSeeding, setIsSeeding] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isGeneratingHistory, setIsGeneratingHistory] = useState(false)
  const [seedResult, setSeedResult] = useState<{ success: boolean; message: string } | null>(null)
  const [updateResult, setUpdateResult] = useState<{ success: boolean; message: string } | null>(null)
  const [historyResult, setHistoryResult] = useState<{ success: boolean; message: string } | null>(null)
  const [stockCount, setStockCount] = useState<number | null>(null)
  const [priceCount, setPriceCount] = useState<number | null>(null)

  // Check database status
  const checkDatabaseStatus = async () => {
    try {
      // Check stocks table
      const { data: stocks, error: stocksError } = await supabase.from("stocks").select("symbol")

      if (stocksError) throw stocksError
      setStockCount(stocks.length)

      // Check stock_prices table
      const { data: prices, error: pricesError } = await supabase.from("stock_prices").select("id")

      if (pricesError) throw pricesError
      setPriceCount(prices.length)
    } catch (error) {
      console.error("Error checking database status:", error)
    }
  }

  // Run the check on component mount
  useEffect(() => {
    checkDatabaseStatus()
  }, [])

  // Seed the database
  const handleSeed = async () => {
    setIsSeeding(true)
    setSeedResult(null)

    try {
      const result = await seedStockData()
      setSeedResult(result)

      // Refresh counts
      await checkDatabaseStatus()
    } catch (error) {
      console.error("Error seeding database:", error)
      setSeedResult({
        success: false,
        message: "An unexpected error occurred while seeding the database.",
      })
    } finally {
      setIsSeeding(false)
    }
  }

  // Update stock prices
  const handleUpdate = async () => {
    setIsUpdating(true)
    setUpdateResult(null)

    try {
      const result = await updateStockPrices()
      setUpdateResult(result)

      // Refresh counts
      await checkDatabaseStatus()
    } catch (error) {
      console.error("Error updating prices:", error)
      setUpdateResult({
        success: false,
        message: "An unexpected error occurred while updating stock prices.",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  // Generate historical data
  const handleGenerateHistory = async () => {
    setIsGeneratingHistory(true)
    setHistoryResult(null)

    try {
      const result = await generateHistoricalData()
      setHistoryResult(result)

      // Refresh counts
      await checkDatabaseStatus()
    } catch (error) {
      console.error("Error generating historical data:", error)
      setHistoryResult({
        success: false,
        message: "An unexpected error occurred while generating historical data.",
      })
    } finally {
      setIsGeneratingHistory(false)
    }
  }

  return (
    <div className="container mx-auto py-10">
      <h1 className="text-3xl font-bold mb-8 text-center">Warsaw Stock Exchange Data Seeder</h1>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Database Status */}
        <Card>
          <CardHeader>
            <CardTitle>Database Status</CardTitle>
            <CardDescription>Current state of your Supabase database</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="font-medium">Stocks:</span>
                <span className="font-mono">{stockCount !== null ? stockCount : "Loading..."}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium">Price Records:</span>
                <span className="font-mono">{priceCount !== null ? priceCount : "Loading..."}</span>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" className="w-full" onClick={checkDatabaseStatus}>
              Refresh Status
            </Button>
          </CardFooter>
        </Card>

        {/* Seed Data */}
        <Card>
          <CardHeader>
            <CardTitle>Seed Database</CardTitle>
            <CardDescription>Populate the database with initial stock data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              This will seed your database with stock data for the Warsaw Stock Exchange. It includes basic information
              for 30 major GPW stocks and their initial prices.
            </p>

            {seedResult && (
              <div
                className={`p-3 rounded-md ${seedResult.success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
              >
                <div className="flex items-center">
                  {seedResult.success ? <Check className="h-5 w-5 mr-2" /> : <AlertCircle className="h-5 w-5 mr-2" />}
                  <p>{seedResult.message}</p>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button className="w-full" onClick={handleSeed} disabled={isSeeding}>
              {isSeeding ? (
                <>
                  <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                  Seeding...
                </>
              ) : (
                "Seed Database"
              )}
            </Button>

            <Button variant="outline" className="w-full" onClick={handleUpdate} disabled={isUpdating}>
              {isUpdating ? (
                <>
                  <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Prices"
              )}
            </Button>
          </CardFooter>
        </Card>
      </div>

      {/* Historical Data */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Generate Historical Data</CardTitle>
          <CardDescription>Create 30 days of historical price data for all stocks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p>
            This will generate 30 days of historical price data for all stocks in the database. This is useful for
            testing charts and historical analysis features.
          </p>

          <div className="flex items-center p-3 bg-yellow-50 text-yellow-800 rounded-md">
            <AlertCircle className="h-5 w-5 mr-2" />
            <p>This process may take some time to complete. Please be patient.</p>
          </div>

          {historyResult && (
            <div
              className={`p-3 rounded-md ${historyResult.success ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}
            >
              <div className="flex items-center">
                {historyResult.success ? <Check className="h-5 w-5 mr-2" /> : <AlertCircle className="h-5 w-5 mr-2" />}
                <p>{historyResult.message}</p>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button
            className="w-full"
            variant="secondary"
            onClick={handleGenerateHistory}
            disabled={isGeneratingHistory || stockCount === 0}
          >
            {isGeneratingHistory ? (
              <>
                <RefreshCcw className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Calendar className="mr-2 h-4 w-4" />
                Generate Historical Data
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <div className="mt-8 text-center">
        <p className="text-muted-foreground">
          After seeding, you can return to the{" "}
          <a href="/" className="text-primary hover:underline">
            main dashboard
          </a>{" "}
          to view the data.
        </p>
      </div>
    </div>
  )
}

