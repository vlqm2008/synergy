/* Guided pages show one key figure per topic. Each figure links to a page with only that topic. */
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

/** topic: { id, label, value, note, tone, href }. value and note are HTML. */
function topicCard(route, topic, extraClass = "") {
  return `<a class="tp-card ${extraClass}" data-topic-card="${topic.id}" data-tone="${topic.tone ?? "plain"}" href="${topic.href ?? topicHref(route, topic.id)}">
    <span class="tp-label">${topic.label}</span>
    <strong class="tp-value tabular">${topic.value}</strong>
    <span class="tp-note">${topic.note}</span>
    <span class="tp-arrow" aria-hidden="true">${I("arrow-right")}</span>
  </a>`;
}

function topicCards(route, topics) {
  return `<div class="tp-cards" data-count="${topics.length}">${topics.map((topic) => topicCard(route, topic)).join("")}</div>`;
}

/** One topic on its own page, with arrows to the topics before and after it. */
function topicPage(d, route, pageName, topics, id, body) {
  const index = topics.findIndex((topic) => topic.id === id);
  const at = (step) => topics[(index + step + topics.length) % topics.length];
  const [previous, next] = [at(-1), at(1)];
  return `${renderUnifiedShellHeader(d, route)}
  <nav class="tp-nav no-print" aria-label="${pageName} topics">
    <a class="tp-back" href="${topicHref(route)}">${I("chevron-left")} ${pageName}</a>
    <span class="tp-steps">
      <a class="tp-step" data-step="previous" href="${topicHref(route, previous.id)}" aria-label="Previous topic: ${previous.label}">${I("chevron-left")}</a>
      <span class="tabular">${index + 1} / ${topics.length}</span>
      <a class="tp-step" data-step="next" href="${topicHref(route, next.id)}" aria-label="Next topic: ${next.label}">${I("chevron-right")}</a>
    </span>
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
