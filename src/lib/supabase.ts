import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name}이 없습니다. .env.local에 Supabase 값을 넣으세요.`);
  }
  return value;
}

let serverClient: SupabaseClient | undefined;

export function createServerClient() {
  if (serverClient) return serverClient;
  serverClient = createClient(required("NEXT_PUBLIC_SUPABASE_URL"), required("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return serverClient;
}
