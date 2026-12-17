import { trySupabase } from "./supabase";

export type Recent = { query: string; symbol: string; name: string; created_at: string };

export async function saveAnalysis(row: { query: string; symbol: string; name: string; asOf: string; price: number; currency: string; coverage: number }) {
  const db = trySupabase();
  if (!db) return false;
  const { error } = await db.from("analyses").insert({
    query: row.query,
    symbol: row.symbol,
    name: row.name,
    as_of: row.asOf,
    price: row.price,
    currency: row.currency,
    coverage: row.coverage,
  });
  if (error) {
    console.error("analyses insert", error.message);
    return false;
  }
  return true;
}

export async function listRecent(limit = 8): Promise<Recent[]> {
  const db = trySupabase();
  if (!db) return [];
  const { data, error } = await db.from("analyses").select("query, symbol, name, created_at").order("created_at", { ascending: false }).limit(limit);
  if (error || !data) return [];
  const seen = new Set<string>();
  return data.filter((row) => {
    if (seen.has(row.symbol)) return false;
    seen.add(row.symbol);
    return true;
  });
}
