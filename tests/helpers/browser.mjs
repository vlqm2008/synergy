import { spawn } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

/** Finds Chrome or Chromium. Set CHROME_PATH to use a specific one. */
function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cached = [join(homedir(), "Library/Caches/ms-playwright"), join(homedir(), ".cache/ms-playwright")]
    .flatMap((dir) => globSync(join(dir, "chromium_headless_shell-*/*/{chrome-headless-shell,headless_shell}")));
  const found = [
    ...cached.sort().reverse(),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"
  ].find((path) => existsSync(path));
  if (!found) throw new Error("Chrome was not found. Set CHROME_PATH to the Chrome or Chromium program.");
  return found;
}

/** Starts a headless browser and drives it over the DevTools protocol, so no test library is needed. */
export async function startBrowser() {
  const profile = await mkdtemp(join(tmpdir(), "synergy-ui-"));
  const chrome = spawn(findChrome(), [
    "--headless", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars",
    "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required",
    // Fonts and map tiles from other sites would make results depend on the network.
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "about:blank"
  ], { stdio: ["ignore", "ignore", "pipe"] });

  const endpoint = await new Promise((resolve, reject) => {
    let log = "";
    const timer = setTimeout(() => reject(new Error(`Chrome did not start:\n${log}`)), 20000);
    chrome.on("error", reject);
    chrome.stderr.on("data", (chunk) => {
      log += chunk;
      const match = log.match(/DevTools listening on (ws:\S+)/);
      if (match) { clearTimeout(timer); resolve(match[1]); }
    });
  });
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });

  let lastId = 0;
  const pending = new Map();
  const listeners = new Set();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (!message.id) return listeners.forEach((listen) => listen(message));
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    message.error ? reject(new Error(message.error.message)) : resolve(message.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    pending.set(++lastId, { resolve, reject });
    socket.send(JSON.stringify({ id: lastId, method, params, sessionId }));
  });

  return {
    async open(url, { width = 1440, height = 900, reducedMotion = false } = {}) {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      const call = (method, params) => send(method, params, sessionId);
      const errors = [];
      const origin = new URL(url).origin;
      const listen = (message) => {
        if (message.sessionId !== sessionId) return;
        const { method, params } = message;
        if (method === "Runtime.exceptionThrown") errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
        if (method === "Runtime.consoleAPICalled" && params.type === "error") errors.push(params.args.map((arg) => arg.value ?? arg.description).join(" "));
        if (method === "Network.responseReceived" && params.response.status >= 400 && params.response.url.startsWith(origin)) errors.push(`${params.response.status} ${params.response.url}`);
      };
      listeners.add(listen);
      await Promise.all([call("Page.enable"), call("Runtime.enable"), call("Network.enable")]);
      await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: reducedMotion ? "reduce" : "no-preference" }] });

      const page = {
        errors,
        /** Runs a function in the page and returns its JSON result. */
        async run(fn, ...args) {
          const { result, exceptionDetails } = await call("Runtime.evaluate", {
            expression: `(${fn})(...${JSON.stringify(args)})`, awaitPromise: true, returnByValue: true, userGesture: true
          });
          if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
          return result.value;
        },
        /** Waits until a function in the page returns something truthy. */
        async until(fn, ...args) {
          const deadline = Date.now() + 15000;
          for (;;) {
            const value = await page.run(fn, ...args);
            if (value) return value;
            if (Date.now() > deadline) throw new Error(`Timed out waiting for ${fn}`);
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
        },
        /** Prints the page the way "Save as PDF" does. */
        async pdf() {
          const { data } = await call("Page.printToPDF", { preferCSSPageSize: true });
          return Buffer.from(data, "base64");
        },
        touch: (type, touchPoints) => call("Input.dispatchTouchEvent", { type, touchPoints }),
        mouse: (type, x, y, extra = {}) => call("Input.dispatchMouseEvent", { type, x, y, ...extra }),
        close: async () => {
          listeners.delete(listen);
          await send("Target.disposeBrowserContext", { browserContextId });
        }
      };
      await call("Page.navigate", { url });
      await page.until((expected) => location.href.startsWith(expected) && document.readyState === "complete", origin);
      return page;
    },
    async close() {
      const exited = new Promise((resolve) => chrome.once("exit", resolve));
      await send("Browser.close").catch(() => {}); // the connection can drop before the reply arrives
      await exited;
      await rm(profile, { recursive: true, force: true, maxRetries: 5 });
    }
  };
}
