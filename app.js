const $ = id => document.getElementById(id);
let siteData = [];
let currentFileName = "";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}
function percent(value, denominator) {
  return denominator ? (100 * value / denominator).toFixed(1) + "%" : "—";
}
function renderTable(id, headers, rows) {
  $(id).innerHTML =
    "<thead><tr>" + headers.map(h => `<th>${escapeHtml(h)}</th>`).join("") + "</tr></thead>" +
    "<tbody>" + rows.map(row => "<tr>" + row.map(cell => `<td>${cell}</td>`).join("") + "</tr>").join("") + "</tbody>";
}
function showError(message) {
  $("errorMessage").textContent = message;
  $("errorMessage").hidden = false;
}
function clearError() {
  $("errorMessage").hidden = true;
  $("errorMessage").textContent = "";
}

// Small RFC-4180-compatible CSV parser, so CSV files also work without the spreadsheet library.
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (quoted) {
      if (ch === '"' && next === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  if (!rows.length) return [];
  const headers = rows.shift().map(h => h.replace(/^\uFEFF/, "").trim());
  return rows.filter(r => r.some(v => String(v).trim() !== "")).map(r =>
    Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""]))
  );
}

function analyze(records) {
  const mtb = records.filter(r => String(r.Profile_id ?? "").trim().toUpperCase() === "MTB");
  if (!mtb.length) throw new Error("No records with Profile_id = MTB were found. Please check that the uploaded file contains the expected columns.");

  let valid = 0, invalid = 0, errors = 0, indeterminate = 0, other = 0, detected = 0, notDetected = 0;
  const labs = new Map();

  mtb.forEach(record => {
    const status = String(record.Test_status ?? "").trim();
    const result = String(record.Test_result ?? "").trim();
    const statusKey = status.toLowerCase();
    const resultKey = result.toLowerCase();

    if (statusKey === "valid") valid++;
    else if (statusKey === "invalid") invalid++;
    else if (statusKey === "indeterminate") indeterminate++;
    else if (/^error/i.test(status)) errors++;
    else other++;

    if (resultKey === "detected") detected++;
    else if (resultKey === "not detected") notDetected++;

    const lab = String(record.Lab_name ?? "").trim() || "Unspecified lab";
    if (!labs.has(lab)) labs.set(lab, {
      lab, total: 0, valid: 0, invalid: 0, errors: 0,
      indeterminate: 0, detected: 0, notDetected: 0, other: 0
    });
    const site = labs.get(lab);
    site.total++;
    if (statusKey === "valid") site.valid++;
    else if (statusKey === "invalid") site.invalid++;
    else if (statusKey === "indeterminate") site.indeterminate++;
    else if (/^error/i.test(status)) site.errors++;
    else site.other++;
    if (resultKey === "detected") site.detected++;
    else if (resultKey === "not detected") site.notDetected++;
  });

  const total = mtb.length;
  const siteCount = labs.size;
  const metrics = [
    ["Total MTB tests", total.toLocaleString("en-IN"), "All rows with Profile_id = MTB", ""],
    ["Total sites / labs", siteCount.toLocaleString("en-IN"), "Unique Lab_name values", ""],
    ["Valid tests", valid.toLocaleString("en-IN"), percent(valid, total) + " of all MTB tests", "green"],
    ["MTB detected", detected.toLocaleString("en-IN"), percent(detected, valid) + " of valid MTB tests", "accent"],
    ["MTB not detected", notDetected.toLocaleString("en-IN"), percent(notDetected, valid) + " of valid MTB tests", ""],
    ["Invalid tests", invalid.toLocaleString("en-IN"), "Test_status = Invalid", ""],
    ["Error tests", errors.toLocaleString("en-IN"), "Test_status begins with Error", ""],
    ["Indeterminate", indeterminate.toLocaleString("en-IN"), "Test_status = Indeterminate", ""],
    ["MTB detection rate", percent(detected, valid), "Detected ÷ Valid × 100", "accent"]
  ];
  $("metricGrid").innerHTML = metrics.map(([label, value, detail, style]) =>
    `<article class="metric ${style}"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-detail">${detail}</div></article>`
  ).join("");

  renderTable("resultTable",
    ["MTB result", "Count", "Percentage of valid MTB tests"],
    [
      ["Detected", detected.toLocaleString("en-IN"), percent(detected, valid)],
      ["Not Detected", notDetected.toLocaleString("en-IN"), percent(notDetected, valid)],
      ["Other / blank result among valid tests", Math.max(0, valid - detected - notDetected).toLocaleString("en-IN"), percent(Math.max(0, valid - detected - notDetected), valid)]
    ]
  );

  siteData = [...labs.values()].sort((a, b) => b.total - a.total || a.lab.localeCompare(b.lab));
  $("reportMeta").textContent = `${total.toLocaleString("en-IN")} MTB records · ${siteCount} sites · Source: ${currentFileName}`;
  renderSites();
  $("dashboard").classList.remove("hidden");
  $("dashboard").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSites() {
  const query = $("siteSearch").value.trim().toLowerCase();
  const visible = siteData.filter(site => site.lab.toLowerCase().includes(query));
  $("siteCount").textContent = `${visible.length} of ${siteData.length} sites`;
  renderTable("siteTable",
    ["Site / Lab", "MTB total", "Valid", "Detected", "Not detected", "Invalid", "Error", "Indeterminate", "Other", "Valid-test rate", "MTB detection rate"],
    visible.map(site => [
      escapeHtml(site.lab), site.total.toLocaleString("en-IN"), site.valid.toLocaleString("en-IN"),
      site.detected.toLocaleString("en-IN"), site.notDetected.toLocaleString("en-IN"),
      site.invalid.toLocaleString("en-IN"), site.errors.toLocaleString("en-IN"),
      site.indeterminate.toLocaleString("en-IN"), site.other.toLocaleString("en-IN"),
      percent(site.valid, site.total), percent(site.detected, site.valid)
    ])
  );
}

async function loadFile(file) {
  clearError();
  if (!file) return;
  currentFileName = file.name;
  $("fileStatus").textContent = `Reading ${file.name}…`;
  try {
    const extension = file.name.split(".").pop().toLowerCase();
    let records;
    if (extension === "csv") {
      records = parseCsv(await file.text());
    } else if (["xls", "xlsx"].includes(extension)) {
      if (!window.XLSX) throw new Error("Excel reader could not load. Check your internet connection, then reload the website. CSV upload is available without this library.");
      const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      records = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });
    } else {
      throw new Error("Please upload a .csv, .xls or .xlsx file.");
    }
    if (!records.length) throw new Error("The uploaded file appears to be empty.");
    const required = ["Lab_name", "Profile_id", "Test_status", "Test_result"];
    const headers = Object.keys(records[0]);
    const missing = required.filter(key => !headers.includes(key));
    if (missing.length) throw new Error("Required column(s) not found: " + missing.join(", ") + ". Please upload your AllTests export.");
    analyze(records);
    $("fileStatus").textContent = `Loaded ${file.name} · ${records.length.toLocaleString("en-IN")} total rows`;
  } catch (error) {
    $("dashboard").classList.add("hidden");
    $("fileStatus").textContent = "Could not analyze this file.";
    showError(error.message || "An unexpected error occurred while reading the report.");
  }
}

function exportCsv() {
  const headers = ["Lab_name", "MTB total", "Valid", "Detected", "Not Detected", "Invalid", "Error", "Indeterminate", "Other status", "Valid-test rate %", "MTB detection rate %"];
  const rows = siteData.map(site => [
    site.lab, site.total, site.valid, site.detected, site.notDetected,
    site.invalid, site.errors, site.indeterminate, site.other,
    site.total ? (100 * site.valid / site.total).toFixed(1) : "",
    site.valid ? (100 * site.detected / site.valid).toFixed(1) : ""
  ]);
  const csv = [headers, ...rows].map(row => row.map(value =>
    '"' + String(value ?? "").replace(/"/g, '""') + '"'
  ).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "MTB_Site_Performance_Summary.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

$("fileInput").addEventListener("change", event => loadFile(event.target.files[0]));
$("siteSearch").addEventListener("input", renderSites);
$("exportBtn").addEventListener("click", exportCsv);
$("resetBtn").addEventListener("click", () => {
  $("fileInput").value = "";
  $("fileStatus").textContent = "No report uploaded yet.";
  $("dashboard").classList.add("hidden");
  clearError();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
const dropzone = $("dropzone");
["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, event => {
  event.preventDefault(); dropzone.classList.add("dragover");
}));
["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, event => {
  event.preventDefault(); dropzone.classList.remove("dragover");
}));
dropzone.addEventListener("drop", event => loadFile(event.dataTransfer.files[0]));

let installPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("installBtn").hidden = false;
});
$("installBtn").addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  $("installBtn").hidden = true;
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
