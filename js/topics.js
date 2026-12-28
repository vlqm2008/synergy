/* Guided pages: cards with the main figures. On the audit and plan pages a card opens its details in the panel beside the list; in the report it opens a page. */
let openTopic = "";

const topicHref = (route, id = "") => `#${route}?campus=${active}${id ? `&view=${id}` : ""}`;

/** The page title, next to the campus logo. */
function pageHead(d, route, title, nextHref = "", nextLabel = "") {
  return `${renderUnifiedShellHeader(d, route, nextHref, nextLabel)}
  <div class="tp-head no-print">
    <img src="${campusBrands[active].logo}" alt="${d.title} logo" width="52" height="52">
    <div><h1>${title}</h1><p>${escapeHtml(d.name)}</p></div>
  </div>`;
}

/** topic: { id, label, value, note, tone, href, facts }. value, note and facts ([label, value] pairs) are HTML. */
function topicCard(route, topic, extraClass = "", current = false) {
  return `<a class="tp-card ${extraClass}" data-topic-card="${topic.id}" data-tone="${topic.tone ?? "plain"}" href="${topic.href ?? topicHref(route, topic.id)}" ${current ? 'aria-current="true"' : ""}>
    <span class="tp-label">${topic.label}</span>
    <strong class="tp-value tabular">${topic.value}</strong>
    <span class="tp-note">${topic.note}</span>
    ${topic.facts ? `<dl class="tp-facts tabular">${topic.facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>` : ""}
    <span class="tp-arrow" aria-hidden="true">${I("arrow-right")}</span>
  </a>`;
}

function topicCards(route, topics, currentId = "") {
  return `<div class="tp-cards" data-count="${topics.length}">${topics.map((topic) => topicCard(route, topic, "", topic.id === currentId)).join("")}</div>`;
}

/** Arrows to the topics before and after this one. */
function topicSteps(route, topics, id) {
  const index = topics.findIndex((topic) => topic.id === id);
  const at = (step) => topics[(index + step + topics.length) % topics.length];
  const [previous, next] = [at(-1), at(1)];
  return `<span class="tp-steps">
      <a class="tp-step" data-step="previous" href="${topicHref(route, previous.id)}" aria-label="Previous topic: ${previous.label}">${I("chevron-left")}</a>
      <span class="tabular">${index + 1} / ${topics.length}</span>
      <a class="tp-step" data-step="next" href="${topicHref(route, next.id)}" aria-label="Next topic: ${next.label}">${I("chevron-right")}</a>
    </span>`;
}

/** Cards on the left, the chosen topic on the right. On narrow screens the panel sits under the cards. */
function topicSplit(route, pageName, topics, id, list, body) {
  const topic = topics.find((item) => item.id === id);
  return `<div class="tp-wrap"><div class="tp-split">
    <div class="tp-list-side" data-topic-list>${list}</div>
    <section class="tp-detail tp-panel" data-topic="${id}" data-tone="${topic.tone ?? "plain"}" aria-labelledby="tp-panel-title">
      <div class="tp-panel-head">
        <h2 id="tp-panel-title" tabindex="-1">${topic.label}</h2>
        ${topicSteps(route, topics, id)}
      </div>
      ${body}
      <button type="button" class="tp-to-list no-print" onclick="document.querySelector('[data-topic-list]').scrollIntoView()">${I("chevron-down")} All ${pageName.toLowerCase()} cards</button>
    </section>
  </div></div>`;
}

/** Sections that open on click: [title, html]. The first one starts open. */
function topicFolds(sections) {
  return `<div class="tp-folds">${sections
    .map(([title, html], i) => `<details class="tp-fold" ${i ? "" : "open"}><summary>${title}${I("chevron-down")}</summary><div>${html}</div></details>`)
    .join("")}</div>`;
}

/**
 * After a click inside the split view: keep the reading position and the keyboard focus.
 * On narrow screens, move to the panel instead, since it is below the cards.
 */
function settleTopicPanel(before) {
  const panel = document.querySelector(".tp-panel");
  const samePage = Boolean(panel && before.hadPanel && before.page === page);
  const list = document.querySelector("[data-topic-list]");
  const stacked = panel && panel.getBoundingClientRect().top >= list.getBoundingClientRect().bottom;
  window.scrollTo(0, samePage ? before.scrollY : 0);
  if (stacked && openTopic) {
    panel.scrollIntoView();
    document.getElementById("tp-panel-title").focus({ preventScroll: true });
  } else if (samePage && before.focus) {
    document.querySelector(before.focus)?.focus({ preventScroll: true });
  }
}

/** What settleTopicPanel needs to know from before the page is drawn again. */
function topicPanelState() {
  const { topicCard: card, step } = document.activeElement?.dataset ?? {};
  return {
    page,
    hadPanel: Boolean(document.querySelector(".tp-panel")),
    scrollY: window.scrollY,
    focus: card ? `[data-topic-card="${card}"]` : step ? `[data-step="${step}"]` : ""
  };
}

/** One topic on its own page, with arrows to the topics before and after it. */
function topicPage(d, route, pageName, topics, id, body) {
  const index = topics.findIndex((topic) => topic.id === id);
  return `${renderUnifiedShellHeader(d, route)}
  <nav class="tp-nav no-print" aria-label="${pageName} topics">
    <a class="tp-back" href="${topicHref(route)}">${I("chevron-left")} ${pageName}</a>
    ${topicSteps(route, topics, id)}
  </nav>
  <section class="tp-detail" data-topic="${id}">
    <h1>${topics[index].label}</h1>
    ${body}
  </section>`;
}

/** items: [label, value, note]. */
function topicStats(items) {
  return `<dl class="tp-stats tabular">${items.map(([label, value, note = ""]) => `<div><dt>${label}</dt><dd>${value}${note ? `<small>${note}</small>` : ""}</dd></div>`).join("")}</dl>`;
}

/** links: [href, text]. */
function topicLinks(links) {
  return `<p class="tp-more no-print">${links.map(([href, text]) => `<a href="${href}">${text}</a>`).join("")}</p>`;
}
