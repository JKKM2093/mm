export interface PredictionResult {
  symbol: string
  currentPrice: number
  predictedPrice: number
  predictedChange: number
  predictedChangePercent: number
  confidence: number
  timestamp: Date
  horizon: number // dni
  modelType: string
}

export interface ModelMetrics {
  accuracy: number
  mse: number // Mean Squared Error
  mae: number // Mean Absolute Error
  rmse: number // Root Mean Squared Error
}

// Funkcja do pobierania predykcji (symulacja)
export async function getPrediction(symbol: string, days = 7, modelType = "lstm"): Promise<PredictionResult> {
  // Symulacja opóźnienia sieciowego
  await new Promise((resolve) => setTimeout(resolve, 1500))

  // Pobierz aktualne dane o akcji
  // W rzeczywistej implementacji, pobieralibyśmy dane z API
  const currentPrice = 100 + Math.random() * 100 // Symulacja ceny między 100 a 200

  // Symulacja predykcji
  const randomFactor = Math.random() * 0.2 - 0.1 // -10% do +10%
  const predictedPrice = currentPrice * (1 + randomFactor)
  const predictedChange = predictedPrice - currentPrice
  const predictedChangePercent = (predictedChange / currentPrice) * 100

  return {
    symbol,
    currentPrice,
    predictedPrice,
    predictedChange,
    predictedChangePercent,
    confidence: 70 + Math.random() * 20, // 70-90%
    timestamp: new Date(),
    horizon: days,
    modelType,
  }
}

// Funkcja do pobierania metryk modelu (symulacja)
export async function getModelMetrics(modelType: string): Promise<ModelMetrics> {
  // Symulacja opóźnienia sieciowego
  await new Promise((resolve) => setTimeout(resolve, 1000))

  return {
    accuracy: 70 + Math.random() * 20, // 70-90%
    mse: Math.random() * 5,
    mae: Math.random() * 3,
    rmse: Math.random() * 4,
  }
}

// Funkcja do trenowania modelu (symulacja)
export async function trainModel(symbol: string, modelType = "lstm", daysHistory = 365): Promise<boolean> {
  // Symulacja opóźnienia trenowania
  await new Promise((resolve) => setTimeout(resolve, 3000))

  // Symulacja sukcesu trenowania (90% szans na sukces)
  return Math.random() < 0.9
}

// Funkcja do pobierania danych historycznych do wykresu (symulacja)
export async function getPredictionChartData(
  symbol: string,
  days = 7,
): Promise<{ dates: string[]; actual: number[]; predicted: number[] }> {
  // Symulacja opóźnienia sieciowego
  await new Promise((resolve) => setTimeout(resolve, 1000))

  const dates: string[] = []
  const actual: number[] = []
  const predicted: number[] = []

  // Generuj dane dla ostatnich 30 dni (historyczne)
  const now = new Date()
  let basePrice = 100 + Math.random() * 100

  for (let i = 30; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)
    dates.push(date.toISOString().split("T")[0])

    // Symulacja fluktuacji ceny
    basePrice = basePrice * (1 + Math.random() * 0.06 - 0.03) // -3% do +3%
    actual.push(Number.parseFloat(basePrice.toFixed(2)))

    // Dla dat przyszłych, nie mamy rzeczywistych danych
    if (i === 0) {
      predicted.push(Number.parseFloat(basePrice.toFixed(2)))
    }
  }

  // Generuj dane dla przyszłych dni (predykcje)
  for (let i = 1; i <= days; i++) {
    const date = new Date(now)
    date.setDate(date.getDate() + i)
    dates.push(date.toISOString().split("T")[0])

    // Dla przyszłych dat, nie mamy rzeczywistych danych
    actual.push(Number.NaN)

    // Symulacja predykcji
    basePrice = basePrice * (1 + Math.random() * 0.06 - 0.03) // -3% do +3%
    predicted.push(Number.parseFloat(basePrice.toFixed(2)))
  }

  return { dates, actual, predicted }
}

