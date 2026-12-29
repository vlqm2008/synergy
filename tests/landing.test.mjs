import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startBrowser } from "./helpers/browser.mjs";
import { startServer } from "./helpers/server.mjs";

let server;
let browser;
before(async () => { [server, browser] = await Promise.all([startServer(), startBrowser()]); });
after(async () => { await browser?.close(); await server?.close(); });

/** Opens the landing page, runs the checks, and fails on any script error or missing file. */
async function onLanding(options, check) {
  const page = await browser.open(`${server.url}/index.html${options.query ?? ""}`, options);
  try {
    await check(page);
    assert.deepEqual(page.errors, []);
  } finally {
    await page.close();
  }
}

const heroState = () => ({
  video: document.querySelector(".hero-clip.is-active").dataset.clip,
  card: document.querySelector('[data-rail-campus][aria-pressed="true"]').dataset.railCampus,
  link: new URL(document.querySelector("[data-workspace]").href).hash.split("campus=")[1]
});

for (const width of [1440, 1100, 940]) {
  test(`header items share one height and centre line at ${width}px`, () => onLanding({ width }, async (page) => {
    const items = await page.run(() => [...document.querySelectorAll(".head-inner > nav a, .head-actions > *")].map((el) => {
      const box = el.getBoundingClientRect();
      return { text: el.innerText, height: box.height, centre: box.top + box.height / 2, left: box.left, right: box.right };
    }));
    const bar = await page.run(() => { const box = document.querySelector(".head-inner").getBoundingClientRect(); return { centre: box.top + box.height / 2, right: box.right }; });
    assert.equal(items.length, 6);
    items.forEach((item, i) => {
      assert.equal(item.height, 44, item.text);
      assert.ok(Math.abs(item.centre - bar.centre) <= 1, `${item.text} is off the centre line`);
      assert.ok(item.right <= bar.right, `${item.text} leaves the bar`);
      if (i) assert.ok(item.left > items[i - 1].right, `${item.text} overlaps ${items[i - 1].text}`);
    });
  }));
}

for (const [width, height] of [[1440, 900], [1024, 700], [690, 900], [375, 812]]) {
  test(`landing page fits a ${width}px screen in all four languages`, () => onLanding({ width, height }, async (page) => {
    for (const lang of ["en", "vi", "ko", "th"]) {
      await page.run((next) => document.querySelector(`[data-set-lang="${next}"]`).click(), lang);
      await page.until((next) => document.documentElement.lang === next, lang);
      assert.equal(await page.run(() => document.documentElement.scrollWidth - innerWidth), 0, `${lang} scrolls sideways`);
      const covered = await page.run(() => {
        const box = (selector) => document.querySelector(selector).getBoundingClientRect();
        const hit = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
        return ["#hero-prev", "#hero-play", "#hero-next"].flatMap((button) =>
          ["#hero-title", ".hero-lede", ".hero-actions", ".rail-inner"].filter((text) => hit(box(button), box(text))).map((text) => `${button} covers ${text}`));
      });
      assert.deepEqual(covered, [], lang);
    }
  }));
}

test("campus cards and arrows keep the video, card and workspace link together", () => onLanding({}, async (page) => {
  const click = (selector) => page.run((target) => document.querySelector(target).click(), selector);
  const expect = async (id) => assert.deepEqual(await page.run(heroState), { video: id, card: id, link: id });
  await click('[data-rail-campus="kmutnb"]');
  await expect("kmutnb");
  await page.until(() => { const clip = document.querySelector(".hero-clip.is-active"); return !clip.paused && clip.loop; });
  await click("#hero-next");
  await expect("vku");
  await click("#hero-prev");
  await expect("kmutnb");
  await new Promise((resolve) => setTimeout(resolve, 5000)); // longer than one 4.5 s rotation step
  await expect("kmutnb");
}));

test("the hero moves to the next campus by itself, card included", () => onLanding({}, async (page) => {
  await page.until(() => document.querySelector(".hero-clip.is-active").dataset.clip === "jnu");
  assert.deepEqual(await page.run(heroState), { video: "jnu", card: "jnu", link: "jnu" });
}));

test("reduced motion starts paused and the play button works", () => onLanding({ reducedMotion: true }, async (page) => {
  const pressed = () => document.querySelector("#hero-play").getAttribute("aria-pressed");
  await page.until(() => document.querySelector("#hero-play").getAttribute("aria-pressed") === "false");
  await page.run(() => document.querySelector("#hero-play").click());
  assert.equal(await page.run(pressed), "true");
}));

test("the mouse wheel turns the 3D building, then lets the page scroll", () => onLanding({ reducedMotion: true, query: "?campus=vku" }, async (page) => {
  await page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
  await page.until(() => document.querySelector("#model-stage").dataset.ready === "true");
  await page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
  const { x, y } = await page.run(() => { const box = document.querySelector("#model-stage").getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2 }; });
  const read = () => page.run(() => ({ angle: parseInt(document.querySelector("#orbit-value").textContent, 10), scroll: Math.round(scrollY) }));
  const wheel = async (deltaY) => {
    await page.mouse("mouseWheel", x, y, { deltaX: 0, deltaY });
    await page.run(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };

  await page.mouse("mouseMoved", x - 20, y);
  await page.mouse("mouseMoved", x, y);
  const start = await read();
  await wheel(350); // a quarter of a turn
  const quarter = await read();
  assert.equal(quarter.scroll, start.scroll, "the page must not scroll while the building turns");
  assert.ok(Math.abs((quarter.angle - start.angle + 360) % 360 - 90) <= 1, `turned from ${start.angle} to ${quarter.angle}`);

  await wheel(-350);
  assert.ok(Math.abs((await read()).angle - start.angle) <= 1, "scrolling back returns the building");

  for (let i = 0; i < 4; i++) await wheel(350);
  assert.equal((await read()).scroll, start.scroll);
  await wheel(350);
  await page.until((before) => scrollY > before, start.scroll);
}));

for (const width of [1440, 375]) {
  test(`the 360 degree handle can be pressed and dragged with the mouse at ${width}px`, () => onLanding({ reducedMotion: true, width }, async (page) => {
    const show = () => page.run(() => document.querySelector("#orbit").scrollIntoView({ behavior: "instant", block: "center" }));
    await page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
    await page.until(() => !document.querySelector("#orbit").hidden && document.querySelector("#model-stage").dataset.ready === "true");
    await show();
    const handle = () => page.run(() => {
      const box = document.querySelector(".orbit-handle").getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2, track: document.querySelector("#orbit").getBoundingClientRect().width };
    });
    const angle = () => page.run(() => Number(document.querySelector("#orbit-slider").value));
    const drag = async (from, to) => {
      const held = { button: "left", buttons: 1 };
      await page.mouse("mouseMoved", from.x, from.y);
      await page.mouse("mousePressed", from.x, from.y, { ...held, clickCount: 1 });
      for (let i = 1; i <= 8; i++) await page.mouse("mouseMoved", from.x + ((to - from.x) * i) / 8, from.y, held);
      await page.mouse("mouseReleased", to, from.y, { button: "left", clickCount: 1 });
    };

    const start = await handle();
    await drag(start, start.x + start.track / 4);
    assert.ok(Math.abs((await angle()) - 90) <= 3, `turned to ${await angle()}, not 90`);

    // The handle has moved along the arc: grab it where it is now and bring it back.
    const moved = await handle();
    await drag(moved, start.x);
    assert.ok((await angle()) <= 3, `did not come back, at ${await angle()}`);
  }));
}

test("on a phone, holding any part of the 360 degree button and dragging turns the building without scrolling", () => onLanding({ reducedMotion: true, width: 375, height: 812 }, async (page) => {
  const show = () => page.run(() => document.querySelector("#orbit").scrollIntoView({ behavior: "instant", block: "center" }));
  await page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
  await page.until(() => !document.querySelector("#orbit").hidden && document.querySelector("#model-stage").dataset.ready === "true");
  await show();
  const read = () => page.run(() => {
    const box = document.querySelector(".orbit-handle").getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, size: box.width, track: document.querySelector("#orbit").getBoundingClientRect().width,
      angle: Number(document.querySelector("#orbit-slider").value), scroll: Math.round(scrollY) };
  });
  const start = await read();
  assert.ok(start.size >= 44, `the button is only ${start.size}px wide`);

  // Pick it up near its lower right edge and move a quarter of the way, drifting downwards as a thumb does.
  const from = { x: start.x + 14, y: start.y + 14 };
  await page.touch("touchStart", [from]);
  for (let i = 1; i <= 8; i++) await page.touch("touchMove", [{ x: from.x + (start.track * i) / 32, y: from.y + i * 8 }]);
  await page.touch("touchEnd", []);
  const end = await read();
  assert.ok(Math.abs(end.angle - 90) <= 3, `turned to ${end.angle}, not 90`);
  assert.equal(end.scroll, start.scroll);
}));

test("the three campus circles choose the building", () => onLanding({ reducedMotion: true }, async (page) => {
  for (const [id, name] of [["jnu", "JNU Ara · Jeju"], ["kmutnb", "KMUTNB · Bangkok"], ["vku", "VKU · Da Nang"]]) {
    const shown = await page.run((id) => {
      document.querySelector(`.st-switch [data-campus="${id}"]`).click();
      return {
        name: document.querySelector("#st-campus").textContent,
        pressed: [...document.querySelectorAll('.st-switch [aria-pressed="true"]')].map((el) => el.dataset.campus),
        stage: document.querySelector("#model-stage").dataset.modelCampus
      };
    }, id);
    assert.deepEqual(shown, { name, pressed: [id], stage: id });
  }
}));

test("the story shows one step at a time and keeps the next action in view", () => onLanding({ reducedMotion: true }, async (page) => {
  const state = () => page.run(() => ({
    open: [...document.querySelectorAll(".st-step")].filter((el) => el.checkVisibility()).map((el) => el.id),
    selected: document.querySelector('.st-tabs [aria-selected="true"]').id,
    action: document.querySelector(".st-cta .button").checkVisibility(),
    height: document.querySelector(".st").getBoundingClientRect().height
  }));
  for (const step of [2, 3, 4, 1]) {
    await page.run((n) => document.querySelector(`#tab-${n}`).click(), step);
    const now = await state();
    assert.deepEqual([now.open, now.selected, now.action], [[`chapter-${step}`], `tab-${step}`, true]);
    assert.ok(now.height <= 680, `the story is ${now.height}px tall`);
  }
  await page.run(() => document.querySelector("#tab-1").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true })));
  assert.deepEqual((await state()).open, ["chapter-4"]);
}));

for (const campus of ["vku", "jnu", "kmutnb"]) {
  test(`the ${campus} building starts at 0 degrees and turns when dragged`, () => onLanding({ reducedMotion: true, query: `?campus=${campus}` }, async (page) => {
    const show = () => page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
    const angle = () => page.run(() => [document.querySelector("#orbit-value").textContent, document.querySelector("#orbit-slider").value]);
    await show();
    await page.until(() => document.querySelector("#model-stage").dataset.ready === "true");
    await show();
    assert.deepEqual(await angle(), ["0°", "0"]);
    assert.equal(await page.run(async (id) => (await import("/field/model-profiles.js")).modelProfiles[id].home, campus), { vku: 334, jnu: 334, kmutnb: 58 }[campus]);

    const { x, y, width } = await page.run(() => { const box = document.querySelector("#model-stage").getBoundingClientRect(); return { x: box.left + box.width / 2, y: box.top + box.height / 2, width: box.width }; });
    await page.mouse("mouseMoved", x, y);
    await page.mouse("mousePressed", x, y, { button: "left", buttons: 1, clickCount: 1 });
    await page.mouse("mouseMoved", x - width / 8, y, { button: "left", buttons: 1 });
    await page.mouse("mouseMoved", x - width / 4, y, { button: "left", buttons: 1 });
    const [, turned] = await angle();
    assert.ok(Math.abs(turned - 90) <= 1, `a quarter of the width turned it to ${turned}`);
    await new Promise((resolve) => setTimeout(resolve, 100)); // hold still, so it does not glide on
    await page.mouse("mouseReleased", x - width / 4, y, { button: "left", clickCount: 1 });
    assert.equal((await angle())[1], turned);
  }));
}

test("every team card and organization shows its logo", () => onLanding({}, async (page) => {
  const logos = await page.run(async () => {
    const images = [...document.querySelectorAll(".team-card img, .partner-logos img")];
    images.forEach((image) => { image.loading = "eager"; });
    await Promise.all(images.map((image) => image.decode()));
    return images.map((image) => ({ src: image.getAttribute("src"), width: image.naturalWidth, shown: image.getBoundingClientRect().width, vector: image.src.endsWith(".svg"), inFooter: Boolean(image.closest("footer")), alt: image.alt }));
  });
  assert.equal(await page.run(() => document.querySelectorAll(".team-card:not(:has(.team-logo img))").length), 0);
  assert.equal(logos.filter((logo) => !logo.inFooter).length, 5);
  logos.forEach((logo) => {
    assert.ok(logo.width > 0, `${logo.src} is broken`);
    assert.ok(logo.vector || logo.width >= logo.shown * 2, `${logo.src} is too small for a sharp screen`);
    if (logo.inFooter) assert.ok(logo.alt, `${logo.src} needs a text alternative`);
  });
  assert.equal(await page.run(() => document.querySelectorAll(".partner-logos li img").length), 7);
}));

for (const width of [1440, 375]) {
  test(`VKU forecast and LED economics work at ${width}px`, () => onLanding({ width, reducedMotion: true }, async (page) => {
    const read = (selector) => page.run((target) => document.querySelector(target).textContent, selector);
    const enter = (selector, value) => page.run((target, amount) => {
      const input = document.querySelector(target);
      input.value = amount;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }, selector, value);

    assert.equal(await read("#vku-naive-wape"), "15.23%");
    assert.equal(await read("#vku-linear-wape"), "24.32%");
    assert.match(await read("#shift-m-delta"), /32,000 kWh/);
    assert.match(await read("#shift-m-carbon"), /21.094 t CO₂/);
    assert.equal(await read("#bill-savings"), "");
    assert.equal(await read("#led-payback"), "");
    await enter("#tariff", "2");
    assert.equal(await read("#bill-savings"), "64,000");
    assert.equal(await read("#led-payback"), "");
    await enter("#fixture-cost", "128");
    assert.equal(await read("#led-payback"), "2");
    await page.run(() => document.querySelector('[data-fixture-preset="100"]').click());
    assert.equal(await read("#bill-savings"), "6,400");
    assert.equal(await read("#led-payback"), "2");
    await enter("#tariff", "0");
    assert.equal(await read("#bill-savings"), "0");
    assert.equal(await read("#led-payback"), "");
    await enter("#tariff", "-1");
    assert.equal(await read("#bill-savings"), "");
    await page.run(() => document.querySelector("#exp-reset").click());
    assert.match(await read("#shift-m-delta"), /32,000 kWh/);
    assert.equal(await read("#bill-savings"), "");
  }));
}

test("the building turns slowly by itself until the visitor takes over", () => onLanding({}, async (page) => {
  await page.run(() => document.querySelector("#model").scrollIntoView({ behavior: "instant", block: "center" }));
  await page.until(() => document.querySelector("#model-turn")?.getAttribute("aria-pressed") === "true" && document.querySelector("#orbit-value").textContent !== "0°");
  await page.run(() => {
    const slider = document.querySelector("#orbit-slider");
    slider.value = "90";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(await page.run(() => document.querySelector("#model-turn").getAttribute("aria-pressed")), "false");
}));
