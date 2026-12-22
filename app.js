"use strict";

(() => {
  const $ = (id) => document.getElementById(id);
  const kinds = {
    design: ["Design", 35, "Intermediate"],
    trace: ["Trace", 15, "Foundation"],
    code: ["Coding", 25, "Intermediate"],
    debug: ["Debugging", 25, "Intermediate"]
  };
  const advanced = new Set([
    "multicore-interrupt-routing", "release-and-acquire-publication", "aba-on-a-free-list",
    "multithreaded-allocator", "first-touch-on-a-numa-host", "crash-safe-local-filesystem",
    "single-host-durable-key-value-store", "dma-buffer-ownership", "deadline-bound-sensor-pipeline",
    "guest-address-translation", "vm-exit-and-resume", "versioned-plugin-interface",
    "low-overhead-linux-host-telemetry", "real-time-cpu-execution-tracer", "replicated-durable-log"
  ]);
  const linux = new Set(["kernel", "scheduling", "memory", "network", "virtualization", "fleet"]);
  const portable = new Set([
    "privilege-flag-decoder", "cycle-counter-deltas", "range-validation", "round-robin-simulator",
    "length-prefixed-decoder", "tokenized-timer-queue", "fixed-arena-with-reusable-blocks",
    "bounded-lru-index", "aligned-arena-allocation", "sequence-gap-tracker", "guest-memory-range-mapper",
    "handle-generation-table", "backoff-with-bounded-jitter", "reconcile-desired-and-observed-state"
  ]);
  const linuxSpecific = new Set([
    "from-write-to-stable-storage", "open-file-survives-unlink", "direct-versus-buffered-io",
    "full-disk-with-no-large-files", "low-overhead-linux-host-telemetry", "load-average-is-high-but-cpu-is-quiet"
  ]);
  const extraCore = new Set([
    "release-and-acquire-publication", "copy-on-write-after-fork", "single-host-durable-key-value-store",
    "power-loss-safe-firmware-update", "low-pause-memory-manager", "real-time-cpu-execution-tracer"
  ]);
  const questions = systemsCatalog.flatMap((track) => track.questions.map((entry, index) => {
    const [kind, title, brief, followup, anchor, link, provenance] = entry;
    const id = title.toLowerCase().replace(/[^a-z0-9 -]/g, "").replace(/[ -]+/g, "-");
    const [type, minutes, level] = kinds[kind];
    const platform = track.id === "embedded" ? "Embedded / RTOS" :
      linuxSpecific.has(id) || linux.has(track.id) && !portable.has(id) ? "Linux / POSIX" : "Portable model";
    return {
      id, track, kind, title, brief, followup, anchor, link, type, minutes, platform,
      answer: systemsAnswers[id],
      level: advanced.has(id) ? "Advanced" : level,
      provenance: provenance === "reported" ? "Adapted from a candidate report" :
        provenance === "contributed" ? "Adapted from a contributed interview prompt" :
        link ? "Inspired by external practice" : "Original practice",
      core: index < 2 || extraCore.has(id)
    };
  }));
  const byId = new Map(questions.map((question) => [question.id, question]));
  const featured = byId.get("low-overhead-linux-host-telemetry");
  const key = "systems-design-150:v1:";
  const lesson = $("lesson");
  const filters = ["path", "track", "kind", "difficulty", "time-budget", "platform"];
  let current = featured;
  let mode = "learn";
  let timer;
  const memory = new Map();
  const nextQuestion = button("Next question →", () => {
    history.pushState(null, "", `#${nextQuestion.dataset.target}`);
    navigate(false, true);
  }, { class: "next-question" });

  function node(tag, text, attrs = {}) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, value);
    return element;
  }

  function button(text, action, attrs = {}) {
    const element = node("button", text, { type: "button", ...attrs });
    element.addEventListener("click", action);
    return element;
  }

  function section(title) {
    const element = node("section");
    element.append(node("h3", title));
    return element;
  }

  function reportStorage() {
    const notice = $("storage-notice");
    notice.textContent = "Browser storage is unavailable. Notes, progress and theme changes will last only until you leave this page.";
    notice.hidden = false;
  }

  function read(name) {
    if (memory.has(name)) return memory.get(name);
    try {
      return localStorage.getItem(key + name) ?? "";
    } catch {
      reportStorage();
      return "";
    }
  }

  function write(name, value) {
    memory.set(name, value);
    try {
      if (value) localStorage.setItem(key + name, value);
      else localStorage.removeItem(key + name);
    } catch {
      reportStorage();
    }
  }

  const done = (question) => read(`done:${question.id}`) === "1";

  function renderBank() {
    const [path, track, kind, level, time, platform] = filters.map((id) => $(id).value);
    const active = filters.slice(1).filter((id) => $(id).value !== "all").length;
    $("more-filters").querySelector("summary").textContent = active ? `More filters (${active} active)` : "More filters";
    const scope = questions.filter((q) => path === "all" || (path === "core" ? q.core :
      path === "worked" ? Boolean(q.answer) : q.track.roles.includes(path)));
    const terms = $("search").value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const shown = scope.filter((q) =>
      (track === "all" || q.track.id === track) && (kind === "all" || q.kind === kind) &&
      (level === "all" || q.level === level) && (time === "all" || q.minutes <= Number(time)) &&
      (platform === "all" || q.platform === platform) &&
      terms.every((term) => `${q.title} ${q.track.name} ${q.brief} ${q.anchor}`.toLowerCase().includes(term)));
    const position = shown.indexOf(current);
    const next = shown[position + 1] ?? shown[0];
    nextQuestion.disabled = !next || next === current;
    nextQuestion.dataset.target = next?.id ?? "";
    nextQuestion.title = nextQuestion.disabled ? "No other matching questions" : next.title;
    nextQuestion.textContent = position > 0 && position === shown.length - 1 ? "First question ↻" : "Next question →";
    $("results").textContent = `${shown.length} of ${scope.length} questions · ${scope.filter(done).length} complete`;
    const items = shown.map((q) => {
      const item = node("li");
      const link = node("a", q.title, { href: `#${q.id}` });
      if (q === current) link.setAttribute("aria-current", "location");
      link.append(node("small", `${q.type} · ${q.level} · ${q.minutes} min${done(q) ? " · Complete" : ""}`));
      if (path !== "core" && path !== "worked") {
        link.append(node("span", q.answer ? "Worked answer" : "Practice prompt", { class: "lesson-badge" }));
      }
      item.append(link);
      return item;
    });
    $("question-list").replaceChildren(...(items.length ? items : [node("li", "No matches. Try clearing a filter or switching paths.")]));
  }

  function renderLab(lab) {
    const element = section("Predict and step through");
    const variant = node("select", undefined, { id: "trace-variant" });
    lab.variants.forEach((entry, index) => variant.append(node("option", entry.name, { value: index })));
    const timeline = node("ol", undefined, { class: "flow", "aria-label": "Trace timeline" });
    const stage = node("div", undefined, { class: "stage", "aria-live": "polite", "aria-atomic": "true" });
    const controls = node("div", undefined, { class: "controls" });
    const full = node("details");
    let step = -1;

    const back = button("Previous", () => { step--; update(); });
    const next = button("Next step", () => { step++; update(); });
    const reset = button("Reset trace", () => { step = -1; update(); });
    controls.append(back, next, reset);

    function update() {
      const steps = lab.variants[Number(variant.value)].steps;
      timeline.replaceChildren(...steps.map(([title], index) =>
        node("li", title, index === step ? { "aria-current": "step" } : {})));
      stage.replaceChildren(
        node("p", step < 0 ? "Prediction" : `Step ${step + 1} of ${steps.length}: ${steps[step][0]}`, { class: "eyebrow" }),
        node("p", step < 0 ? lab.prompt : steps[step][1])
      );
      back.disabled = step < 0;
      next.disabled = step >= steps.length - 1;
      reset.disabled = step < 0;
    }

    function updateScenario() {
      step = -1;
      const list = node("ol");
      lab.variants[Number(variant.value)].steps.forEach(([title, text]) => list.append(node("li", `${title}: ${text}`)));
      full.open = false;
      full.replaceChildren(node("summary", "Read complete text trace"), list);
      update();
    }

    variant.addEventListener("change", updateScenario);
    element.append(node("label", "Trace scenario", { for: "trace-variant" }), variant, timeline, stage, controls, full);
    updateScenario();
    return element;
  }

  function buildDiagram(flow) {
    const diagram = node("ol", undefined, { class: "flow", "aria-label": "Solution flow" });
    for (const step of flow) {
      if (Array.isArray(step)) {
        const outcomes = node("li", "Possible outcomes", { class: "outcomes" });
        outcomes.append(...step.map((outcome) => node("span", outcome)));
        diagram.append(outcomes);
      } else {
        diagram.append(node("li", step));
      }
    }
    return diagram;
  }

  function pseudocode(code) {
    const block = node("pre", undefined, { "aria-label": "Pseudocode" });
    block.append(node("code", code));
    return block;
  }

  function buildAnswer(q) {
    const [approach, example, variant, flow, code] = q.answer;
    const chapters = systemsLessons[q.id];
    const element = node("div", undefined, { class: "guide" });
    const recap = node("details", undefined, { class: "cheat-sheet" });
    recap.append(node("summary", "Cheat sheet"), node("p", approach),
      node("strong", "Example"), node("p", example),
      node("strong", q.followup), node("p", variant));
    element.append(recap);
    chapters.forEach(([title, ...blocks], index) => {
      const chapter = section(title);
      if (index === chapters.length - 1 && mode === "learn") {
        chapter.append(node("p", q.followup, { class: "constraint" }));
      }
      for (const block of blocks) {
        chapter.append(typeof block === "string" ? node("p", block) : pseudocode(block.code));
      }
      if (index === 0 && flow) chapter.append(buildDiagram(flow));
      if (index === 1 && code) chapter.append(pseudocode(code));
      element.append(chapter);
    });
    return element;
  }

  function buildReview(q, answer) {
    const element = section(mode === "learn" ? "Self-check" : "Answer review");
    const lab = systemsLabs[q.id];
    if (answer) element.append(answer);
    if (lab) {
      const details = node("details");
      details.append(node("summary", "More implementation detail"), ...lab.walkthrough.map((text) => node("p", text)));
      element.append(details);
    }
    if (!q.answer) element.append(node("p", "A full worked answer hasn't been written for this prompt yet.", { class: "section-note" }));
    element.append(node("h4", "What a strong answer covers"));
    element.append(node("p", q.anchor, { class: "stage" }));
    const checks = {
      design: ["I scoped the requirements and stated non-goals.", "I named the interfaces and owners, and stated the invariants.", "I covered overload, failure, and the resource budget.", "I justified a tradeoff and described how to test or measure it."],
      trace: ["I named the starting and ending state.", "I identified the actor and state change at each handoff.", "I separated mandatory steps from platform-specific behavior.", "I explained how the changed constraint alters the trace."],
      code: ["I defined behavior for invalid input and boundary cases.", "I explained the representation and invariant.", "I handled the changed constraint without breaking the original contract.", "I described test cases and time and space costs."],
      debug: ["I named at least two plausible hypotheses.", "I chose evidence that distinguishes those hypotheses.", "I explained the order of my checks and avoided guessing from one metric.", "I described how to verify that a fix addresses the actual cause."]
    };
    const checklist = node("ul", undefined, { class: "rubric" });
    const score = node("p", "0 / 4 self-checks", { role: "status", class: "muted" });
    for (const text of checks[q.kind]) {
      const item = node("li");
      const label = node("label");
      const check = node("input", undefined, { type: "checkbox" });
      check.addEventListener("change", () => {
        score.textContent = `${checklist.querySelectorAll(":checked").length} / 4 self-checks`;
      });
      label.append(check, document.createTextNode(` ${text}`));
      item.append(label);
      checklist.append(item);
    }
    element.append(node("p", "Check each item only if you covered it without the answer.", { class: "section-note" }), checklist, score);
    return element;
  }

  function addSources(q) {
    const element = section("Sources and context");
    const sources = [systemsReadings.get(q.id) ?? q.track.source, ...(systemsLabs[q.id]?.references ?? [])];
    const list = node("ul");
    if (q.link) sources.push([q.provenance === "Adapted from a candidate report" ? "Public candidate report (anecdotal)" : "Related external coding exercise", q.link]);
    for (const [title, url] of sources) {
      const item = node("li");
      item.append(node("a", title, { href: url }));
      list.append(item);
    }
    element.append(list);
    if (q.id === featured.id) element.append(node("p", "The Linux telemetry topic was contributed from interview experience. The constraints and walkthrough are original.", { class: "section-note" }));
    return element;
  }

  function renderLesson(focus) {
    clearInterval(timer);
    const q = current;
    const heading = node("h2", q.title, { id: "lesson-title", tabindex: "-1" });
    const modes = node("div", undefined, { class: "controls", role: "group", "aria-label": "Study mode" });
    const modeButtonId = (name) => `mode-${name}`;
    for (const [value, label] of [["learn", "Learn"], ["practice", "Practice"], ["mock", "Timed mock"]]) {
      modes.append(button(label, () => {
        if (mode === value) return;
        mode = value;
        renderLesson(false);
        $(modeButtonId(value)).focus();
      }, { id: modeButtonId(value), "aria-pressed": String(mode === value) }));
    }
    const prompt = node("div", undefined, { class: "prompt" });
    prompt.append(node("p", "The question", { class: "eyebrow" }), node("p", q.brief));
    const toolbar = node("div", undefined, { class: "lesson-toolbar" });
    toolbar.append(modes, nextQuestion);
    lesson.replaceChildren(
      node("p", q.track.name, { class: "eyebrow" }),
      heading,
      node("p", `${q.type} · ${q.level} · ${q.minutes} min · ${q.platform} · ${q.provenance}`, { class: "muted" }),
      prompt
    );
    if (mode === "learn") {
      const primer = node("p", undefined, { class: "primer" });
      primer.append(node("strong", "Context: "), systemsPrimers[q.id]);
      lesson.append(primer);
    }
    lesson.append(toolbar);

    const followup = node("details");
    followup.append(node("summary", "Reveal changed constraint"), node("p", q.followup));
    const lab = systemsLabs[q.id];
    const answer = q.answer ? buildAnswer(q) : null;
    const review = buildReview(q, mode === "learn" ? null : answer);
    review.hidden = mode !== "learn";

    if (mode !== "learn") {
      const notes = node("textarea", undefined, { id: "notes", placeholder: "Record assumptions, decisions, or evidence." });
      notes.value = read(`notes:${q.id}`);
      notes.addEventListener("input", () => write(`notes:${q.id}`, notes.value));
      lesson.append(node("label", "Your notes (saved on this device)", { for: "notes" }), notes);
    }
    const interactive = lab ? renderLab(lab) : null;
    if (interactive) interactive.hidden = mode !== "learn";
    if (mode === "mock") {
      const controls = node("div", undefined, { class: "controls" });
      const clock = node("span", `${q.minutes}:00 remaining`, { role: "timer", "aria-label": "Time remaining" });
      const status = node("p", "", { role: "status" });
      status.hidden = true;
      const finish = () => {
        clearInterval(timer);
        start.disabled = finishButton.disabled = true;
        review.hidden = false;
        followup.open = true;
        if (interactive) interactive.hidden = false;
      };
      const start = button("Start timer", () => {
        const deadline = Date.now() + q.minutes * 60_000;
        start.disabled = true;
        timer = setInterval(() => {
          const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
          clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")} remaining`;
          if (!seconds) {
            status.textContent = "Time is up. Review your answer below.";
            status.hidden = false;
            finish();
          }
        }, 250);
      });
      const finishButton = button("Finish and review", () => {
        finish();
        status.textContent = "Mock finished. Review your answer below.";
        status.hidden = false;
      });
      controls.append(start, finishButton, clock);
      lesson.append(controls, status, followup);
    } else {
      if (mode === "learn" && answer) {
        lesson.append(answer);
      } else {
        followup.open = mode === "learn";
        lesson.append(followup);
      }
      if (mode === "practice") {
        const label = answer ? "answer and rubric" : "rubric";
        const reveal = button(`Reveal ${label}`, () => {
          reveal.setAttribute("aria-expanded", String(review.hidden));
          review.hidden = !review.hidden;
          if (interactive) interactive.hidden = review.hidden;
          reveal.textContent = `${review.hidden ? "Reveal" : "Hide"} ${label}`;
          if (!review.hidden) followup.open = true;
        }, { "aria-expanded": "false", "aria-controls": "review" });
        lesson.append(reveal);
      }
    }
    review.id = "review";
    if (interactive) lesson.append(interactive);
    lesson.append(review, addSources(q));
    const controls = node("div", undefined, { class: "controls" });
    const complete = button(done(q) ? "Completed" : "Mark complete", () => {
      const value = !done(q);
      write(`done:${q.id}`, value ? "1" : "");
      complete.setAttribute("aria-pressed", String(value));
      complete.textContent = value ? "Completed" : "Mark complete";
      renderBank();
    }, { "aria-pressed": String(done(q)) });
    controls.append(complete);
    controls.append(node("a", "Back to question bank", { href: "#question-bank" }));
    lesson.append(controls);
    if (focus) {
      heading.focus({ preventScroll: true });
      lesson.scrollIntoView({ block: "start" });
    }
  }

  function navigate(initial = false, keepMode = false) {
    const selected = byId.get(location.hash.slice(1));
    if (!initial && !selected && location.hash) return;
    const question = selected ?? featured;
    if (question !== current && !keepMode) mode = "learn";
    current = question;
    renderBank();
    renderLesson(Boolean(selected));
  }

  const theme = $("theme");
  theme.value = read("theme") || "light";
  document.documentElement.dataset.theme = theme.value;
  theme.addEventListener("change", () => {
    document.documentElement.dataset.theme = theme.value;
    write("theme", theme.value);
  });

  for (const track of systemsCatalog) $("track").append(node("option", track.name, { value: track.id }));
  for (const id of filters) $(id).addEventListener("change", renderBank);
  $("clear-filters").addEventListener("click", () => {
    for (const id of filters.slice(1)) $(id).value = "all";
    $("search").value = "";
    renderBank();
  });
  $("search").addEventListener("input", renderBank);
  $("question-list").addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link?.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      $("lesson-title").focus({ preventScroll: true });
      lesson.scrollIntoView({ block: "start" });
    }
  });
  addEventListener("hashchange", () => navigate());
  navigate(true);
})();
