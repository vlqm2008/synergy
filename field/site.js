import { campusRecords } from "./campus-data.js";
import { modelProfiles } from "./model-profiles.js";

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const number = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const carbon = new Intl.NumberFormat("en", { maximumFractionDigits: 3 });
const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fullMonths = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const notes = {
  vku: {
    badge: "Reported campus totals",
    scope: "All-campus electricity for VKU in Da Nang. The records support month-to-month comparison across the institution.",
    limit: "The meter boundary covers the whole institution. A room-level saving needs its own measurement."
  },
  jnu: {
    badge: "Reported · partial year",
    scope: "Ara Lot 1 readings from Jeju. One lot ID appears with two street addresses.",
    limit: "Sep–Dec are unrecorded. Confirm the meter boundary across the two addresses before using these totals."
  },
  kmutnb: {
    badge: "Simulated load",
    scope: "Synthetic Bangkok scenario for an academic building, a lab and an office.",
    limit: "Use this dataset for scenario testing. Collect meter data to assess actual KMUTNB consumption."
  }
};
const modeCopy = {
  lighting: { name: "Lighting retrofit", layer: "Lighting circuit", prompt: "Swap a group of 40 W lamps for 24 W replacements.",
    verify: "Confirm lamp wattage and runtime, then meter the pilot circuit on matched occupied days before and after replacing lamps." },
  heat: { name: "Hotter month", layer: "Cooling demand", prompt: "Add warming and an assumed cooling sensitivity to one recorded month.",
    verify: "Pair monthly electricity and temperature records. Check occupancy and cooling schedules before attributing changes to heat." },
  reuse: { name: "Equipment reuse", layer: "Fixture inventory", prompt: "Allocate 100 existing fixtures across keeping, reuse and recycling.",
    verify: "Count and tag fixtures. Confirm whether each unit stays in service, is reused elsewhere or is sent for recycling." }
};
const defaults = { lighting: { count: 100, hours: 2000 }, heat: { delta: 2, sensitivity: 10, month: 3 }, reuse: { keep: 60, elsewhere: 20 } };
const experiments = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, { ...value }]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let campus = campusRecords[0];
let mode = "lighting";
let model;
let summary;
let resultTween;
const workspaceUrl = "./workspace.html#home?campus=";
const publishedWorkspace = "https://vlqm2008.github.io/synergy/workspace.html#home?campus=";
function selectHeroScene(key) {
  const img = $("#hero-image");
  const mobile = $(".hero-visual source");
  const credit = $("#hero-credit");
  const scene = campusVisuals[key];
  mobile.srcset = scene.mobileAsset || scene.asset;
  img.src = scene.asset;
  img.alt = scene.alt;
  credit.href = scene.source;
  credit.textContent = scene.kind === "photo"
    ? `${scene.name} · ${scene.credit} · ${scene.license}`
    : `${scene.name} · Sentinel-2 · ${scene.date}`;
  $$("[data-hero-scene]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.heroScene===key)));
  if (!reduced.matches && globalThis.gsap) gsap.fromTo(img,{opacity:.55},{opacity:1,duration:.36,overwrite:"auto"});
}
function showCampusPhotos() {
  $("#field-places").innerHTML = Object.entries(campusVisuals).map(([key,photo])=>`
    <article class="field-place">
      <figure><img src="${photo.asset}" alt="${photo.alt}" loading="lazy" width="1080" height="720">${photo.kind === "satellite" ? '<span class="field-photo-center" aria-hidden="true"></span>' : ""}
        <figcaption>${photo.kind === "photo" ? photo.credit : "Sentinel-2"} · <time datetime="${photo.date}">${photo.date}</time></figcaption></figure>
      <div class="field-place-body"><p class="eyebrow">${photo.location}</p><h3>${photo.name}</h3><p>${photo.status}</p>
      <div class="field-place-links"><a class="button button-paper" data-lab-campus="${key}" href="#lab">Try this campus</a><a href="${photo.source}" aria-label="Image source for ${photo.name}">Image source</a><a href="${photo.licenseUrl}">${photo.license}</a></div></div>
    </article>`).join("");
  $$("[data-lab-campus]").forEach(link=>link.addEventListener("click",()=>setCampus(link.dataset.labCampus)));
}

function period(d) {
  return `January–${fullMonths[d.load.length - 1]} ${d.year}`;
}

function updateMonth(index) {
  $("#month-readout").textContent = `${monthNames[index]} · ${number.format(campus.load[index])} kWh`;
  $$("#chart button").forEach(button => {
    if (+button.dataset.month === index) button.setAttribute("aria-pressed", "true");
    else button.setAttribute("aria-pressed", "false");
    button.classList.toggle("is-month", +button.dataset.month === index);
  });
}

function setCampus(id) {
  const match = campusRecords.find(record => record.id === id);
  if (!match) return;
  campus = match;
  $("#campus-url-status").hidden = true;
  $("#campus-evidence").hidden = false;
  $("#campus-experiment").hidden = false;
  $("#model-campus").value = id;
  $("#model-stage").dataset.modelCampus = id;
  const profile = modelProfiles[id];
  $("#model-name").textContent = profile.name;
  $("#model-reference").textContent = profile.detail + " Scenario layers use campus-level data.";
  $("#model-sources").replaceChildren(...profile.sources.map(([label, url]) => {
    const link = document.createElement("a");
    link.href = url;
    link.textContent = label;
    return link;
  }));
  const poster = $(".model-poster");
  poster.src = "./field/assets/model-" + id + ".webp";
  poster.hidden = false;
  model?.setCampus(id);
  const url = new URL(location.href);
  if (url.searchParams.has("campus") && (url.searchParams.getAll("campus").length !== 1 || url.searchParams.get("campus") !== id)) {
    url.searchParams.set("campus", id);
    history.replaceState(null, "", url);
  }
  const metadata = notes[campus.id];
  $$("[data-campus]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.campus === campus.id)));
  $$("[data-workspace]").forEach(link => { link.href = workspaceUrl + campus.id; });
  $("#data-badge").textContent = metadata.badge;
  $("#data-badge").dataset.kind = campus.id === "kmutnb" ? "simulated" : "reported";
  $("#campus-title").textContent = campus.title + " electricity use";
  $("#campus-total").textContent = number.format(campus.load.reduce((total, amount) => total + amount, 0));
  $("#campus-period").textContent = period(campus);
  $("#campus-scope").textContent = metadata.scope;
  $("#data-note").textContent = metadata.limit;
  const max = Math.max(...campus.load);
  const chartMax = Math.ceil(max / 50000) * 50000;
  const label = v => number.format(v / 1000) + "k";
  $("#axis-top").textContent = label(chartMax);
  $("#axis-mid").textContent = label(chartMax / 2);
  $("#chart").innerHTML = monthNames.map((month, i) => {
    if (i >= campus.load.length) {
      return `<div class="chart-slot" data-empty title="${month} has no reading"><span class="bar" aria-hidden="true"></span><span class="chart-month">${month}</span><span class="sr-only">No reading</span></div>`;
    }
    const value = campus.load[i];
    return `<button type="button" class="chart-slot" data-month="${i}" aria-label="${month}, ${number.format(value)} kilowatt hours" style="--bar:${value / chartMax}"><span class="bar" aria-hidden="true"></span><span class="chart-month">${month}</span></button>`;
  }).join("");
  $$("#chart button").forEach(button=>{
    const i=+button.dataset.month;
    button.addEventListener("pointerenter", ()=>updateMonth(i));
    button.addEventListener("focus", ()=>updateMonth(i));
    button.addEventListener("click", ()=>updateMonth(i));
  });
  updateMonth(campus.load.indexOf(max));
  if (!reduced.matches && globalThis.gsap) gsap.fromTo("#chart button .bar", {scaleY:.08,opacity:.35}, {scaleY:1,opacity:1,duration:.55,stagger:.025,ease:"power3.out",overwrite:true});
  experiments.heat.month=Math.min(experiments.heat.month,campus.load.length-1);
  renderExperiment();
}

function range(id, label, val, min, max, step, unit) {
  return `<div class="exp-field"><label for="${id}">${label}<output id="${id}-out" for="${id}">${number.format(val)}${unit}</output></label>
    <input type="range" id="${id}" name="${id}" min="${min}" max="${max}" step="${step}" value="${val}" data-unit="${unit}"></div>`;
}

function controls() {
  const v = experiments[mode];
  if (mode === "lighting") return range("count","Fixtures",v.count,0,500,5,"") + range("hours","Operating hours in period",v.hours,0,4000,100," h");
  if (mode === "heat") {
    return `<label class="exp-field"><span>Recorded month</span><select name="month">
      ${campus.load.map((_,i)=>`<option value="${i}" ${i===v.month?"selected":""}>${fullMonths[i]} ${campus.year}</option>`).join("")}
      </select></label>` + range("delta","Temperature increase",v.delta,0,6,.5," °C") + range("sensitivity","Assumed cooling sensitivity",v.sensitivity,0,100,1," kWh/day/°C");
  }
  return range("keep","Keep in service",v.keep,0,100,1," fixtures") + range("elsewhere","Reuse elsewhere",v.elsewhere,0,100-v.keep,1," fixtures");
}

function summarize() {
  const v=experiments[mode];
  if (mode === "lighting") {
    const kwh = v.count * (40 - 24) * v.hours / 1000;
    const emissions = campus.ef ? ` · ${carbon.format(kwh * campus.ef.value / 1000)} t ${campus.ef.gasBasis} avoided using the workspace grid factor` : " · Grid factor unavailable";
    return { label:"Estimated electricity saved", amount:kwh, unit:"kWh", result:`${number.format(kwh)} kWh avoided${emissions}`,
      formula:`${v.count} fixtures × 16 W less × ${number.format(v.hours)} h ÷ 1,000${emissions}.`,
      cues:{mode,amount:kwh,count:v.count} };
  }
  if (mode === "heat") {
    const added=v.delta*v.sensitivity*campus.days[v.month];
    const baseline=campus.load[v.month];
    return { label:"Additional cooling electricity", amount:added, unit:"kWh", result:`${number.format(added)} kWh added in ${fullMonths[v.month]}`,
      formula:`${v.delta} °C × ${v.sensitivity} kWh/day/°C × ${campus.days[v.month]} days. Month total changes from ${number.format(baseline)} to ${number.format(baseline+added)} kWh.`,
      cues:{mode,amount:added,delta:v.delta} };
  }
  const recycled = 100-v.keep-v.elsewhere;
  return { label:"Fixtures kept or reused", amount:v.keep+v.elsewhere, unit:"of 100", result:`${v.keep+v.elsewhere} fixtures kept or reused`,
    formula:`${v.keep} kept, ${v.elsewhere} reused elsewhere, ${recycled} sent for recycling. No electricity or carbon savings are assigned to these counts.`,
    cues:{mode,amount:v.keep+v.elsewhere,keep:v.keep,elsewhere:v.elsewhere} };
}

function updateExperiment(animate = false) {
  summary=summarize();
  const info=modeCopy[mode];
  $("#exp-label").textContent=summary.label;
  $("#exp-unit").textContent=summary.unit;
  $("#exp-formula").textContent=summary.formula;
  $("#note-heading").textContent=info.name;
  $("#note-source").textContent=`${campus.title} · ${period(campus)} · ${notes[campus.id].badge}`;
  $("#note-result").textContent=summary.result;
  $("#note-verify").textContent=info.verify;
  $("#model-layer").textContent=info.layer;
  model?.update(summary.cues);
  const amount=$("#exp-amount");
  resultTween?.kill();
  if(animate && globalThis.gsap && !reduced.matches) {
    const state={amount:Number(amount.textContent.replaceAll(",","")) || 0};
    resultTween=gsap.to(state,{amount:summary.amount,duration:.32,ease:"power2.out",onUpdate:()=>{amount.textContent=number.format(state.amount);}});
  } else amount.textContent=number.format(summary.amount);
}

function renderExperiment() {
  const info = modeCopy[mode];
  $$("[data-mode]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.mode===mode)));
  $("#experiment").innerHTML = `
    <h3>${info.name}</h3><p>${info.prompt}</p>
    <form id="exp" class="exp-fields">${controls()}</form>
    <div class="exp-result">
      <p class="eyebrow" id="exp-label"></p>
      <div class="exp-result-value"><strong id="exp-amount"></strong><b id="exp-unit"></b></div>
      <p id="exp-formula"></p>
    </div>
    <span id="exp-announcement" class="sr-only" role="status"></span>
    <button id="exp-reset" type="button" class="exp-reset">Reset assumptions</button>`;
  const form = $("#exp");
  form.addEventListener("submit", event=>event.preventDefault());
  form.addEventListener("input", ({target})=>{
    const v = experiments[mode];
    v[target.name]=Number(target.value);
    if(mode==="reuse") {
      const other=form.elements.elsewhere;
      other.max=100-v.keep;
      v.elsewhere=Math.min(v.elsewhere,Number(other.max));
      other.value=v.elsewhere;
    }
    for(const input of form.querySelectorAll("input")) {
      $("#" + input.id + "-out").textContent=number.format(Number(input.value))+input.dataset.unit;
    }
    updateExperiment(true);
  });
  form.addEventListener("change",()=>{ $("#exp-announcement").textContent = summary.result; });
  $("#exp-reset").addEventListener("click",()=>{
    experiments[mode]={...defaults[mode]};
    renderExperiment();
    $("#exp-reset").focus();
  });
  updateExperiment();
}

function downloadDecision() {
  const info=modeCopy[mode];
  const factor=mode==="lighting"&&campus.ef
    ? `Grid factor: ${campus.ef.value} ${campus.ef.units}, ${campus.ef.source}.` : "";
  const content=["SYNERGY FIELD LAB",info.name,
    `Data: ${campus.title} · ${period(campus)} · ${notes[campus.id].badge}`,
    `Modeled result: ${summary.result}`,
    `Calculation: ${summary.formula}`,factor,
    `Scope: ${notes[campus.id].limit}`,`Verification: ${info.verify}`,publishedWorkspace+campus.id].filter(Boolean).join("\r\n\r\n");
  const url=URL.createObjectURL(new Blob([content], {type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download=`synergy-${campus.id}-${mode}.txt`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

function installMotion() {
  if (!globalThis.gsap || !globalThis.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)",()=>{
    gsap.from(".hero-copy > *",{y:24,opacity:0,duration:.78,stagger:.08,ease:"power3.out",clearProps:"transform,opacity"});
    for(const section of $$("[data-reveal]")) {
      gsap.from(section,{y:26,opacity:0,duration:.7,ease:"power3.out",scrollTrigger:{trigger:section,start:"top 94%",once:true},clearProps:"transform,opacity"});
    }
    gsap.to(".reading-progress",{scaleX:1,ease:"none",scrollTrigger:{start:0,end:"max",scrub:true}});
    if (matchMedia("(min-width: 761px)").matches) {
      gsap.to("#hero-image",{yPercent:10,scale:1.025,ease:"none",scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:.55}});
    }
  });
}

async function loadModel() {
  try {
    const {createModel}=await import("./campus-model.js?v=2");
    model=createModel($("#model-stage"), {
      spin:$("#model-turn"),
      floors:$("#model-floors"),
      motion:reduced
    });
    if (!$("#campus-experiment").hidden) {
      model.setCampus(campus.id);
      model.update(summary.cues);
    }
  } catch {
    $("#model-stage").removeAttribute("data-ready");
  }
}
$$("[data-campus]").forEach(button=>button.addEventListener("click",()=>setCampus(button.dataset.campus)));
$$("[data-mode]").forEach(button=>button.addEventListener("click",()=>{ mode=button.dataset.mode;renderExperiment(); }));
$("#download").addEventListener("click",downloadDecision);
showCampusPhotos();
$$("[data-hero-scene]").forEach(button=>button.addEventListener("click",()=>selectHeroScene(button.dataset.heroScene)));
const menu = $(".field-menu");
menu.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{menu.open=false;}));
menu.addEventListener("keydown", event=>{
  if(event.key==="Escape") { menu.open=false; menu.querySelector("summary").focus(); }
});
$("#model-campus").addEventListener("change", event => setCampus(event.currentTarget.value));
const requestedCampuses = new URLSearchParams(location.search).getAll("campus");
const requestedCampus = requestedCampuses[0];
if (requestedCampuses.length > 1 || (requestedCampuses.length && !campusRecords.some(record => record.id === requestedCampus))) {
  const status = $("#campus-url-status");
  status.hidden = false;
  status.textContent = "This link has an invalid campus. Choose VKU, JNU Ara or KMUTNB to load its data.";
  $("#campus-evidence").hidden = true;
  $("#campus-experiment").hidden = true;
  $("#model-campus").value = "";
  $$("[data-campus]").forEach(button => button.setAttribute("aria-pressed", "false"));
  $$("[data-workspace]").forEach(link => { link.href = "./workspace.html#choose"; });
} else setCampus(requestedCampus ?? campus.id);
installMotion();
if("IntersectionObserver" in window) {
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadModel();}
  },{rootMargin:"150px"});
  observer.observe($("#model"));
} else loadModel();
