// Synergy Supabase Auth & Guest Session Bridge (Static GitHub Pages Ready)
// - Never stores passwords locally (removes any legacy prototype localStorage keys).
// - Keep guest access available when authentication is unavailable.
// - Guests always retain 100% access to Landing and Workspace without signing in.
(function () {
  const LEGACY_ACCOUNTS_KEY = "syn-local-accounts-1";
  const LEGACY_SESSION_KEY = "syn-user-session-1";
  const DRAFT_KEY = "syn-scenario-draft-1";
  const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";

  // Immediately purge any legacy local password/session storage from earlier prototypes
  try {
    localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
    localStorage.removeItem(LEGACY_SESSION_KEY);
  } catch {}

  const cfg = window.SYNERGY_AUTH_CONFIG || {
    isSupabaseConfigured: false,
    isTurnstileConfigured: false,
    showGoogleOAuth: false,
    showMicrosoftOAuth: false
  };

  let clientPromise = null;
  let activeSession = null;

  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try {
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function getDraft() {
    return readJson(DRAFT_KEY, null);
  }

  function captureDraftFromLanding() {
    const campusBtn = document.querySelector("[data-campus][aria-pressed='true'], [data-rail-campus][aria-pressed='true']");
    const modeBtn = document.querySelector("[data-mode][aria-pressed='true']");
    const countEl = document.getElementById("count");
    const resultEl = document.getElementById("note-result");
    const campus = (campusBtn && (campusBtn.dataset.campus || campusBtn.dataset.railCampus)) || "vku";
    const draft = {
      campus,
      mode: (modeBtn && modeBtn.dataset.mode) || "lighting",
      count: countEl ? Number(countEl.value) : 100,
      summary: resultEl ? resultEl.textContent.trim() : "",
      savedAt: new Date().toISOString()
    };
    writeJson(DRAFT_KEY, draft);
    return draft;
  }

  function loadSupabaseSdk() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return Promise.resolve(window.supabase);
    }
    return new Promise((resolve, reject) => {
      const existing = document.querySelector("script[data-synergy-supabase]");
      if (existing) {
        existing.addEventListener("load", () => resolve(window.supabase));
        existing.addEventListener("error", () => reject(new Error("SUPABASE_SDK_LOAD_FAILED")));
        return;
      }
      const s = document.createElement("script");
      s.src = SUPABASE_CDN;
      s.async = true;
      s.crossOrigin = "anonymous";
      s.setAttribute("data-synergy-supabase", "true");
      s.onload = () => {
        if (window.supabase && typeof window.supabase.createClient === "function") {
          resolve(window.supabase);
        } else {
          reject(new Error("SUPABASE_SDK_INVALID"));
        }
      };
      s.onerror = () => reject(new Error("SUPABASE_SDK_LOAD_FAILED"));
      document.head.appendChild(s);
    });
  }

  async function getClient() {
    if (!cfg.isSupabaseConfigured) return null;
    if (!clientPromise) {
      clientPromise = loadSupabaseSdk().then((sdk) =>
        sdk.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
            flowType: "pkce",
            storageKey: "synergy-sb-auth-token"
          }
        })
      ).catch((err) => {
        clientPromise = null;
        throw err;
      });
    }
    return clientPromise;
  }

  async function refreshSession() {
    if (!cfg.isSupabaseConfigured) {
      activeSession = null;
      syncAuthTriggers();
      return null;
    }
    try {
      const client = await getClient();
      const { data } = await client.auth.getSession();
      activeSession = data?.session || null;
    } catch {
      activeSession = null;
    }
    syncAuthTriggers();
    return activeSession;
  }

  async function signOut() {
    closeAccountMenu();
    if (cfg.isSupabaseConfigured) {
      try {
        const client = await getClient();
        await client.auth.signOut();
      } catch {}
    }
    activeSession = null;
    syncAuthTriggers();
  }

  function closeAccountMenu() {
    document.getElementById("syn-account-menu")?.remove();
  }

  function toggleAccountMenu(anchorEl) {
    const existing = document.getElementById("syn-account-menu");
    if (existing) {
      existing.remove();
      return;
    }
    if (!activeSession?.user) {
      if (cfg.isSupabaseConfigured) location.href = "./login.html";
      return;
    }
    const isVi = isVietnamese();
    const user = activeSession.user;
    const displayName = user.user_metadata?.full_name || user.email?.split("@")[0] || "Synergy User";
    const initial = displayName.trim().charAt(0).toUpperCase();
    const campus = getDraft()?.campus || "vku";
    const isWs = /workspace\.html/i.test(location.pathname);
    const prefix = isWs ? "" : "./workspace.html";

    const menu = document.createElement("div");
    menu.id = "syn-account-menu";
    menu.className = "syn-account-menu";
    menu.setAttribute("role", "menu");
    menu.innerHTML = `
      <div class="syn-menu-head">
        <span class="syn-avatar syn-avatar-lg" aria-hidden="true">${escapeHtml(initial)}</span>
        <div style="min-width:0">
          <strong>${escapeHtml(displayName)}</strong>
          <small>${escapeHtml(user.email || "")}</small>
          <span class="syn-role-pill">${isVi ? "Quản lý năng lượng" : "Campus Manager"}</span>
        </div>
      </div>
      <p class="syn-menu-label">${isVi ? "Lối tắt nhanh" : "Quick shortcuts"}</p>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#plan?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10h8M8 14h5"/></svg>
        <span>${isVi ? "So sánh kịch bản (#plan)" : "Scenario planner (#plan)"}</span>
      </a>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#solar?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
        <span>${isVi ? "Bản đồ 107 mái nhà" : "Solar Map (107 roofs)"}</span>
      </a>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#report?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>
        <span>${isVi ? "Báo cáo quyết định A4" : "A4 Decision Report"}</span>
      </a>
      <div class="syn-menu-sep"></div>
      <button type="button" class="syn-menu-item syn-menu-logout" role="menuitem" data-syn-logout>
        <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>
        <span>${isVi ? "Đăng xuất" : "Sign out"}</span>
      </button>
    `;
    document.body.appendChild(menu);

    const rect = anchorEl.getBoundingClientRect();
    const mw = 276;
    const left = Math.max(12, Math.min(window.innerWidth - mw - 12, rect.right - mw));
    const top =
      rect.bottom + 8 + menu.offsetHeight > window.innerHeight - 12
        ? Math.max(12, rect.top - menu.offsetHeight - 8)
        : rect.bottom + 8;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    menu.querySelector("[data-syn-logout]").addEventListener("click", () => signOut());
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeAccountMenu));
  }

  function isVietnamese() {
    try { return (globalThis.SynergyI18n?.getLang?.() || localStorage.getItem("syn-lang-1")) === "vi"; }
    catch { return false; }
  }

  function syncAuthTriggers() {
    const configured = Boolean(cfg.isSupabaseConfigured);
    const isVi = isVietnamese();

    // Strict rule: hide unconfigured auth buttons completely (no fake buttons!)
    document.querySelectorAll("[data-save-draft-auth]").forEach((el) => {
      el.hidden = !configured;
    });

    document.querySelectorAll("[data-syn-auth-btn], [data-open-auth], .foot-login-btn").forEach((el) => {

      el.hidden = false;
      if (activeSession?.user) {
        const user = activeSession.user;
        const label = user.user_metadata?.full_name || user.email || "Account";
        const initial = label.trim().charAt(0).toUpperCase();
        el.innerHTML = `<span class="syn-avatar" aria-hidden="true">${escapeHtml(initial)}</span><span>${escapeHtml(label)}</span>`;
        el.setAttribute("aria-label", isVi ? "Mở menu tài khoản" : "Open account menu");
        el.setAttribute("aria-haspopup", "menu");
        el.classList.add("syn-account-pill");
      } else {
        el.textContent = isVi ? "Đăng nhập" : "Sign in";
        el.setAttribute("aria-label", isVi ? "Đăng nhập" : "Sign in");
        el.removeAttribute("aria-haspopup");
        el.classList.remove("syn-account-pill");
      }
    });
  }

  window.addEventListener("syn-lang-change", syncAuthTriggers);

  document.addEventListener("click", (e) => {
    const menu = document.getElementById("syn-account-menu");
    if (menu && !e.target.closest("#syn-account-menu") && !e.target.closest("[data-open-auth], [data-syn-auth-btn]")) {
      closeAccountMenu();
    }
    const saveBtn = e.target.closest("[data-save-draft-auth]");
    if (saveBtn) {
      e.preventDefault();
      if (!cfg.isSupabaseConfigured) return;
      captureDraftFromLanding();
      if (activeSession?.user) {
        const target = getDraft()?.campus || "vku";
        location.href = `./workspace.html#plan?campus=${encodeURIComponent(target)}`;
      } else {
        location.href = "./login.html";
      }
      return;
    }
    const authBtn = e.target.closest("[data-open-auth], [data-syn-auth-btn]");
    if (authBtn) {
      e.preventDefault();
      if (!cfg.isSupabaseConfigured) {
        if (document.getElementById("note-result") && document.querySelector("[data-campus][aria-pressed=true]")) captureDraftFromLanding();
        const target = document.getElementById("bar") ? location.hash : document.querySelector("[data-workspace-plan]")?.hash;
        location.href = "./login.html?next=" + encodeURIComponent(target || "");
        return;
      }
      if (activeSession?.user) toggleAccountMenu(authBtn);
      else {
        if (document.getElementById("note-result")) captureDraftFromLanding();
        location.href = "./login.html";
      }
    }
  });

  document.addEventListener("DOMContentLoaded", async () => {
    syncAuthTriggers();
    // Keep the Workspace entry available in guest mode.
    const bar = document.getElementById("bar");
    const injectBarAuthBtn = () => {
      if (!bar) return;
      const slot = bar.querySelector(".bar-actions-slot");
      if (slot && !bar.querySelector("[data-syn-auth-btn]")) {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("data-syn-auth-btn", "true");
        b.className = "syn-account-pill";
        b.style.color = "#0b5a46";
        b.style.borderColor = "#9adbc0";
        b.style.background = "#f0fbf5";
        slot.appendChild(b);
        syncAuthTriggers();
      }
    };
    if (bar) {
      injectBarAuthBtn();
      new MutationObserver(injectBarAuthBtn).observe(bar, { childList: true, subtree: true });
    }

    if (!cfg.isSupabaseConfigured) return;
    try {
      const client = await getClient();
      await refreshSession();
      client.auth.onAuthStateChange((_event, session) => {
        activeSession = session || null;
        syncAuthTriggers();
      });
    } catch {
      syncAuthTriggers();
    }
  });

  window.SynergyAuth = {
    config: cfg,
    getClient,
    getSession: () => activeSession,
    refreshSession,
    signOut,
    getDraft,
    captureDraftFromLanding,
    syncAuthTriggers,
    toggleAccountMenu
  };
})();
