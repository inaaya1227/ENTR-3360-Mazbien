"use client";

import { createClient } from "@supabase/supabase-js";
import { markPasswordRecovery, urlLooksLikeRecovery } from "./passwordRecovery";

let client;

export function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  if (!client) {
    if (typeof window !== "undefined" && urlLooksLikeRecovery(window.location.href)) {
      markPasswordRecovery();
    }
    client = createClient(url, anonKey);
    if (typeof window !== "undefined") {
      client.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") markPasswordRecovery();
      });
    }
  }

  return client;
}

export function isSupabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}
