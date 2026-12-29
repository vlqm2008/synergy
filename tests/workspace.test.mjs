import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startBrowser } from "./helpers/browser.mjs";
import { startServer } from "./helpers/server.mjs";

let server;
let browser;
before(async () => { [server, browser] = await Promise.all([startServer(), startBrowser()]); });
after(async () => { await browser?.close(); await server?.close(); });

async function onWorkspace(hash, options, check) {
  const page = await browser.open(`${server.url}/workspace.html#${hash}`, options);
  try {
    await check(page);
    assert.deepEqual(page.errors, []);
  } finally {
    await page.close();
  }
}

for (const campus of ["vku", "jnu", "kmutnb"]) {
  test(`sidebar buttons fit and stay readable for ${campus}`, () => onWorkspace(`home?campus=${campus}`, {}, async (page) => {
    const buttons = await page.run(() => {
      // A canvas turns any CSS colour, color-mix() included, into plain RGB.
      const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      const luminance = (colour) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = colour;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return [...document.querySelectorAll(".side-campus-pills button, .side-quick-links .link")].map((el) => {
        const box = el.getBoundingClientRect();
        const pod = el.parentElement.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const style = getComputedStyle(el);
        const [light, dark] = [luminance(style.color), luminance(style.backgroundColor)];
        return {
          text: el.innerText, group: el.parentElement.className, width: box.width, height: box.height, top: box.top, on: el.classList.contains("is-on"),
          insidePod: box.left >= pod.left && box.right <= pod.right,
          textFits: text.left >= box.left && text.right <= box.right,
          contrast: (light + 0.05) / (dark + 0.05)
        };
      });
    });
    assert.equal(buttons.length, 5);
    for (const button of buttons) {
      const first = buttons.find((other) => other.group === button.group);
      assert.ok(button.insidePod, `${button.text} leaves its box`);
      assert.ok(button.textFits, `${button.text} is cut off`);
      for (const side of ["width", "height", "top"]) assert.ok(Math.abs(button[side] - first[side]) < 1, `${button.text} has a different ${side}`);
      if (button.on) assert.ok(button.contrast >= 4.5, `${button.text} contrast is ${button.contrast.toFixed(2)}`);
    }
    assert.equal(buttons.filter((button) => button.on).length, 1);
  }));
}

test("top bar buttons share one height and centre line", () => onWorkspace("home?campus=vku", {}, async (page) => {
  const boxes = await page.run(() => [...document.querySelectorAll("#bar a, #bar button")].filter((el) => el.offsetParent).map((el) => {
    const box = el.getBoundingClientRect();
    return { text: el.innerText, height: box.height, centre: box.top + box.height / 2 };
  }));
  assert.ok(boxes.length >= 3);
  boxes.forEach((box) => {
    assert.ok(Math.abs(box.height - boxes[0].height) < 1, `${box.text} is ${box.height}px high, not ${boxes[0].height}px`);
    assert.ok(Math.abs(box.centre - boxes[0].centre) < 1, `${box.text} is off the centre line`);
  });
}));

const VIEWS = ["home", "audit", "plan", "report", "solar", "agent", "sources", "tools", "choose"];
for (const [width, height] of [[1440, 900], [375, 812]]) {
  test(`every workspace page opens and has a home button at ${width}px`, () => onWorkspace("home?campus=vku", { width, height }, async (page) => {
    for (const view of VIEWS) {
      await page.run((next) => { location.hash = `${next}?campus=vku`; }, view);
      await page.until((next) => {
        const button = [...document.querySelectorAll(".bar-home")].find((el) => el.offsetParent);
        return location.hash.startsWith(`#${next}`) && button && document.querySelector("h1, h2");
      }, view);
      assert.ok(await page.run(() => document.documentElement.scrollWidth <= innerWidth), `${view} scrolls sideways`);
    }
    await page.run(() => [...document.querySelectorAll(".bar-home")].find((el) => el.offsetParent).click());
    await page.until(() => location.pathname.endsWith("/index.html") && document.querySelector(".hero"));
  }));
}

const pick = (campus) => document.querySelector(`[name="compile-campus"][value="${campus}"]`).click();
const compiled = () => [...document.querySelectorAll("[data-compiled-campus]")].map((el) => el.dataset.compiledCampus);

test("the compiled report puts one to three campuses on one A4 page", () => onWorkspace("report?campus=vku", {}, async (page) => {
  await page.run(() => document.querySelector('.dc-export a[href="#report?view=compile"]').click());
  await page.until(() => document.querySelector(".cr-sheet"));

  const check = async (campuses) => {
    assert.deepEqual(await page.run(compiled), campuses);
    const cut = await page.run(() => [".cr-sheet", ".cr-campus", ".cr-body", ".cr-chart", ".cr-details", ".cr-bar"].flatMap((selector) =>
      [...document.querySelectorAll(selector)].filter((el) => el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1).map(() => selector)));
    assert.deepEqual(cut, [], `content is cut off with ${campuses.join(", ")}`);
    const pdf = (await page.pdf()).toString("latin1");
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, 1, `pages with ${campuses.join(", ")}`);
    const [width, height] = pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/).slice(1).map(Number);
    assert.ok(Math.abs(width - 595) < 2 && Math.abs(height - 842) < 2, `page is ${width} x ${height} pt, not A4`);
  };
  await check(["vku", "jnu", "kmutnb"]);
  // The fullest report: every campus also has a hotter month, an equipment reuse plan and solar.
  await page.run(() => {
    for (const campus of Object.keys(network)) withCampus(campus, () => {
      const data = decisionData();
      data.heat = { enabled: true, month: 0, delta: 2, sensitivity: 45 };
      data.reuse = { enabled: true, retained: 60, reused: 20, recycled: 20, disposed: 0, unknown: 0 };
      state().roof = 5000;
    });
    render();
  });
  await check(["vku", "jnu", "kmutnb"]);
  await page.run(pick, "jnu");
  await check(["vku", "kmutnb"]);
  await page.run(pick, "vku");
  await check(["kmutnb"]);
  await page.run(pick, "kmutnb");
  assert.deepEqual(await page.run(compiled), []);
  assert.equal(await page.run(() => document.querySelector(".cr-picker button").disabled), true);
}));

test("the compiled report shows the same figures as each campus report", () => onWorkspace("report?view=compile", {}, async (page) => {
  await page.until(() => document.querySelector(".cr-sheet"));
  const saved = await page.run(() => Object.fromEntries([...document.querySelectorAll("[data-compiled-campus]")].map((el) => [el.dataset.compiledCampus, el.querySelector(".is-saving strong").innerText.match(/[\d,.]+ kWh/)[0]])));
  for (const campus of ["vku", "jnu", "kmutnb"]) {
    await page.run((next) => { location.hash = `report?campus=${next}`; }, campus);
    const single = await page.until((next) => document.querySelector(`[data-report-campus="${next}"] .nz-card-green strong`)?.innerText, campus);
    assert.ok(single.includes(saved[campus]), `${campus}: ${saved[campus]} is not in "${single}"`);
  }
}));

test("the compiled report fits a phone screen", () => onWorkspace("report?view=compile", { width: 375, height: 812 }, async (page) => {
  await page.until(() => document.querySelector(".cr-sheet"));
  assert.ok(await page.run(() => document.documentElement.scrollWidth <= innerWidth));
}));

const SPLIT = {
  audit: ["usage", "peak", "forecast", "carbon", "data"],
  plan: ["lighting", "schedule", "heat", "reuse", "targets"]
};
const REPORT = ["saving", "grid", "carbon", "check"];
const click = (page, selector) => page.run((target) => document.querySelector(target).click(), selector);
const showsTopic = (page, topic) => page.until((id) => document.querySelector(".tp-detail")?.dataset.topic === id, topic);
const cards = () => [...document.querySelectorAll("[data-topic-card]")].map((el) => el.dataset.topicCard);

for (const campus of ["vku", "jnu", "kmutnb"]) {
  test(`cards on the left swap the details on the right for ${campus}`, () => onWorkspace(`home?campus=${campus}`, {}, async (page) => {
    for (const [route, topics] of Object.entries(SPLIT)) {
      await page.run((next) => { location.hash = next; }, `${route}?campus=${campus}`);
      await page.until((next) => document.body.dataset.page === next && document.querySelector(".tp-panel"), route);
      assert.deepEqual(await page.run(cards), topics);
      await showsTopic(page, topics[0]);

      for (const topic of [...topics.slice(1), topics[0]]) {
        await click(page, `[data-topic-card="${topic}"]`);
        await showsTopic(page, topic);
        const view = await page.run(() => {
          const list = document.querySelector("[data-topic-list]").getBoundingClientRect();
          const panel = document.querySelector(".tp-panel").getBoundingClientRect();
          return {
            beside: panel.left >= list.right,
            share: list.width / (list.width + panel.width),
            chosen: [...document.querySelectorAll('[data-topic-card][aria-current="true"]')].map((el) => el.dataset.topicCard),
            fits: document.documentElement.scrollWidth <= innerWidth
          };
        });
        assert.ok(view.beside, `${route} ${topic}: the details are not on the right`);
        assert.ok(view.share > 0.55 && view.share < 0.62, `${route}: the cards take ${view.share.toFixed(2)} of the width`);
        assert.deepEqual(view.chosen, [topic]);
        assert.ok(view.fits, `${route} ${topic} scrolls sideways`);
      }
      await click(page, '[data-step="next"]');
      await showsTopic(page, topics[1]);
      await click(page, '[data-step="previous"]');
      await showsTopic(page, topics[0]);
    }
  }));

  test(`every report figure for ${campus} opens its own page, and the arrows walk through them`, () => onWorkspace(`report?campus=${campus}`, {}, async (page) => {
    await page.until(() => document.querySelector(".tp-cards"));
    assert.deepEqual(await page.run(cards), REPORT);
    await click(page, `[data-topic-card="${REPORT[0]}"]`);
    for (const topic of REPORT) {
      await showsTopic(page, topic);
      assert.ok(await page.run(() => document.documentElement.scrollWidth <= innerWidth), `${topic} scrolls sideways`);
      await click(page, '[data-step="next"]');
    }
    await showsTopic(page, REPORT[0]);
    await click(page, ".tp-back");
    await page.until(() => document.querySelector(".tp-cards") && !document.querySelector(".tp-detail"));
  }));
}

test("choosing a card keeps the reading position and the keyboard focus", () => onWorkspace("audit?campus=vku", {}, async (page) => {
  await page.until(() => document.querySelector(".tp-panel"));
  const before = await page.run(() => {
    window.scrollTo(0, 300);
    const card = document.querySelector('[data-topic-card="carbon"]');
    card.focus({ preventScroll: true });
    card.click();
    return window.scrollY;
  });
  await showsTopic(page, "carbon");
  assert.ok(before > 0);
  assert.deepEqual(await page.run(() => [window.scrollY, document.activeElement.dataset.topicCard]), [before, "carbon"]);
}));

test("sections in the details open and close on click", () => onWorkspace("audit?campus=vku&view=carbon", {}, async (page) => {
  await page.until(() => document.querySelectorAll(".tp-fold").length > 1);
  const seen = () => [...document.querySelectorAll(".tp-fold")].map((fold) => fold.querySelector("div").checkVisibility());
  assert.deepEqual(await page.run(seen), [true, false]);
  await page.run(() => document.querySelectorAll(".tp-fold summary").forEach((summary) => summary.click()));
  assert.deepEqual(await page.run(seen), [false, true]);
}));

test("editing an action updates its card", () => onWorkspace("plan?campus=vku&view=lighting", {}, async (page) => {
  await page.until(() => document.querySelector('[data-decision="lighting"]'));
  const result = await page.run(() => {
    const input = document.querySelector('[data-decision="lighting"] [name="count"]');
    input.focus();
    input.value = "200";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return [document.querySelector('[data-topic-card="lighting"] .tp-value').innerText, document.querySelector(".tp-result strong").innerText, document.activeElement === input];
  });
  assert.deepEqual(result, ["−6,400 kWh", "−6,400.0 kWh", true]);
}));

test("on a phone a card moves to its details, and a button goes back to the cards", () => onWorkspace("audit?campus=vku", { width: 375, height: 812, reducedMotion: true }, async (page) => {
  await page.until(() => document.querySelector(".tp-panel"));
  assert.equal(await page.run(() => window.scrollY), 0);
  await click(page, '[data-topic-card="peak"]');
  await showsTopic(page, "peak");
  await page.until(() => { const { top } = document.querySelector(".tp-panel").getBoundingClientRect(); return top >= 40 && top < 200; });
  await click(page, ".tp-to-list");
  await page.until(() => { const { top } = document.querySelector("[data-topic-list]").getBoundingClientRect(); return top >= 40 && top < 200; });
}));

test("the overview shows the main figures and links to every part", () => onWorkspace("home?campus=vku", {}, async (page) => {
  await page.until(() => document.querySelector(".tp-campuses"));
  const text = await page.run(() => document.querySelector("#page").innerText);
  for (const figure of ["1,391,056 kWh", "3,801 kWh", "104,934 kWh", "917.0 t", "May 2024", "−3,200 kWh"]) assert.ok(text.includes(figure), `${figure} is missing`);
  const links = await page.run(() => [...document.querySelectorAll("#page .tp-card")].map((el) => el.hash.slice(1).split("?")[0]));
  assert.deepEqual(links, ["audit", "audit", "plan", "report", "solar", "agent"]);
  await click(page, '.tp-campuses a[href*="jnu"]');
  await page.until(() => document.querySelector('[data-campus-hero="jnu"]'));
}));

for (const width of [1440, 375]) {
  test(`the logo and name sit in the middle of the sidebar at ${width}px`, () => onWorkspace("home?campus=vku", { width }, async (page) => {
    const off = await page.run(() => {
      const middle = (el) => { const box = el.getBoundingClientRect(); return box.left + box.width / 2; };
      const [image, name] = [document.querySelector("#side .logo img"), document.querySelector(".side-logo-text")].map((el) => el.getBoundingClientRect());
      return (image.left + name.right) / 2 - middle(document.querySelector("#side"));
    });
    assert.ok(Math.abs(off) < 2, `off centre by ${off.toFixed(1)}px`);
  }));
}

test("the figure on a card is the figure on its page", () => onWorkspace("report?campus=vku", {}, async (page) => {
  const card = await page.until(() => document.querySelector('[data-topic-card="saving"] strong')?.innerText);
  assert.match(card, /−3,200\.0 kWh/);
  await page.run(() => document.querySelector('[data-topic-card="saving"]').click());
  assert.ok((await page.until(() => document.querySelector(".tp-stats")?.innerText)).includes(card));
}));

test("peak bars are drawn to scale", () => onWorkspace("audit?campus=vku&view=peak", {}, async (page) => {
  await page.until(() => document.querySelector(".tp-bars"));
  const bars = await page.run(() => [...document.querySelectorAll(".tp-bars div")].map((el) => ({
    value: Number(el.querySelector("b").textContent.replace(/,/g, "")), height: el.querySelector("i").getBoundingClientRect().height
  })));
  const peak = bars.reduce((a, b) => (b.value > a.value ? b : a));
  bars.forEach((bar) => assert.ok(Math.abs(bar.height / peak.height - bar.value / peak.value) < 0.01, `${bar.value} is out of scale`));
}));

test("the report summary still prints as one full A4 page", () => onWorkspace("report?campus=vku", {}, async (page) => {
  await page.until(() => document.querySelector(".tp-print-only"));
  assert.equal(await page.run(() => document.querySelector(".dc-report").offsetParent), null, "the full sheet stays off the summary");
  const pdf = (await page.pdf()).toString("latin1");
  assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, 1);
}));

test("switching campus on a topic page keeps the topic after a reload", () => onWorkspace("audit?campus=vku&view=peak", {}, async (page) => {
  await page.until(() => document.querySelector(".tp-detail"));
  await page.run(() => { switchCampus("jnu"); window.oldPage = true; location.reload(); });
  await page.until(() => !window.oldPage && document.readyState === "complete" && document.querySelector('.tp-detail[data-topic="peak"]'));
  assert.equal(await page.run(() => active), "jnu");
}));

test("tables on topic pages fit a phone without cut columns", () => onWorkspace("audit?campus=vku&view=usage", { width: 375, height: 812 }, async (page) => {
  for (const topic of ["usage", "forecast", "data"]) {
    await page.run((id) => { location.hash = `audit?campus=vku&view=${id}`; }, topic);
    await page.until((id) => document.querySelector(".tp-detail")?.dataset.topic === id, topic);
    assert.ok(await page.run(() => { const wrap = document.querySelector(".dc-table-wrap"); return wrap.scrollWidth <= wrap.clientWidth + 1; }), `${topic} table is cut off`);
  }
}));

for (const width of [1440, 375]) {
  test(`Data Provenance renders in four languages at ${width}px`, () => onWorkspace("sources?campus=vku", { width }, async (page) => {
    for (const [lang, title] of Object.entries({
      en: "Data Provenance", vi: "Nguồn gốc dữ liệu", ko: "데이터 출처", th: "ที่มาของข้อมูล"
    })) {
      await page.run((language) => {
        const select = document.querySelector(".dp-lang");
        select.value = language;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }, lang);
      const state = await page.run(() => ({
        lang: document.querySelector(".dp-page").lang,
        title: document.querySelector(".dp-page h1").textContent,
        overflow: document.documentElement.scrollWidth > innerWidth,
        sections: document.querySelectorAll(".dp-table").length,
        campuses: document.querySelectorAll(".dp-campus-card").length,
        details: [...document.querySelectorAll(".dp-details")].map(({ open }) => open),
        numbers: document.querySelector(".dp-page").textContent,
      }));
      assert.equal(state.lang, lang);
      assert.equal(state.title, title);
      assert.equal(state.overflow, false);
      assert.equal(state.sections, 2);
      assert.equal(state.campuses, 3);
      assert.deepEqual(state.details, [false, false]);
      assert.match(state.numbers, /44/);
      assert.match(state.numbers, /0\.4173/);
      assert.doesNotMatch(state.numbers, /900,331|B001/);
    }
  }));
}

test("the advisor compares VKU and JNU on their shared months", () => onWorkspace("agent?campus=vku", {}, async (page) => {
  await page.until(() => document.querySelector("#askAI"));
  await page.run(() => advisor.preset("compare"));
  const answer = await page.until(() => document.querySelector("#responseAI").textContent);
  assert.doesNotMatch(answer, /undefined|null|NaN/);
  assert.match(answer, /2024-01 to 2024-12 \(12 months\).*VKU reported 1,391,056 kWh and JNU /);
}));
