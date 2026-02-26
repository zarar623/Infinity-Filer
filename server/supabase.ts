import { createClient } from "@supabase/supabase-js";
import { runMigrations } from "./migrate";

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export async function initializeDatabase() {
  await runMigrations();
}
