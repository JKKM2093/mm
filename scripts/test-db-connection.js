const { sql } = require("../lib/db")

async function testDatabaseConnection() {
  try {
    console.log("Testowanie połączenia z bazą danych...")

    // Próba wykonania prostego zapytania
    const result = await sql`SELECT NOW() as current_time`

    console.log("Połączenie z bazą danych działa poprawnie!")
    console.log("Aktualny czas z bazy danych:", result[0].current_time)

    return true
  } catch (error) {
    console.error("Błąd podczas testowania połączenia z bazą danych:", error)
    return false
  }
}

// Uruchom test
testDatabaseConnection()
  .then((success) => {
    if (success) {
      console.log("Test zakończony sukcesem")
      process.exit(0)
    } else {
      console.error("Test zakończony niepowodzeniem")
      process.exit(1)
    }
  })
  .catch((error) => {
    console.error("Nieoczekiwany błąd:", error)
    process.exit(1)
  })

