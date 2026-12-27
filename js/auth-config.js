// Synergy Frontend Auth Configuration (PUBLIC KEYS ONLY)
// SECURITY RULE: Never put Supabase `service_role` / `sb_secret_*` keys, OAuth client secrets,
// or Cloudflare Turnstile Secret Keys in frontend files. Those belong strictly in Supabase Dashboard.
(function () {
  const RAW_CONFIG = {
    // 1. Supabase project URL and publishable anon key (Settings -> API)
    supabaseUrl: "",
    supabaseAnonKey: "",

    // 2. Cloudflare Turnstile public Site Key (leave "" until Turnstile is enabled in Supabase Attack Protection)
    turnstileSiteKey: "",

    // 3. OAuth providers — set to true ONLY after configuring the provider in Supabase Auth -> Providers.
    // Unconfigured buttons remain hidden in the UI (zero fake buttons).
    enableGoogleOAuth: false,
    enableMicrosoftOAuth: false,

    // 4. Optional canonical base URL override (e.g. "https://vlqm2008.github.io/synergy").
    // When empty, Synergy derives the base path automatically from window.location.
    redirectBaseUrl: ""
  };

  function looksLikeSecretKey(key) {
    const k = String(key || "").trim();
    if (!k) return false;
    if (/^sb_secret_/i.test(k)) return true;
    // Check JWT payload role if key is a 3-part JWT
    const parts = k.split(".");
    if (parts.length === 3) {
      try {
        const json = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
        if (json && json.role === "service_role") return true;
      } catch {}
    }
    return false;
  }

  function validHttpsUrl(u) {
    const raw = String(u || "").trim();
    if (!raw || raw.includes("<") || raw.includes("your-project")) return false;
    try {
      const parsed = new URL(raw);
      return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    } catch {
      return false;
    }
  }

  const secretLeak = looksLikeSecretKey(RAW_CONFIG.supabaseAnonKey);
  if (secretLeak) {
    console.error("[Synergy Auth] Refusing to use a service_role / secret key in frontend configuration.");
  }

  const isSupabaseConfigured =
    !secretLeak &&
    validHttpsUrl(RAW_CONFIG.supabaseUrl) &&
    String(RAW_CONFIG.supabaseAnonKey || "").trim().length > 20;

  const isTurnstileConfigured =
    String(RAW_CONFIG.turnstileSiteKey || "").trim().length > 8 &&
    !String(RAW_CONFIG.turnstileSiteKey).includes("<");

  function getBaseUrl() {
    if (validHttpsUrl(RAW_CONFIG.redirectBaseUrl)) {
      return String(RAW_CONFIG.redirectBaseUrl).replace(/\/+$/, "");
    }
    const loc = window.location;
    const dir = loc.pathname.replace(/\/[^/]*$/, "");
    return `${loc.origin}${dir}`;
  }

  window.SYNERGY_AUTH_CONFIG = Object.freeze({
    ...RAW_CONFIG,
    secretLeak,
    isSupabaseConfigured,
    isTurnstileConfigured,
    showGoogleOAuth: Boolean(isSupabaseConfigured && RAW_CONFIG.enableGoogleOAuth),
    showMicrosoftOAuth: Boolean(isSupabaseConfigured && RAW_CONFIG.enableMicrosoftOAuth),
    getLoginRedirectUrl(extraQuery = "") {
      const base = `${getBaseUrl()}/login.html`;
      return extraQuery ? `${base}?${extraQuery.replace(/^\?/, "")}` : base;
    },
    getWorkspaceUrl(hash = "home?campus=vku") {
      return `${getBaseUrl()}/workspace.html#${String(hash).replace(/^#/, "")}`;
    }
  });
})();
