import { pgTable, serial, varchar, decimal, timestamp, integer } from "drizzle-orm/pg-core"

// Define the stocks table
export const stocks = pgTable("stocks", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 10 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull(),
  sector: varchar("sector", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
})

// Define the stock_prices table
export const stockPrices = pgTable("stock_prices", {
  id: serial("id").primaryKey(),
  stockId: integer("stock_id").references(() => stocks.id),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  change: decimal("change", { precision: 10, scale: 2 }),
  changePercent: decimal("change_percent", { precision: 10, scale: 2 }),
  volume: integer("volume"),
  timestamp: timestamp("timestamp").defaultNow(),
})

// Define the fallback timestamp table
export const currentTimestamp = pgTable("_current_timestamp", {
  id: serial("id").primaryKey(),
  createdAt: timestamp("created_at").defaultNow(),
})

