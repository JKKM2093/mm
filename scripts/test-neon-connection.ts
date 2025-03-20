import { db } from "../lib/db"
import { sql } from "@vercel/postgres"

async function testNeonConnection() {
  try {
    const result = await db.execute(sql`SELECT NOW()`)
    console.log("Successfully connected to Neon database")
    console.log("Current timestamp:", result.rows[0].now)
  } catch (error) {
    console.error("Failed to connect to Neon database:", error)
  }
}

testNeonConnection()

