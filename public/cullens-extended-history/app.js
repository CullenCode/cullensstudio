(() => {
  "use strict";

  const PAGE_SIZE = 50;
  const fields = {
    playedAt: 0,
    year: 1,
    kind: 2,
    sourceSection: 3,
    title: 4,
    artistOrShow: 5,
    albumOrCollection: 6,
    spotifyUri: 7,
    durationMs: 8,
    skipped: 9,
    shuffle: 10,
    offline: 11,
    reasonStart: 12,
    reasonEnd: 13,
  };
  const byId = (id) => document.getElementById(id);
  const controls = {
    query: byId("query"),
    year: byId("year"),
    kind: byId("kind"),
    section: byId("section"),
    skipped: byId("skipped"),
    sort: byId("sort"),
  };
  const state = { records: [], matches: [], page: 1, metadata: null, timer: null };
  const formatNumber = new Intl.NumberFormat();

  function formatDuration(milliseconds) {
    const minutes = Math.floor(Math.max(0, milliseconds) / 60000);
    const hours = Math.floor(minutes / 60);
    return hours ? `${hours.toLocaleString()} hr ${minutes % 60} min` : `${minutes} min`;
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Unknown date"
      : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
  }

  function typeLabel(kind) {
    return ({ track: "Track", episode: "Podcast", audiobook: "Audiobook", other: "Other" })[kind] || "Other";
  }

  function showError(message) {
    const status = byId("status");
    status.className = "status error";
    status.textContent = message;
  }

  async function loadYear(year) {
    const response = await fetch(`./data/${year}.json.gz`);
    if (!response.ok) throw new Error(`Could not load the ${year} listening records (${response.status}).`);
    if (!("DecompressionStream" in window)) {
      throw new Error("This browser cannot unpack the history files. Please use a recent version of Chrome, Edge, Firefox, or Safari.");
    }
    const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
    const records = await new Response(stream).json();
    if (!Array.isArray(records)) throw new Error(`The ${year} listening file is invalid.`);
    return records;
  }

  function updateMetadata(metadata) {
    state.metadata = metadata;
    byId("record-count").textContent = formatNumber.format(metadata.recordCount);
    byId("listening-total").textContent = formatDuration(metadata.totalDurationMs);
    byId("date-range").textContent = `${new Date(metadata.rangeStart).getUTCFullYear()}–${new Date(metadata.rangeEnd).getUTCFullYear()}`;
    controls.year.replaceChildren(new Option("All years", ""));
    metadata.years.forEach((year) => controls.year.add(new Option(String(year), String(year))));
  }

  function activeFilters() {
    const query = controls.query.value.trim().toLocaleLowerCase();
    const year = controls.year.value;
    const kind = controls.kind.value;
    const section = controls.section.value;
    const skipped = controls.skipped.value;

    state.matches = state.records.filter((record) => {
      if (year && String(record[fields.year]) !== year) return false;
      if (kind && record[fields.kind] !== kind) return false;
      if (section && record[fields.sourceSection] !== section) return false;
      if (skipped === "yes" && record[fields.skipped] !== true) return false;
      if (skipped === "no" && record[fields.skipped] !== false) return false;
      if (query && ![
        record[fields.title],
        record[fields.artistOrShow],
        record[fields.albumOrCollection],
      ].some((value) => typeof value === "string" && value.toLocaleLowerCase().includes(query))) return false;
      return true;
    });

    const sort = controls.sort.value;
    state.matches.sort((a, b) => {
      if (sort === "oldest") return a[fields.playedAt].localeCompare(b[fields.playedAt]);
      if (sort === "longest") return b[fields.durationMs] - a[fields.durationMs];
      if (sort === "shortest") return a[fields.durationMs] - b[fields.durationMs];
      return b[fields.playedAt].localeCompare(a[fields.playedAt]);
    });
    state.page = Math.min(state.page, Math.max(1, Math.ceil(state.matches.length / PAGE_SIZE)));
    render();
  }

  function makeEntry(record) {
    const article = document.createElement("article");
    article.className = "entry";

    const date = document.createElement("div");
    date.className = "entry-date";
    date.textContent = `${formatDate(record[fields.playedAt])} · ${formatDuration(record[fields.durationMs])}`;

    const main = document.createElement("div");
    main.className = "entry-main";
    const titleRow = document.createElement("div");
    titleRow.className = "entry-title";
    const title = document.createElement("strong");
    const spotifyUri = record[fields.spotifyUri];
    const spotifyMatch = typeof spotifyUri === "string"
      ? spotifyUri.match(/^spotify:(track|episode|audiobook):([A-Za-z0-9]+)$/)
      : null;
    if (spotifyMatch) {
      const link = document.createElement("a");
      link.href = `https://open.spotify.com/${spotifyMatch[1]}/${spotifyMatch[2]}`;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = record[fields.title] || "Untitled listening record";
      titleRow.append(link);
    } else {
      title.textContent = record[fields.title] || "Untitled listening record";
      titleRow.append(title);
    }

    const type = document.createElement("span");
    type.className = `type type-${record[fields.kind]}`;
    type.textContent = typeLabel(record[fields.kind]);
    titleRow.append(type);
    const details = document.createElement("p");
    details.textContent = [record[fields.artistOrShow], record[fields.albumOrCollection]]
      .filter(Boolean).join(" · ") || "Details not provided";
    main.append(titleRow, details);

    const tags = document.createElement("div");
    tags.className = "entry-tags";
    [record[fields.sourceSection] + " export",
      record[fields.skipped] === true ? "Skipped" : "",
      record[fields.shuffle] === true ? "Shuffle" : "",
      record[fields.offline] === true ? "Offline" : ""]
      .filter(Boolean)
      .forEach((value) => {
        const tag = document.createElement("span");
        tag.textContent = value;
        tags.append(tag);
      });

    article.append(date, main, tags);
    return article;
  }

  function render() {
    const start = (state.page - 1) * PAGE_SIZE;
    const pageRecords = state.matches.slice(start, start + PAGE_SIZE);
    const pages = Math.max(1, Math.ceil(state.matches.length / PAGE_SIZE));
    const resultSummary = state.matches.length
      ? `${formatNumber.format(state.matches.length)} matches · showing ${formatNumber.format(start + 1)}–${formatNumber.format(Math.min(start + PAGE_SIZE, state.matches.length))}`
      : "No listening records match these filters.";
    byId("result-summary").textContent = resultSummary;
    byId("match-count").textContent = formatNumber.format(state.matches.length);
    byId("page-label").textContent = `Page ${state.page} of ${pages}`;
    byId("previous").disabled = state.page <= 1;
    byId("next").disabled = state.page >= pages;
    byId("download").disabled = state.matches.length === 0;
    byId("status").textContent = "";
    byId("status").className = "status";
    const results = byId("results");
    results.replaceChildren(...pageRecords.map(makeEntry));
    if (!pageRecords.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "No listening records match these filters. Try broadening your search.";
      results.append(empty);
    }
  }

  function csvCell(value) {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  }

  function downloadCsv() {
    const columns = [
      ["playedAt", fields.playedAt],
      ["year", fields.year],
      ["type", fields.kind],
      ["sourceSection", fields.sourceSection],
      ["title", fields.title],
      ["artistOrShow", fields.artistOrShow],
      ["albumOrCollection", fields.albumOrCollection],
      ["spotifyUri", fields.spotifyUri],
      ["durationMs", fields.durationMs],
      ["skipped", fields.skipped],
      ["shuffle", fields.shuffle],
      ["offline", fields.offline],
      ["reasonStart", fields.reasonStart],
      ["reasonEnd", fields.reasonEnd],
    ];
    const lines = [columns.map(([name]) => csvCell(name)).join(",")];
    state.matches.forEach((record) => {
      lines.push(columns.map(([, index]) => csvCell(record[index])).join(","));
    });
    const blob = new Blob(["\uFEFF", lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "cullens-extended-history.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  byId("filters").addEventListener("submit", (event) => event.preventDefault());
  controls.query.addEventListener("input", () => {
    window.clearTimeout(state.timer);
    state.timer = window.setTimeout(() => { state.page = 1; activeFilters(); }, 180);
  });
  [controls.year, controls.kind, controls.section, controls.skipped, controls.sort]
    .forEach((control) => control.addEventListener("change", () => { state.page = 1; activeFilters(); }));
  byId("reset").addEventListener("click", () => {
    window.setTimeout(() => { state.page = 1; activeFilters(); }, 0);
  });
  byId("previous").addEventListener("click", () => { state.page -= 1; render(); });
  byId("next").addEventListener("click", () => { state.page += 1; render(); });
  byId("download").addEventListener("click", downloadCsv);

  async function start() {
    try {
      const response = await fetch("./data/index.json");
      if (!response.ok) throw new Error(`Could not load archive details (${response.status}).`);
      const metadata = await response.json();
      if (!Array.isArray(metadata.years) || !Number.isInteger(metadata.recordCount)) {
        throw new Error("The archive details are invalid.");
      }
      updateMetadata(metadata);
      state.records = (await Promise.all(metadata.years.map(loadYear))).flat();
      if (state.records.length !== metadata.recordCount) {
        throw new Error("Some listening records could not be loaded. Please reload the page.");
      }
      byId("status").textContent = "";
      activeFilters();
    } catch (error) {
      showError(error instanceof Error ? error.message : "The listening history could not be loaded.");
      byId("result-summary").textContent = "Archive unavailable.";
    }
  }

  start();
})();
