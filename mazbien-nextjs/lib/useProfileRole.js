"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@/lib/supabaseClient";

export function useProfileRole(userId) {
  const [role, setRole] = useState("");

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase || !userId) {
      setRole("");
      return undefined;
    }
    let active = true;
    supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setRole(data?.role || "client");
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return role;
}
