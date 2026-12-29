// Neuro-Symbolic Campus Energy & Carbon Advisor: Deterministic Allowlisted Tools + Optional Opt-In Gemini Explanation
function agentUI(d, s, r) {
  const efMeta = activeEfMeta(d, s);
  return `
    <div class="split assistant">
      <article class="panel">
        <div class="line">
          <h2>Deterministic &amp; Gemini Energy Advisor</h2>
          <span class="tag tag-reported">Tool-grounded</span>
        </div>
        <p>Every calculation executes locally against audited <code>energy.js</code> functions and leaves your saved scenario unchanged. Works 100% offline in Local mode.</p>

        <div class="scanrow" role="group" aria-label="Allowlisted analysis tools">
          <button type="button" onclick="advisor.preset('audit')">Next-month forecast &amp; peak</button>
          <button type="button" onclick="advisor.preset('carbon')">Scope-2 carbon &amp; target</button>
          <button type="button" onclick="advisor.preset('climate')">+2 °C hotter-month test</button>
          <button type="button" onclick="advisor.preset('circular')">Circular lighting trade-off</button>
          <button type="button" onclick="advisor.preset('solar')">Check solar yield</button>
          <button type="button" onclick="advisor.preset('budget')">Test my target &amp; budget</button>
          <button type="button" onclick="advisor.preset('simulate')">Try 10% savings</button>
          <button type="button" onclick="advisor.preset('compare')">Compare campuses</button>
        </div>

        <label style="margin-top:10px">Ask a scenario or what-if question
          <textarea id="question" rows="3" maxlength="650" placeholder="e.g., What happens if we cut electricity use by 8% under a +2 °C hotter month, or how do VKU and JNU compare?"></textarea>
        </label>
        <div class="controls" style="margin-top:8px">
          <button type="button" class="solid" id="askAI" onclick="advisor.run()">Analyze scenario</button>
          ${go("plan", "Edit scenario inputs")}
          ${go("solar", "Inspect roofs")}
        </div>

        <p id="progressAI" role="status" style="margin-top:10px;font-weight:600;color:var(--ink)"></p>
        <div id="responseAI" style="color:var(--ink);font-size:13.5px"></div>
        <details id="evidenceWrap" open style="margin-top:8px">
          <summary>Reported &amp; tool-grounded outputs (source of truth)</summary>
          <div id="evidence" hidden></div>
        </details>
      </article>

      <article class="panel">
        <h2>Execution mode &amp; privacy boundary</h2>
        <label style="margin-top:8px">Analysis engine
          <select id="provider" aria-label="Analysis mode" onchange="advisor.mode()">
            <option value="local">Local deterministic advisor · offline, no API key</option>
            <option value="cloud">Gemini Cloud API · explicit opt-in &amp; personal key</option>
            <option value="nano">Gemini Nano · on-device Chrome AI</option>
          </select>
        </label>

        <div id="cloudInfo" hidden style="margin-top:10px">
          <label class="check-row">
            <input type="checkbox" id="cloudOptIn" onchange="advisor.updatePayloadPreview()" />
            <span><b>Explicit cloud opt-in:</b> I authorize sending my question and the sanitized aggregate summary below to Google Gemini API. No raw bills, roof polygons, coordinates or private documents are transmitted.</span>
          </label>
          <label style="margin-top:8px">Google AI Studio session key
            <input type="password" id="personal" autocomplete="off" spellcheck="false" placeholder="Paste temporary restricted API key (never stored)" />
          </label>
          <div class="controls" style="margin-top:8px">
            <button type="button" onclick="advisor.clear()">Clear key</button>
            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get AI Studio key ↗</a>
          </div>
          <details style="margin-top:10px" open>
            <summary>Inspect exact outbound payload sent to Gemini Cloud</summary>
            <pre id="payloadPreview">Opt in and run an analysis to inspect the exact JSON payload.</pre>
          </details>
        </div>

        <p id="nanoInfo" hidden style="margin-top:10px">Runs locally inside compatible desktop Chrome builds with Prompt API enabled. May download an on-device model on first use.</p>
        <p id="localInfo" style="margin-top:10px">Local mode parses your question or preset on-device, executes the allowlisted calculation tool, and formats a cited engineering summary with zero network requests.</p>

        <div class="form-section">
          <h3>Active context · ${escapeHtml(d.title)}</h3>
          <dl class="meta-list" style="margin-top:6px">
            <div><dt>Data status</dt><dd>${statusBadgeHtml(d)} (${period(d)})</dd></div>
            <div><dt>Baseline load</dt><dd>${fmt(r.base, 0)} kWh</dd></div>
            <div><dt>Rooftop PV</dt><dd>${s.roof ? `${fmt(s.roof, 0)} m² usable (${s.poly.length ? "map estimate" : "manual assumption"})` : "Not added"}</dd></div>
            <div><dt>Grid factor</dt><dd>${escapeHtml(efMeta.label)}</dd></div>
          </dl>
          <small style="display:block;margin-top:8px">Advisory decision support only. Always verify against sub-metered measurements before procurement.</small>
        </div>
      </article>
    </div>
  `;
}

const advisor = (() => {
  const presets = {
    audit: "Which month had the highest daily consumption and what is the next-month forecast?",
    carbon: "Evaluate Scope-2 operational emissions, factor provenance and gap to our reduction target.",
    climate: "Stress-test consumption under a +2 °C hotter month and check cooling schedule mitigation.",
    circular: "Compare lighting kWh savings and circular fixture retention, reuse and recycling balance.",
    solar: "Evaluate rooftop solar potential, direct self-consumption and uncredited surplus.",
    budget: "Can this campus meet our grid reduction goal within the available roof and budget?",
    simulate: "Simulate a 10% efficiency improvement.",
    compare: "Compare VKU and JNU on their overlapping months.",
  };

  function mode() {
    const m = $("#provider").value;
    for (const k of ["local", "nano", "cloud"]) {
      if ($("#" + k + "Info")) $("#" + k + "Info").hidden = k !== m;
    }
    if (m !== "cloud" && $("#personal")) $("#personal").value = "";
    updatePayloadPreview();
  }

  function updatePayloadPreview(payloadObj = null) {
    const box = $("#payloadPreview");
    if (!box) return;
    if (payloadObj) {
      box.textContent = JSON.stringify(payloadObj, null, 2);
      return;
    }
    const d = campusData();
    box.textContent = JSON.stringify(
      {
        notice: "Preview only — no roof polygons, coordinates, or raw bills included",
        campus: d.title,
        period: period(d),
        dataStatus: d.kind,
        question: $("#question")?.value?.trim() || "(enter question)",
      },
      null,
      2
    );
  }

  // Deterministic local intent router when user types a custom question without cloud AI
  function inferLocalPlan(q, preset) {
    if (preset && Object.hasOwn(presets, preset)) {
      return preset === "simulate" ? { tool: "simulate", cut: 10 } : { tool: preset };
    }
    const text = String(q || "").toLowerCase();
    const pctMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
    const degMatch = text.match(/\+?\s*(\d+(?:\.\d+)?)\s*°?\s*c\b/i);
    if (/compare|three|3\s*campus|jnu|kmutnb|across\s*site/i.test(text)) return { tool: "compare" };
    if (/circular|fixture|recycl|reuse|dispos|led|watt/i.test(text)) return { tool: "circular" };
    if (/hot|heat|climate|warmer|cooling\s*sens|°c|\bdeg/i.test(text)) {
      return { tool: "climate", deltaTempC: degMatch ? Math.min(8, +degMatch[1]) : 2 };
    }
    if (/what\s*if|simulat|try\s+\d|cut.*by|reduc.*by/i.test(text) && pctMatch) {
      return { tool: "simulate", cut: Math.min(100, +pctMatch[1]) };
    }
    if (/carbon|co2|emission|factor|net-?zero|scope\s*2/i.test(text)) return { tool: "carbon" };
    if (/budget|cost|payback|target|goal|how\s*many\s*panel|how\s*many\s*module/i.test(text)) return { tool: "budget" };
    if (/solar|pv|roof|panel|shade|irradiance/i.test(text)) return { tool: "solar" };
    return { tool: "audit" };
  }

  function calculate(plan) {
    const d = campusData(),
      s = { ...state() },
      tool = plan?.tool;
    if (!Object.hasOwn(presets, tool)) throw Error("plan");
    const round = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Number(Number(x).toFixed(2)));
    const efMeta = activeEfMeta(d, s);
    const facts = {
      campus: d.title,
      period: period(d),
      dataStatus: d.kind,
      scope: d.scope,
    };

    if (tool === "audit") {
      const f = auditFit(d),
        fc = forecastNextMonth(d);
      return {
        ...facts,
        totalPeriodKWh: round(_sum(d.load)),
        averageKWhPerDay: round(_sum(d.load) / _sum(d.days.slice(0, d.load.length))),
        peakDailyAverageMonth: monthName(d, f.peak),
        peakKWhPerDay: round(f.daily[f.peak]),
        nextMonthForecastPeriod: fc.nextMonthLabel,
        forecastMode: fc.isHistoricalReplay ? "Historical replay" : "Live forecast",
        nextMonthForecastKWh: round(fc.forecastKwh),
        winningForecastMethod: fc.winnerLabel,
        backtestSampleMonths: fc.sampleCount,
        expandingDailyMeanMAEKWh: round(fc.candidateMaeKwh),
        lastMonthBaselineMAEKWh: round(fc.baselineMaeKwh),
        limitedEvidenceWarning: fc.limitedEvidence,
      };
    }

    if (tool === "carbon") {
      const r = balance(d, s);
      const em = computeEmissions({
        baselineKwh: r.base,
        gridKwh: r.grid,
        ef: s.ef,
        targetPct: s.goal,
        gasBasis: efMeta.gas,
      });
      return {
        ...facts,
        emissionBoundary: em.boundary,
        gridFactorKgPerKWh: em.available ? em.ef : null,
        gasBasis: efMeta.gas,
        factorProvenance: efMeta.label,
        baselineTonnes: round(em.baselineTonnes),
        projectedTonnes: round(em.projectedTonnes),
        avoidedTonnes: round(em.avoidedTonnes),
        targetReductionPercent: s.goal,
        gapToTargetTonnes: round(em.gapToTargetTonnes),
      };
    }

    if (tool === "climate") {
      const f = auditFit(d);
      const sens = effectiveCoolingSensitivity(s, f);
      const dt = plan.deltaTempC != null && Number.isFinite(+plan.deltaTempC) && +plan.deltaTempC >= 0
        ? Math.min(8, +plan.deltaTempC)
        : (s.heatDeltaC > 0 ? s.heatDeltaC : 2);
      const totalDays = _sum(d.days.slice(0, d.load.length));
      const hs = computeHeatStress({
        baselineKwh: _sum(d.load),
        days: totalDays,
        deltaTempC: dt,
        coolingSensKwhPerDayC: sens.value,
        ef: s.ef,
        gasBasis: efMeta.gas,
        mitigationKw: s.heatSchedKw,
        mitigationHours: s.heatSchedHoursMonth * d.load.length,
        comfortChecked: s.heatComfortChecked,
      });
      return {
        ...facts,
        stressTemperatureDeltaC: dt,
        coolingSensitivityKWhPerDayC: round(sens.value),
        sensitivityBasis: sens.basis,
        addedCoolingKWh: round(hs.addedKwh),
        addedEmissionsTonnes: round(hs.addedCarbonTonnes),
        scheduleMitigationKWh: round(hs.mitigationKwh),
        comfortAndOccupancyChecked: hs.comfortChecked,
        netStressedKWh: round(hs.netAfterMitigationKwh),
      };
    }

    if (tool === "circular") {
      const act = evaluateOperationalAction(d, { ...s, actionMode: "lighting" });
      const circ = computeCircularInventory({
        originalCount: s.origFixtures,
        retainedInService: s.keptCount,
        reusedElsewhere: s.reusedCount,
        sentForRecycling: s.recycleCount,
        disposed: s.disposedCount,
        unknown: s.unknownCount,
        newUnits: s.newUnitsCount,
        massKgPerUnit: s.unitMassKg,
        destinationBasis: s.destBasis,
      });
      return {
        ...facts,
        lightingStrategy: s.lightOption,
        lightingSavedKWh: round(act.savedKwh),
        formula: act.formula,
        inventoryBalanced: circ.valid,
        originalFixtures: s.origFixtures,
        retainedInService: s.keptCount,
        reusedElsewhere: s.reusedCount,
        sentForRecyclingShipmentUnits: s.recycleCount,
        disposedUnits: s.disposedCount,
        newUnitsProcuredSeparately: s.newUnitsCount,
        recyclingShipmentKg: round(circ.massesKg?.sentForRecyclingShipmentKg),
        destinationEvidenceStatus: s.destBasis,
      };
    }

    if (tool === "compare") {
      const shared = sharedElectricityWindow(campusData("vku"), campusData("jnu"));
      return {
        comparisonRule: "Compare only the reported months shared by VKU and JNU. VKU covers the institution and JNU covers Ara Lot 1.",
        sharedPeriod: shared ? `${shared.start} to ${shared.end} (${shared.count} months)` : "No overlapping reported months",
        vkuKwh: shared?.vku ?? null,
        jnuKwh: shared?.jnu ?? null,
        illustrativeSites: illustrativeRows().map((row) => `${row.title} ${row.period}: ${round(row.kwh)} kWh (illustrative, not measured)`).join("; ") || null,
      };
    }

    if (tool === "simulate") {
      s.actionMode = "percent";
      for (const [k, max] of Object.entries({
        cut: 100,
        shade: 100,
        roof: 100000,
        use: 100,
      })) {
        if (plan[k] == null) continue;
        if (!Number.isFinite(plan[k]) || plan[k] < 0 || plan[k] > max) throw Error("plan");
        s[k] = plan[k];
      }
    }

    const r = balance(d, s);
    const data = {
      ...facts,
      usableRoofM2: s.roof,
      efficiencyPercent: round(r.cut),
      shadingPercent: s.shade,
      selfUsePercent: s.use,
      modules: r.panels,
      capacityKWp: round(r.kw),
      baselineKWh: round(r.base),
      operationalSavedKWh: round(r.saved),
      solarGeneratedKWh: round(r.pv),
      solarDirectUsedKWh: round(r.used),
      solarSurplusUncreditedKWh: round(r.excess),
      gridKWh: round(r.grid),
      gridReductionPercent: round(r.pct),
      avoidedTonnesEmissions: round(r.co2),
    };
    if (tool === "simulate") {
      data.originalGridKWh = round(balance(d, state()).grid);
    }
    if (tool === "budget") {
      const { need, best } = solve(d, s);
      Object.assign(data, {
        targetPercent: s.goal,
        requiredModules: need,
        fitsRoof: need !== null && need <= r.panels,
        currency: currency(),
        budget: s.budget || null,
        optimizedModules: best?.panels ?? null,
        optimizedEfficiencyPercent: round(best?.cut),
        optimizedCost: round(best?.capex),
        optimizedReductionPercent: round(best?.pct),
      });
    }
    return data;
  }

  function formatLocalNarrative(tool, data) {
    if (tool === "audit") {
      return `For ${data.campus} (${data.period}, ${data.dataStatus}), total consumption is ${fmt(data.totalPeriodKWh, 0)} kWh (${fmt(data.averageKWhPerDay, 1)} kWh/day), peaking in ${data.peakDailyAverageMonth} at ${fmt(data.peakKWhPerDay, 1)} kWh/day. Using chronological expanding-window backtesting (${data.backtestSampleMonths} held-out months, past inputs only), "${data.winningForecastMethod}" achieved the lower MAE and projects ${fmt(data.nextMonthForecastKWh, 0)} kWh for ${data.nextMonthForecastPeriod} (${data.forecastMode}). Next step: verify sub-circuit schedules before peak-month conditions recur.`;
    }
    if (tool === "carbon") {
      return data.gridFactorKgPerKWh == null
        ? `Scope-2 operational emissions are currently unavailable for ${data.campus} because no grid emission factor is set. Select an official national grid factor in Energy Audit or Scenario Planner to quantify baseline and avoided tonnes.`
        : `Under ${data.factorProvenance}, ${data.campus} purchased-electricity operational emissions fall from ${fmt(data.baselineTonnes, 2)} to ${fmt(data.projectedTonnes, 2)} t ${data.gasBasis} (avoiding ${fmt(data.avoidedTonnes, 2)} t ${data.gasBasis}). ${data.gapToTargetTonnes > 0 ? `A gap of ${fmt(data.gapToTargetTonnes, 2)} t ${data.gasBasis} remains to meet the ${data.targetReductionPercent}% target.` : `This meets the ${data.targetReductionPercent}% reduction target.`} Note: Scope-2 planning estimate only, not verified carbon neutrality.`;
    }
    if (tool === "climate") {
      return `Under a +${data.stressTemperatureDeltaC} °C hotter scenario (${data.coolingSensitivityKWhPerDayC} kWh/day/°C · ${data.sensitivityBasis}), cooling demand adds +${fmt(data.addedCoolingKWh, 0)} kWh${data.addedEmissionsTonnes != null ? ` (+${fmt(data.addedEmissionsTonnes, 2)} t)` : ""}. ${data.comfortAndOccupancyChecked ? `Occupancy-checked schedule trimming offsets ${fmt(data.scheduleMitigationKWh, 0)} kWh.` : "Complete the occupancy and comfort check before curtailing cooling schedules."}`;
    }
    if (tool === "circular") {
      return `Lighting strategy "${data.lightingStrategy}" (${data.formula}) saves ${fmt(data.lightingSavedKWh, 0)} kWh. Circular inventory (${data.destinationEvidenceStatus}): ${data.inventoryBalanced ? `balanced across ${data.originalFixtures} original units (${data.retainedInService} retained, ${data.reusedElsewhere} reused, ${data.sentForRecyclingShipmentUnits} sent for recycling${data.recyclingShipmentKg != null ? ` [${fmt(data.recyclingShipmentKg, 1)} kg shipment]` : ""}, ${data.disposedUnits} disposed) plus ${data.newUnitsProcuredSeparately} new units procured.` : "unbalanced — reconcile fixture counts in Scenario Planner."}`;
    }
    if (tool === "compare") {
      if (data.vkuKwh == null) return `${data.sharedPeriod}, so VKU and JNU cannot be compared.`;
      return `Over ${data.sharedPeriod}, VKU reported ${fmt(data.vkuKwh, 0)} kWh and JNU ${fmt(data.jnuKwh, 0)} kWh. VKU covers the whole institution and JNU one site meter (Ara Lot 1), so these totals do not rank the two campuses.${data.illustrativeSites ? ` For reference only: ${data.illustrativeSites}.` : ""}`;
    }
    if (tool === "budget") {
      return `To reach ${data.targetPercent}% grid reduction at ${data.campus}, ${data.requiredModules == null ? "current direct-use and shading caps cannot reach the target" : `${data.requiredModules} whole 400 W modules are needed (${data.fitsRoof ? "fits within" : "exceeds"} ${data.usableRoofM2} m² usable area)`}. ${data.optimizedCost != null ? `Within your ${data.currency} budget, the solver selects ${data.optimizedModules} modules + ${data.optimizedEfficiencyPercent}% operational reduction (${fmt(data.optimizedReductionPercent, 1)}% total reduction).` : "Add unit costs and a budget in Scenario Planner to run capital optimization."}`;
    }
    if (tool === "solar" && !data.modules) {
      return `No roof area is set for ${data.campus} yet, so solar output is 0 kWh. Choose a roof on the Solar Map or enter a usable area in Compare Actions, then ask again.`;
    }
    return `For ${data.campus} (${data.period}), a ${data.efficiencyPercent}% what-if operational reduction represents ${fmt(data.operationalSavedKWh, 0)} kWh of potential savings; combined with ${data.modules} solar modules (${fmt(data.solarDirectUsedKWh, 0)} kWh used on site, ${fmt(data.solarSurplusUncreditedKWh, 0)} kWh uncredited surplus), projected grid imports move from ${fmt(data.baselineKWh, 0)} to ${fmt(data.gridKWh, 0)} kWh (−${data.gridReductionPercent}%). Note: potential Scope-2 planning estimate — actual savings require implementation and sub-metered M&V.`;
  }

  async function run(preset) {
    const btn = $("#askAI"),
      status = $("#progressAI"),
      out = $("#responseAI"),
      proof = $("#evidence"),
      provider = $("#provider"),
      m = provider.value,
      q = $("#question").value.trim();
    if (btn.disabled) return;
    out.textContent = "";
    proof.hidden = true;
    if (!q && !preset) {
      status.textContent = "Enter a question or select an analysis tool above.";
      return;
    }
    let session;
    btn.disabled = provider.disabled = true;
    try {
      let plan = inferLocalPlan(q, preset),
        generate = null,
        model = "Local deterministic calculator";

      if (m === "cloud") {
        const optedIn = $("#cloudOptIn")?.checked;
        const key = $("#personal").value.trim();
        if (!optedIn) {
          status.textContent = "Check the explicit cloud opt-in box before transmitting to Gemini Cloud.";
          return;
        }
        if (!key) {
          status.textContent = "Enter a personal Gemini API key first.";
          return;
        }
        const root = "https://generativelanguage.googleapis.com/v1beta/";
        const request = async (path, body) => {
          if (!btn.isConnected || $("#personal").value.trim() !== key) throw Error("stop");
          const res = await fetch(root + path, {
            method: body ? "POST" : "GET",
            headers: {
              "x-goog-api-key": key,
              ...(body ? { "Content-Type": "application/json" } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
            credentials: "omit",
            redirect: "error",
            signal: AbortSignal.timeout(40000),
          });
          if (!res.ok) throw Error(String(res.status));
          return res.json();
        };
        status.textContent = "Checking available Gemini Flash models…";
        const list = await request("models?pageSize=100");
        model = list.models.find(
          (x) =>
            /^models\/gemini-[0-9.]+-flash(-lite)?$/.test(x.name) &&
            x.supportedGenerationMethods?.includes("generateContent")
        )?.name;
        if (!model) throw Error("model");
        generate = async (text, json) => {
          const res = await request(model + ":generateContent", {
            contents: [{ parts: [{ text }] }],
            generationConfig: {
              temperature: 0.1,
              ...(json ? { responseMimeType: "application/json" } : {}),
            },
          });
          const answer = res.candidates?.[0]?.content?.parts
            ?.filter((p) => !p.thought)
            .map((p) => p.text)
            .join("");
          if (!answer) throw Error("response");
          return answer;
        };
      } else if (m === "nano") {
        if (!window.LanguageModel || (await LanguageModel.availability()) === "unavailable") {
          throw Error("nano");
        }
        model = "Gemini Nano (on-device)";
        session = await LanguageModel.create({
          monitor(mon) {
            mon.addEventListener(
              "downloadprogress",
              (e) => (status.textContent = "Downloading Gemini Nano " + Math.round(e.loaded * 100) + "%")
            );
          },
        });
        generate = (text) => session.prompt(text);
      }

      if (generate) {
        status.textContent = "Selecting allowlisted calculation tool…";
        const routerPrompt =
          "Return ONLY a JSON object with tool equal to one of: audit, carbon, climate, circular, solar, budget, simulate, compare. For simulate only, optional numeric fields: cut (0-100), use (0-100), roof (0-100000), shade (0-100). For climate only, optional numeric field: deltaTempC (0-8). Question: " +
          JSON.stringify(q);
        const raw = await generate(routerPrompt, true);
        plan = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
      }

      if (!btn.isConnected) return;
      const data = calculate(plan);
      proof.hidden = false;
      proof.textContent = Object.entries(data)
        .map(([k, v]) => k.replace(/([a-z])([A-Z])/g, "$1 $2") + " · " + (v ?? "Unavailable"))
        .join("\n");

      const outboundPayload = { question: q, tool: plan.tool, results: data };
      updatePayloadPreview(outboundPayload);

      if (generate) {
        status.textContent = "Synthesizing explanation from tool-grounded calculator outputs…";
        const answer = await generate(
          "As a senior campus energy engineer, answer in English in under 130 words, plain text. Use ONLY the tool-grounded calculator results below. Never invent measurements, never annualize partial periods, never claim verified carbon offsets, and state one concrete verification step. Null means unavailable. " +
            JSON.stringify(outboundPayload)
        );
        out.textContent = answer;
      } else {
        out.textContent = formatLocalNarrative(plan.tool, data);
      }
      status.textContent = `${model} · Tool: ${plan.tool}`;
    } catch (e) {
      status.textContent =
        {
          400: "Check API key and request format.",
          403: "API key or Gemini service access denied.",
          429: "Gemini API quota exceeded.",
          nano: "Gemini Nano unavailable in this browser. Switch to Local deterministic mode.",
          model: "No compatible Gemini Flash model found for this key.",
          plan: "Unsupported calculation parameter.",
        }[e.message] || "Gemini request failed. Switch to Local deterministic mode for offline analysis.";
    } finally {
      session?.destroy();
      btn.disabled = provider.disabled = false;
    }
  }

  return {
    mode,
    run,
    updatePayloadPreview,
    clear() {
      if ($("#personal")) $("#personal").value = "";
      if ($("#progressAI")) $("#progressAI").textContent = "Session API key cleared from memory.";
    },
    preset(k) {
      if (!$("#askAI")?.disabled) {
        $("#question").value = presets[k];
        run(k);
      }
    },
  };
})();
