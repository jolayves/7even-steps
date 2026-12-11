"use client";

import { useEffect } from "react";

/**
 * Catches Supabase's default sign-in link (it returns with "#access_token=…" or "#error=…"),
 * clears the token from the address bar, and hands it to the server as a POST so it never sits
 * in history or logs.
 */
export function AuthFragment() {
  useEffect(() => {
    const h = window.location.hash;
    if (!h || h.length < 2) return;
    const p = new URLSearchParams(h.slice(1));
    const token = p.get("access_token");
    const err = p.get("error_code") || p.get("error");
    if (!token && !err) return;
    const path = window.location.pathname;
    history.replaceState(null, "", path + window.location.search);
    const wantsCrm = path.startsWith("/crm") || path.startsWith("/login");
    if (!token) {
      window.location.replace(`${wantsCrm ? "/login" : "/portal"}?link=expired`);
      return;
    }
    const f = document.createElement("form");
    f.method = "POST";
    f.action = "/api/auth/session";
    for (const [k, v] of [["access_token", token], ["next", path]]) {
      const i = document.createElement("input");
      i.type = "hidden";
      i.name = k;
      i.value = v;
      f.appendChild(i);
    }
    document.body.appendChild(f);
    f.submit();
  }, []);
  return null;
}
