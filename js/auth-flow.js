// Synergy 4-Stage User Flow (Unauthenticated -> Auth -> Workspace with Draft -> Account Settings)
// Runs 100% locally in browser storage for static GitHub Pages demo (no passwords leave the device).
(function () {
  const SESSION_KEY = "syn-user-session-1";
  const ACCOUNTS_KEY = "syn-local-accounts-1";
  const DRAFT_KEY = "syn-scenario-draft-1";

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

  function getSession() {
    return readJson(SESSION_KEY, null);
  }
  function getAccounts() {
    return readJson(ACCOUNTS_KEY, {});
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
      savedAt: new Date().toISOString(),
    };
    writeJson(DRAFT_KEY, draft);
    return draft;
  }

  function ensureDialog() {
    let dlg = document.getElementById("auth-dialog");
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.id = "auth-dialog";
      dlg.setAttribute("role", "dialog");
      dlg.setAttribute("aria-modal", "true");
      document.body.appendChild(dlg);
    }
    dlg.className = "syn-auth-dialog";
    return dlg;
  }

  let currentMode = "signin"; // signin | signup | reset | account
  let pendingGoWorkspace = false;

  function renderDialog() {
    const dlg = ensureDialog();
    const session = getSession();
    const draft = getDraft();

    if (session && currentMode !== "signin") currentMode = "account";
    if (!session && currentMode === "account") currentMode = "signin";

    if (currentMode === "account" && session) {
      dlg.innerHTML = `
        <div class="syn-auth-head">
          <div>
            <h2>Account settings</h2>
            <p>${escapeHtml(session.email)} · Local browser session</p>
          </div>
          <button type="button" class="syn-auth-close" aria-label="Close account dialog" data-syn-close>×</button>
        </div>
        <div class="syn-auth-body">
          <div class="syn-auth-note">Stored locally in this browser. Saved drafts stay linked to your selected campus.</div>
          <div id="syn-auth-feedback"></div>
          <form id="syn-account-form">
            <div class="syn-auth-field">
              <label for="syn-prof-name">Display name</label>
              <input id="syn-prof-name" type="text" value="${escapeHtml(session.name || "")}" required />
            </div>
            <div class="syn-auth-field">
              <label for="syn-prof-campus">Default campus</label>
              <select id="syn-prof-campus">
                <option value="vku" ${session.defaultCampus === "vku" ? "selected" : ""}>VKU · Da Nang (Vietnam)</option>
                <option value="jnu" ${session.defaultCampus === "jnu" ? "selected" : ""}>JNU Ara · Jeju</option>
                <option value="kmutnb" ${session.defaultCampus === "kmutnb" ? "selected" : ""}>KMUTNB · Bangkok</option>
              </select>
            </div>
            <div class="syn-auth-actions">
              <button type="submit" class="syn-btn-primary">Save changes</button>
              <button type="button" class="syn-btn-danger" id="syn-signout-btn">Sign out</button>
            </div>
          </form>
        </div>`;

      dlg.querySelector("#syn-account-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = dlg.querySelector("#syn-prof-name").value.trim();
        const defaultCampus = dlg.querySelector("#syn-prof-campus").value;
        if (!name) return showMsg("Please enter a display name.", true);
        const accounts = getAccounts();
        if (accounts[session.email]) {
          accounts[session.email].name = name;
          accounts[session.email].defaultCampus = defaultCampus;
          writeJson(ACCOUNTS_KEY, accounts);
        }
        writeJson(SESSION_KEY, { ...session, name, defaultCampus });
        syncAuthTriggers();
        showMsg("Settings saved.", false);
      });
      dlg.querySelector("#syn-signout-btn").addEventListener("click", () => {
        writeJson(SESSION_KEY, null);
        syncAuthTriggers();
        dlg.close();
        if (/workspace\.html/i.test(location.pathname)) {
          location.href = "./index.html#landing";
        }
      });
      dlg.querySelector("[data-syn-close]").addEventListener("click", () => dlg.close());
      return;
    }

    const titles = {
      signin: ["Sign in to Synergy", "Keep your campus draft and open Workspace"],
      signup: ["Create account", "Save scenarios locally across visits"],
      reset: ["Reset password", "Set a new local demo password"],
    };
    const [h, sub] = titles[currentMode];

    dlg.innerHTML = `
      <div class="syn-auth-head">
        <div>
          <h2>${h}</h2>
          <p>${sub}</p>
        </div>
        <button type="button" class="syn-auth-close" aria-label="Close sign in dialog" data-syn-close>×</button>
      </div>
      <div class="syn-auth-body">
        <div class="syn-auth-tabs" role="tablist" aria-label="Account options">
          <button type="button" role="tab" data-syn-tab="signin" aria-selected="${currentMode === "signin"}">Sign in</button>
          <button type="button" role="tab" data-syn-tab="signup" aria-selected="${currentMode === "signup"}">Create</button>
          <button type="button" role="tab" data-syn-tab="reset" aria-selected="${currentMode === "reset"}">Reset</button>
        </div>
        ${
          draft
            ? `<div class="syn-draft-banner"><strong>Draft ready:</strong> ${draft.campus.toUpperCase()} · ${escapeHtml(draft.mode)}${draft.summary ? " · " + escapeHtml(draft.summary) : ""}</div>`
            : ""
        }
        <p class="syn-auth-note">Local preview mode: accounts are saved only in this browser (no email is sent externally). Supabase Auth + GitHub OAuth is planned for production.</p>
        <div id="syn-auth-feedback"></div>
        <form id="syn-auth-form" novalidate>
          ${
            currentMode === "signup"
              ? `<div class="syn-auth-field">
                  <label for="syn-name">Full name</label>
                  <input id="syn-name" type="text" autocomplete="name" placeholder="e.g. Minh Nguyen" />
                </div>`
              : ""
          }
          <div class="syn-auth-field">
            <label for="syn-email">Email</label>
            <input id="syn-email" type="email" autocomplete="email" placeholder="you@vku.udn.vn" required />
          </div>
          <div class="syn-auth-field">
            <label for="syn-pass">${currentMode === "reset" ? "New password" : "Password"}</label>
            <input id="syn-pass" type="password" autocomplete="${currentMode === "signin" ? "current-password" : "new-password"}" placeholder="At least 6 characters" required />
          </div>
          <div class="syn-auth-actions">
            <button type="submit" class="syn-btn-primary">${
              currentMode === "signin" ? "Sign in and open Workspace" : currentMode === "signup" ? "Create account" : "Update password"
            }</button>
          </div>
        </form>
      </div>`;

    dlg.querySelectorAll("[data-syn-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        currentMode = btn.dataset.synTab;
        renderDialog();
      })
    );
    dlg.querySelector("[data-syn-close]").addEventListener("click", () => dlg.close());

    dlg.querySelector("#syn-auth-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = dlg.querySelector("#syn-email").value.trim().toLowerCase();
      const pass = dlg.querySelector("#syn-pass").value;
      if (!email || !email.includes("@")) return showMsg("Please enter a valid email address.", true);
      if (pass.length < 6) return showMsg("Password must be at least 6 characters.", true);

      const accounts = getAccounts();
      if (currentMode === "signup") {
        const name = (dlg.querySelector("#syn-name")?.value || "").trim() || email.split("@")[0];
        if (accounts[email]) return showMsg("This email already exists locally. Switch to Sign in.", true);
        accounts[email] = { name, password: btoa(unescape(encodeURIComponent(pass))), defaultCampus: (draft && draft.campus) || "vku" };
        writeJson(ACCOUNTS_KEY, accounts);
        writeJson(SESSION_KEY, { email, name, defaultCampus: accounts[email].defaultCampus });
        syncAuthTriggers();
        finishLogin(dlg, accounts[email].defaultCampus);
        return;
      }

      if (currentMode === "reset") {
        if (!accounts[email]) return showMsg("No local account found for that email. Create one first.", true);
        accounts[email].password = btoa(unescape(encodeURIComponent(pass)));
        writeJson(ACCOUNTS_KEY, accounts);
        currentMode = "signin";
        renderDialog();
        showMsg("Password updated locally. You can sign in now.", false);
        return;
      }

      // Sign in (auto-creates local preview account ONLY if exact match or prompts clearly)
      const acc = accounts[email];
      if (!acc) return showMsg("Account not found in this browser. Switch to Create to register.", true);
      if (acc.password !== btoa(unescape(encodeURIComponent(pass)))) {
        return showMsg("Incorrect password. Try again or use Reset.", true);
      }
      writeJson(SESSION_KEY, { email, name: acc.name, defaultCampus: acc.defaultCampus || "vku" });
      syncAuthTriggers();
      finishLogin(dlg, acc.defaultCampus || "vku");
    });
  }

  function finishLogin(dlg, fallbackCampus) {
    const draft = getDraft();
    const targetCampus = (draft && draft.campus) || fallbackCampus || "vku";
    dlg.close();
    if (pendingGoWorkspace || /index\.html$|^\/(synergy\/)?$/.test(location.pathname)) {
      location.href = `./workspace.html#plan?campus=${encodeURIComponent(targetCampus)}`;
    }
  }

  function showMsg(text, isErr) {
    const box = document.getElementById("syn-auth-feedback");
    if (!box) return;
    box.innerHTML = `<div class="${isErr ? "syn-auth-err" : "syn-auth-ok"}" role="${isErr ? "alert" : "status"}">${escapeHtml(text)}</div>`;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function openAuth(mode = "signin", goWorkspace = false, saveDraft = false) {
    if (saveDraft) captureDraftFromLanding();
    const session = getSession();
    currentMode = session ? "account" : mode;
    pendingGoWorkspace = goWorkspace;
    renderDialog();
    const dlg = ensureDialog();
    if (!dlg.open) dlg.showModal();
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
    const session = getSession();
    if (!session) return openAuth("signin", false, true);
    const campus = (getDraft()?.campus || session.defaultCampus || "vku");
    const initial = (session.name || session.email || "U").trim().charAt(0).toUpperCase();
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
          <strong>${escapeHtml(session.name || "Synergy user")}</strong>
          <small>${escapeHtml(session.email)}</small>
          <span class="syn-role-pill">Campus Manager</span>
        </div>
      </div>
      <p class="syn-menu-label">Account &amp; tools</p>
      <button type="button" class="syn-menu-item" role="menuitem" data-syn-open-settings>
        <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 14.5-4 16 0"/></svg>
        <span>Account settings</span>
      </button>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#plan?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 10h8M8 14h5"/></svg>
        <span>Saved scenario draft</span>
      </a>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#solar?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>
        <span>Solar Map (107 roofs)</span>
      </a>
      <a class="syn-menu-item" role="menuitem" href="${prefix}#report?campus=${encodeURIComponent(campus)}">
        <svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>
        <span>A4 Decision Report</span>
      </a>
      <div class="syn-menu-sep"></div>
      <button type="button" class="syn-menu-item syn-menu-logout" role="menuitem" data-syn-logout>
        <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/></svg>
        <span>Sign out</span>
      </button>
    `;
    document.body.appendChild(menu);

    const rect = anchorEl.getBoundingClientRect();
    const mw = 276;
    const left = Math.max(12, Math.min(window.innerWidth - mw - 12, rect.right - mw));
    const top = rect.bottom + 8 + menu.offsetHeight > window.innerHeight - 12
      ? Math.max(12, rect.top - menu.offsetHeight - 8)
      : rect.bottom + 8;
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;

    menu.querySelector("[data-syn-open-settings]").addEventListener("click", () => {
      closeAccountMenu();
      openAuth("account", false, false);
    });
    menu.querySelector("[data-syn-logout]").addEventListener("click", () => {
      closeAccountMenu();
      writeJson(SESSION_KEY, null);
      syncAuthTriggers();
      if (/workspace\.html/i.test(location.pathname)) {
        location.href = "./index.html#landing";
      }
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeAccountMenu));
  }

  function syncAuthTriggers() {
    const session = getSession();
    document.querySelectorAll("[data-syn-auth-btn], .foot-login-btn").forEach((el) => {
      if (session) {
        const initial = (session.name || session.email || "U").trim().charAt(0).toUpperCase();
        el.innerHTML = `<span class="syn-avatar" aria-hidden="true">${escapeHtml(initial)}</span><span>${escapeHtml(session.name || session.email)}</span>`;
        el.setAttribute("aria-label", "Open account menu");
        el.setAttribute("aria-haspopup", "menu");
        el.classList.add("syn-account-pill");
      } else {
        const isVi = globalThis.SynergyI18n?.getLang?.() === "vi";
        el.textContent = isVi ? "Đăng nhập" : "Sign in";
        el.setAttribute("aria-label", isVi ? "Đăng nhập" : "Sign in");
        el.removeAttribute("aria-haspopup");
        el.classList.remove("syn-account-pill");
      }
    });
  }

  window.addEventListener("syn-lang-change", syncAuthTriggers);
  window.SynergyAuth = { openAuth, getSession, getDraft, captureDraftFromLanding, syncAuthTriggers, toggleAccountMenu };

  // Global delegation for buttons with [data-open-auth] or [data-save-draft-auth]
  document.addEventListener("click", (e) => {
    const menu = document.getElementById("syn-account-menu");
    if (menu && !e.target.closest("#syn-account-menu") && !e.target.closest("[data-open-auth], [data-syn-auth-btn]")) {
      closeAccountMenu();
    }
    const saveBtn = e.target.closest("[data-save-draft-auth]");
    if (saveBtn) {
      e.preventDefault();
      captureDraftFromLanding();
      if (getSession()) {
        const target = getDraft()?.campus || getSession().defaultCampus || "vku";
        location.href = `./workspace.html#plan?campus=${encodeURIComponent(target)}`;
      } else {
        location.href = "./login.html";
      }
      return;
    }
    const authBtn = e.target.closest("[data-open-auth], [data-syn-auth-btn]");
    if (authBtn) {
      e.preventDefault();
      if (getSession()) toggleAccountMenu(authBtn);
      else {
        captureDraftFromLanding();
        location.href = "./login.html";
      }
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    syncAuthTriggers();
    // Inject clean Account button in Workspace top bar immediately and on route changes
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
  });
})();
