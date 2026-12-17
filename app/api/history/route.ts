import { NextResponse } from "next/server";
import { listRecent } from "@/lib/history";

export async function GET() {
  const items = await listRecent();
  return NextResponse.json({ items, enabled: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) });
}
