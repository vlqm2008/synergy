// No uploaded documents are transmitted or persisted.
let busy = false;
async function billText(file) {
  if (file.size > 15e6) throw Error("Limit each file to 15 MB.");
  let text = "",
    canvas = document.createElement("canvas");
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("../vendor/pdf.min.mjs");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "./vendor/pdf.worker.min.mjs",
      document.baseURI,
    ).href;
    const doc = await pdf.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
    }).promise;
    try {
      for (let i = 1; i <= Math.min(3, doc.numPages); i++) {
        const p = await doc.getPage(i),
          content = await p.getTextContent();
        text += " " + content.items.map((x) => x.str).join(" ");
        if (i === 1 && !/kwh/i.test(text)) {
          const base = p.getViewport({ scale: 1 }),
            view = p.getViewport({
              scale: Math.min(2.5, 2200 / Math.max(base.width, base.height)),
            });
          canvas.width = view.width;
          canvas.height = view.height;
          await p.render({
            canvasContext: canvas.getContext("2d"),
            viewport: view,
          }).promise;
        }
      }
    } finally {
      await doc.destroy();
    }
    if (/kwh/i.test(text)) return text;
  } else {
    const bmp = await createImageBitmap(file),
      scale = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    canvas.width = bmp.width * scale;
    canvas.height = bmp.height * scale;
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
  }
  await library("tesseract.min.js");
  const base = new URL("./vendor/", document.baseURI).href;
  const worker = await Tesseract.createWorker("eng", 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "tesseract-core-lstm.wasm.js",
    langPath: base,
    cacheMethod: "none",
    workerBlobURL: false,
  });
  try {
    return text + " " + (await worker.recognize(canvas)).data.text;
  } finally {
    await worker.terminate();
  }
}
function billDialog() {
  const d = campusData(),
    modal = $("#modal");
  // The form runs January to December, so prefill the latest year by calendar month, never by position.
  const fillYear = monthOf(d, d.load.length - 1).year;
  const fill = months.map((_, month) => d.load.find((__, j) => monthOf(d, j).year === fillYear && monthOf(d, j).month === month));
  const filled = fill.findIndex((v) => v === undefined);
  const fillCount = filled < 0 ? 12 : filled;
  modal.innerHTML = `<form id="billform"><div class="line"><h2>${d.title} · Monthly electricity</h2><button type="button" aria-label="Close" onclick="this.closest('dialog').close()">${I("x")}</button></div>
<p>Edit the readings or import a file. Documents stay on this device. Confirm the bill period and decimal separators before applying. Data expires on refresh.</p>
<div class="line"><a href="#" id="tmpl">${I("download")} CSV template</a><span class="pill done">Local processing</span></div>
<label>CSV, monthly PDF or image<input type="file" id="billFile" accept=".csv,.pdf,.png,.jpg,.jpeg" multiple></label>
<small>One bill per PDF. Reads the first three pages of text or scans the first page in English. OCR needs the hosted site. Up to 12 files.</small>
<div id="billmsg" role="status"></div>
<div class="billFields"><label>Year<input id="cy" required type="number" min="2000" max="2100" value="${fillYear}"></label><label>Months from January<select id="count">${list([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], fillCount)}</select></label></div>
<div id="bvals" class="billFields">${months.map((m, i) => `<label>${m} · kWh<input required type="number" min="0" max="1000000000" step="any" id="b${i}" value="${fill[i] ?? ""}"></label>`).join("")}</div>
<p>Use a continuous January–December series or a partial year starting in January. Changing the source year disables the weather model.</p><button class="primary" id="confirmBill">Confirm readings</button></form>`;
  const count = $("#count"),
    year = $("#cy"),
    msg = $("#billmsg"),
    input = $("#billFile"),
    form = $("#billform");
  function resize() {
    months.forEach((_, i) => {
      let f = $("#b" + i);
      f.disabled = i >= +count.value;
      f.parentElement.hidden = f.disabled;
    });
  }
  resize();
  count.onchange = resize;
  $("#tmpl").onclick = (e) => {
    e.preventDefault();
    downloadRows(active + "-bills", [
      ["month", "kwh"],
      ...fill.slice(0, fillCount).map((v, i) => [fillYear + "-" + pad(i + 1), v]),
    ]);
  };
  input.onchange = async () => {
    const files = Array.from(input.files);
    if (!files.length) return;
    if (files.length > 12) {
      msg.textContent = "Choose at most 12 files.";
      return;
    }
    const confirm = $("#confirmBill");
    input.disabled = confirm.disabled = true;
    busy = true;
    try {
      if (files.length === 1 && /\.csv$/i.test(files[0].name)) {
        if (files[0].size > 100000)
          throw Error("Use a monthly CSV under 100 KB.");
        let [header, ...lines] = (await files[0].text())
          .trim()
          .split(/\r?\n/)
          .map((x) => x.replaceAll('"', "").trim());
        let rows = lines.map((l) => l.split(","));
        const y = Number(rows[0]?.[0].slice(0, 4));
        if (
          header.toLowerCase() !== "month,kwh" ||
          !rows.length ||
          rows.length > 12 ||
          y < 2000 ||
          y > 2100 ||
          rows.some(
            ([k, v, ...extra], i) =>
              extra.length ||
              k !== y + "-" + pad(i + 1) ||
              !/^\d+(?:\.\d+)?$/.test(v) ||
              +v > 1e9,
          )
        )
          throw Error(
            "Use the two template columns, starting with YYYY-01. No gaps or thousands separators.",
          );
        if (!form.isConnected) return;
        year.value = y;
        count.value = rows.length;
        resize();
        rows.forEach(([, v], i) => ($("#b" + i).value = v));
        msg.textContent = "CSV loaded. Review and confirm.";
      } else {
        if (location.protocol === "file:")
          throw Error(
            "Open the hosted website for PDF and OCR, or import a CSV here.",
          );
        for (const [j, f] of files.entries()) {
          if (!form.isConnected || !modal.open) return;
          msg.textContent =
            "Reading bill " + (j + 1) + " of " + files.length + "…";
          const t = await billText(f);
          if (!form.isConnected || !modal.open) return;
          let values = [
            ...new Set(
              [...t.matchAll(/(\d[\d.,]*)\s*k\s*w\s*h\b/gi)]
                .map((x) => Number(x[1].replaceAll(",", "")))
                .filter((x) => x > 0 && x <= 1e9),
            ),
          ].slice(0, 12);
          let box = document.createElement("div");
          box.className = "candidate";
          let name = document.createElement("small");
          name.textContent = f.name;
          box.append(name);
          if (values.length) {
            let mo = document.createElement("select");
            mo.setAttribute("aria-label", "Bill month");
            mo.innerHTML = options(
              Object.fromEntries(months.map((m, i) => [i, m])),
              j,
            );
            let val = document.createElement("select");
            val.setAttribute("aria-label", "Detected kWh");
            val.innerHTML = options(
              Object.fromEntries(values.map((x) => [x, x + " kWh"])),
              values[0],
            );
            let btn = document.createElement("button");
            btn.type = "button";
            btn.textContent = "Use";
            btn.onclick = () => {
              count.value = Math.max(+count.value, +mo.value + 1);
              resize();
              $("#b" + mo.value).value = val.value;
              btn.textContent = "Applied";
            };
            box.append(mo, val, btn);
          } else box.append("No readable kWh total. Enter it manually.");
          msg.before(box);
        }
        msg.textContent =
          "Choose the correct month and total for each bill, then select Use. Unchanged months retain their original values.";
      }
    } catch (e) {
      msg.textContent =
        e.message?.startsWith("Use ") ||
        e.message?.startsWith("Limit ") ||
        e.message?.startsWith("Open ")
          ? e.message
          : "Could not read the file. Try the CSV template or enter readings manually.";
    } finally {
      busy = false;
      input.disabled = confirm.disabled = false;
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    const load = Array.from(
      { length: +count.value },
      (_, i) => +$("#b" + i).value,
    );
    if (!sum(load)) {
      msg.textContent = "Enter at least one positive reading.";
      return;
    }
    overrides[active] = sessionDataset(network[active], load, +year.value);
    modal.close();
    render();
    toast("Session readings applied");
  };
  modal.showModal();
  modal.scrollTop = 0;
}
