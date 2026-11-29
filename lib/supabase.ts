import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const hasSupabaseConfig = Boolean(supabaseUrl && supabaseKey);

if (!hasSupabaseConfig) {
  console.error(
    "Supabase URL or key is missing; using an inactive fallback client.",
  );
}

const clientConfig =
  supabaseUrl && supabaseKey
    ? { url: supabaseUrl, key: supabaseKey }
    : {
        url: "https://missing-supabase-configuration.invalid",
        key: "missing-supabase-key",
      };

export const supabase = createBrowserClient(clientConfig.url, clientConfig.key);
