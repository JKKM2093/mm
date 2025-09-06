import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

function createMockSupabase() {
  const resultOk = { data: [], error: null }

  const makeChainable = (final: any = { data: null, error: null }) => {
    const p: any = Promise.resolve(final)
    p.eq = () => p
    return p
  }

  const tableBuilder = {
    select: () => ({
      limit: () => Promise.resolve(resultOk),
    }),
    insert: () => Promise.resolve(resultOk),
    upsert: () => Promise.resolve(resultOk),
    delete: () => makeChainable(),
  }

  const mock: any = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: (_event: any, _cb: any) => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
    },
    from: (_table: string) => ({ ...tableBuilder }),
  }

  return mock
}

// Create a single supabase client for interacting with your database (fallback to mock if envs missing)
export const supabase = supabaseUrl && supabaseAnonKey ? createClient(supabaseUrl, supabaseAnonKey) : createMockSupabase()

