import { createBrowserClient } from "@supabase/ssr";

const rawUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || "")
  .trim()
  .replace(/^["']|["']$/g, "");
const supabaseUrl = rawUrl.startsWith("http")
  ? rawUrl
  : "https://pqsgllbszrjokdwhldvg.supabase.co";

const supabaseKey =
  (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  )
    .trim()
    .replace(/^["']|["']$/g, "") ||
  "sb_publishable_a2dNU6pCPCiXpioJEVrvBQ_U4_d5dlj";

export const supabase = createBrowserClient(supabaseUrl, supabaseKey);
