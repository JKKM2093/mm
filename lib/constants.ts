// Lista wszystkich akcji GPW bez sufiksu .WA
export const ALL_STOCKS = [
  "PKO",
  "PZU",
  "CDR",
  "KGH",
  "LPP",
  "PEO",
  "PKN",
  "DNP",
  "CPS",
  "ALR",
  "JSW",
  "PGE",
  "OPL",
  "MBK",
  "SPL",
  "CCC",
  "PLW",
  "TPE",
  "ENG",
  "MIL",
  "WPL",
  "ALE",
  "ING",
  "MOL",
  "GPW",
  "BDZ",
  "KTY",
  "XTB",
  "TEN",
  "PCR",
]

// Mapowanie interwałów czasowych
export const TIME_INTERVALS = [
  { value: "1d", label: "Dzień" },
  { value: "1W", label: "Tydzień" },
  { value: "1M", label: "Miesiąc" },
]

// Modele ML
export const ML_MODELS = [
  { value: "lstm", label: "LSTM (Deep Learning)" },
  { value: "prophet", label: "Prophet (Facebook)" },
  { value: "arima", label: "ARIMA (Statystyczny)" },
]

// Horyzonty predykcji
export const PREDICTION_HORIZONS = [
  { value: "7", label: "7 dni" },
  { value: "14", label: "14 dni" },
  { value: "30", label: "30 dni" },
]

