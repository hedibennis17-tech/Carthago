import {
  BREAKDOWN_CATEGORIES, ELEMENTS, NEXT_ON_ENTER, categoryById, cycleElement, detectElements, findTagRanges,
  foldText, matchRecords, normalizeElement, sceneNumberAt, sceneNumbers, screenplayStats,
} from "./celtx-editor.js";

const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const ZERO_WIDTH = /\u200B/g;

function lineHtml(text, tags) {
  if (!text) return "<br>";
  const ranges = findTagRanges(text, tags);
  let html = "";
  let cursor = 0;
  for (const range of ranges) {
    const category = categoryById(range.tag.category);
    html += escapeHtml(text.slice(cursor, range.start));
    const pending = range.tag.reviewStatus !== "approved";
    html += `<mark class="cx-tag${pending ? " is-proposed" : ""}" data-cx-cat="${escapeHtml(range.tag.category)}" style="--cx-color:${category?.color || "#eee"}" title="${escapeHtml(category?.fr || "")}${pending ? " · proposition IA à valider" : ""}">${escapeHtml(text.slice(range.start, range.end))}</mark>`;
    cursor = range.end;
  }
  return html + escapeHtml(text.slice(cursor));
}

export function renderLines(lines, types, tags = []) {
  const numbers = sceneNumbers(lines, types);
  return lines.map((text, index) => {
    const type = normalizeElement(types[index]);
    const number = numbers[index];
    return `<div class="cx-line cx-${type}" data-el="${type}"${number ? ` data-scene-number="${number}"` : ""}>${lineHtml(text, tags)}</div>`;
  }).join("");
}

export function renderCeltxEditor({ lines, types, tags = [], lang = "fr" }) {
  const fr = lang === "fr";
  const elementOptions = ELEMENTS.map((element) => `<option value="${element.id}">${escapeHtml(fr ? element.fr : element.en)} · Ctrl+${element.key}</option>`).join("");
  const legend = BREAKDOWN_CATEGORIES.map((category) => `<span class="cx-legend-item" style="--cx-color:${category.color}">${escapeHtml(fr ? category.fr : category.en)}</span>`).join("");
  return `<div class="celtx-shell" data-celtx>
    <div class="celtx-toolbar">
      <label class="prod-field celtx-element-field"><span>${escapeHtml(fr ? "Élément de la ligne" : "Line element")}</span><select data-celtx-element>${elementOptions}</select></label>
      <div class="celtx-stats" data-celtx-stats></div>
      <div class="celtx-tools"><button type="button" class="button-secondary small-button" data-celtx-reformat>${escapeHtml(fr ? "Séparer les répliques" : "Split dialogue lines")}</button></div>
    </div>
    <p class="celtx-help">${escapeHtml(fr ? "Tab change l’élément de la ligne, Entrée passe à l’élément suivant comme dans Celtx. Sélectionne un mot pour l’étiqueter dans le dépouillement." : "Tab changes the line element; Enter moves to the next element as in Celtx. Select a word to tag it in the breakdown.")}</p>
    <div class="celtx-legend">${legend}</div>
    <div class="celtx-body">
      <div class="celtx-page-wrap"><div class="celtx-page" contenteditable="true" spellcheck="true" data-celtx-editor aria-label="${escapeHtml(fr ? "Scénario" : "Screenplay")}">${renderLines(lines, types, tags)}</div></div>
      <aside class="celtx-side">
        <section><h3>${escapeHtml(fr ? "Scènes" : "Scenes")}</h3><ol class="celtx-scenes" data-celtx-scenes></ol></section>
        <section><h3>${escapeHtml(fr ? "Dépouillement" : "Breakdown")}</h3><div data-celtx-panel></div><div class="celtx-tags" data-celtx-tags></div></section>
      </aside>
    </div>
    <div class="celtx-tagbar" data-celtx-tagbar hidden></div>
  </div>`;
}

export function readCeltx(root) {
  const editor = root.querySelector("[data-celtx-editor]");
  const lines = [];
  const types = [];
  for (const node of editor.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) { if (node.textContent.length) { lines.push(node.textContent.replace(ZERO_WIDTH, "")); types.push("action"); } continue; }
    if (node.nodeType !== Node.ELEMENT_NODE) continue;
    const text = (node.textContent || "").replace(ZERO_WIDTH, "").replace(/\r/g, "");
    const parts = text.split("\n");
    parts.forEach((part) => { lines.push(part); types.push(normalizeElement(node.dataset?.el)); });
  }
  if (!lines.length) { lines.push(""); types.push("scene"); }
  return { lines, types };
}

function currentLine(editor) {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;
  let node = selection.anchorNode;
  if (!node || !editor.contains(node)) return null;
  while (node && node.parentNode !== editor) node = node.parentNode;
  return node && node.nodeType === Node.ELEMENT_NODE ? node : null;
}

function setLineType(line, type) {
  const next = normalizeElement(type);
  line.dataset.el = next;
  line.className = `cx-line cx-${next}`;
}

function placeCaret(node, atEnd = false) {
  const range = document.createRange();
  range.selectNodeContents(node);
  range.collapse(!atEnd);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function caretOffset(line) {
  const selection = window.getSelection();
  const range = selection.getRangeAt(0);
  const before = range.cloneRange();
  before.selectNodeContents(line);
  before.setEnd(range.startContainer, range.startOffset);
  return before.toString().replace(ZERO_WIDTH, "").length;
}

function setLineText(line, text) {
  if (text) line.textContent = text; else line.innerHTML = "<br>";
}

export function mountCeltxEditor(root, ctx) {
  const fr = ctx.lang === "fr";
  const editor = root.querySelector("[data-celtx-editor]");
  const elementSelect = root.querySelector("[data-celtx-element]");
  const statsBox = root.querySelector("[data-celtx-stats]");
  const scenesBox = root.querySelector("[data-celtx-scenes]");
  const tagsBox = root.querySelector("[data-celtx-tags]");
  const panel = root.querySelector("[data-celtx-panel]");
  const tagbar = root.querySelector("[data-celtx-tagbar]");
  let statsTimer = null;
  let pendingSelection = null;

  const rerender = () => {
    const { lines, types } = readCeltx(root);
    const scrollTop = editor.parentElement.scrollTop;
    editor.innerHTML = renderLines(lines, types, ctx.getTags());
    editor.parentElement.scrollTop = scrollTop;
    refreshSide();
  };

  const refreshStats = () => {
    const { lines, types } = readCeltx(root);
    const stats = screenplayStats(lines, types, { targetMinutes: ctx.targetMinutes || 60 });
    statsBox.innerHTML = `<strong>≈ ${stats.pages} ${fr ? "pages" : "pages"}</strong><span>${stats.words} ${fr ? "mots" : "words"}</span><span>≈ ${stats.minutes} min</span><span class="celtx-target">${fr ? "repère" : "target"} ${stats.targetPages} p. / ${stats.targetMinutes} min</span>`;
    scenesBox.innerHTML = stats.scenes.map((scene) => `<li class="${scene.dense ? "is-dense" : ""}"><button type="button" class="celtx-scene-link" data-celtx-goto="${scene.lineIndex}"><b>${scene.number ?? "?"}</b> ${escapeHtml(scene.heading.slice(0, 60))}</button><small>${scene.pages} p.${scene.dense ? ` · ${fr ? "scène dense" : "dense scene"}` : ""}</small><button type="button" class="button-secondary small-button" data-celtx-ai="${scene.lineIndex}">${fr ? "Proposer avec Gemini" : "Suggest with Gemini"}</button></li>`).join("") || `<li>${fr ? "Aucune scène INT./EXT. ou SCÈNE détectée." : "No scene heading detected."}</li>`;
  };

  const refreshTags = () => {
    const tags = ctx.getTags();
    if (!tags.length) { tagsBox.innerHTML = `<p class="celtx-empty">${fr ? "Aucun élément étiqueté. Sélectionne un mot dans le texte." : "Nothing tagged yet. Select a word in the text."}</p>`; return; }
    const grouped = BREAKDOWN_CATEGORIES.map((category) => ({ category, items: tags.map((tag, index) => ({ tag, index })).filter(({ tag }) => tag.category === category.id) })).filter((group) => group.items.length);
    tagsBox.innerHTML = grouped.map(({ category, items }) => `<div class="celtx-tag-group"><h4 style="--cx-color:${category.color}">${escapeHtml(fr ? category.fr : category.en)} · ${items.length}</h4><ul>${items.map(({ tag, index }) => {
      const record = tag.recordId && category.moduleId ? ctx.recordsFor(category.moduleId).find((item) => item.id === tag.recordId) : null;
      const status = tag.reviewStatus === "approved" ? "" : `<span class="celtx-badge">${fr ? "IA · à valider" : "AI · to review"}${tag.confidence != null ? ` ${Math.round(tag.confidence * 100)} %` : ""}</span>`;
      const link = record ? `<span class="celtx-linked">→ ${escapeHtml(ctx.titleOf(category.moduleId, record))}</span>` : (category.moduleId ? `<span class="celtx-unlinked">${fr ? "sans fiche" : "no record"}</span>` : "");
      const actions = tag.reviewStatus === "approved"
        ? `${!record && category.moduleId ? `<button type="button" class="link-button" data-celtx-link="${index}">${fr ? "Relier ou créer" : "Link or create"}</button>` : ""}<button type="button" class="link-button" data-celtx-untag="${index}">${fr ? "Retirer l’étiquette" : "Remove tag"}</button>`
        : `<button type="button" class="link-button" data-celtx-accept="${index}">${fr ? "Valider" : "Accept"}</button><button type="button" class="link-button" data-celtx-untag="${index}">${fr ? "Refuser" : "Reject"}</button>`;
      return `<li><b>${escapeHtml(tag.label)}</b> ${link} ${status}<span class="celtx-tag-actions">${actions}</span></li>`;
    }).join("")}</ul></div>`).join("");
  };

  function refreshSide() { refreshStats(); refreshTags(); }

  const syncElementSelect = () => {
    const line = currentLine(editor);
    if (line) elementSelect.value = normalizeElement(line.dataset.el);
  };

  const scheduleStats = () => { clearTimeout(statsTimer); statsTimer = setTimeout(refreshStats, 400); };

  // Keep every top-level node a typed line div.
  const normalizeDom = () => {
    for (const node of [...editor.childNodes]) {
      if (node.nodeType === Node.TEXT_NODE) {
        const div = document.createElement("div");
        setLineType(div, "action");
        div.textContent = node.textContent;
        node.replaceWith(div);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("cx-line")) {
        const div = document.createElement("div");
        setLineType(div, node.dataset?.el || "action");
        setLineText(div, node.textContent);
        node.replaceWith(div);
      }
    }
    if (!editor.firstChild) { const div = document.createElement("div"); setLineType(div, "scene"); div.innerHTML = "<br>"; editor.append(div); }
  };

  editor.addEventListener("keydown", (event) => {
    const line = currentLine(editor);
    if (!line) return;
    if (event.key === "Tab") {
      event.preventDefault();
      setLineType(line, cycleElement(line.dataset.el, event.shiftKey ? -1 : 1));
      syncElementSelect(); ctx.onDirty(); scheduleStats();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && /^[1-7]$/.test(event.key)) {
      event.preventDefault();
      setLineType(line, ELEMENTS[Number(event.key) - 1].id);
      syncElementSelect(); ctx.onDirty(); scheduleStats();
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const text = (line.textContent || "").replace(ZERO_WIDTH, "");
      const offset = caretOffset(line);
      const type = normalizeElement(line.dataset.el);
      // Enter on an empty character or dialogue line falls back to action, as in Celtx.
      if (!text.trim() && ["character", "dialogue", "parenthetical"].includes(type)) { setLineType(line, "action"); syncElementSelect(); return; }
      setLineText(line, text.slice(0, offset));
      const next = document.createElement("div");
      setLineType(next, offset === 0 && text ? type : NEXT_ON_ENTER[type] || "action");
      if (offset === 0 && text) setLineType(line, "action");
      setLineText(next, text.slice(offset));
      line.after(next);
      placeCaret(next, false);
      syncElementSelect(); ctx.onDirty(); scheduleStats();
    }
  });

  editor.addEventListener("paste", (event) => {
    event.preventDefault();
    const text = (event.clipboardData?.getData("text/plain") || "").replace(/\r\n?/g, "\n");
    if (!text) return;
    const line = currentLine(editor);
    if (!line) return;
    const current = (line.textContent || "").replace(ZERO_WIDTH, "");
    const offset = caretOffset(line);
    const pieces = text.split("\n");
    const before = current.slice(0, offset);
    const after = current.slice(offset);
    if (pieces.length === 1) {
      setLineText(line, before + pieces[0] + after);
      ctx.onDirty(); scheduleStats();
      return;
    }
    const detected = detectElements(pieces);
    setLineText(line, before + pieces[0]);
    let anchor = line;
    pieces.slice(1).forEach((piece, index) => {
      const div = document.createElement("div");
      setLineType(div, detected[index + 1]);
      setLineText(div, index === pieces.length - 2 ? piece + after : piece);
      anchor.after(div);
      anchor = div;
    });
    placeCaret(anchor, true);
    ctx.onDirty(); scheduleStats();
  });

  editor.addEventListener("input", () => { normalizeDom(); ctx.onDirty(); scheduleStats(); });
  editor.addEventListener("keyup", syncElementSelect);
  editor.addEventListener("click", syncElementSelect);

  elementSelect.addEventListener("change", () => {
    const line = currentLine(editor) || editor.lastElementChild;
    if (line) { setLineType(line, elementSelect.value); ctx.onDirty(); scheduleStats(); editor.focus(); placeCaret(line, true); }
  });

  // Selection → tag bar.
  const showTagbar = () => {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) { tagbar.hidden = true; return; }
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) { tagbar.hidden = true; return; }
    const text = selection.toString().replace(ZERO_WIDTH, "").replace(/\s+/g, " ").trim();
    if (text.length < 2 || text.length > 80 || text.includes("\n")) { tagbar.hidden = true; return; }
    const line = currentLine(editor);
    const { lines, types } = readCeltx(root);
    const lineIndex = line ? [...editor.children].indexOf(line) : 0;
    pendingSelection = { text, lineIndex, sceneNumber: sceneNumberAt(lines, types, lineIndex), excerpt: (line?.textContent || "").slice(0, 300) };
    const rect = range.getBoundingClientRect();
    tagbar.innerHTML = `<strong>« ${escapeHtml(text)} »</strong>${BREAKDOWN_CATEGORIES.map((category) => `<button type="button" data-celtx-category="${category.id}" style="--cx-color:${category.color}">${escapeHtml(fr ? category.fr : category.en)}</button>`).join("")}`;
    tagbar.hidden = false;
    tagbar.style.top = `${Math.max(8, rect.bottom + 8)}px`;
    tagbar.style.left = `${Math.max(8, Math.min(window.innerWidth - 340, rect.left))}px`;
  };
  editor.addEventListener("mouseup", () => setTimeout(showTagbar, 0));
  editor.addEventListener("keyup", (event) => { if (event.shiftKey) showTagbar(); });
  document.addEventListener("selectionchange", () => { if (!tagbar.hidden && window.getSelection()?.isCollapsed && !tagbar.matches(":hover")) tagbar.hidden = true; });

  const upsertTag = (tag) => {
    const tags = [...ctx.getTags()];
    const key = `${tag.category}:${foldText(tag.label)}`;
    const existing = tags.findIndex((item) => `${item.category}:${foldText(item.label)}` === key);
    if (existing >= 0) tags[existing] = { ...tags[existing], ...tag, id: tags[existing].id };
    else tags.push(tag);
    ctx.setTags(tags);
    ctx.onDirty();
    rerender();
  };

  const openLinkPanel = (tag, index = -1) => {
    const category = categoryById(tag.category);
    if (!category?.moduleId) { panel.innerHTML = ""; return; }
    const records = ctx.recordsFor(category.moduleId);
    const matches = matchRecords(tag.label, records, (record) => ctx.titleOf(category.moduleId, record));
    panel.innerHTML = `<div class="celtx-link-panel"><p><b>« ${escapeHtml(tag.label)} »</b> · ${escapeHtml(fr ? category.fr : category.en)}</p>${matches.length ? `<p>${fr ? "Fiches existantes qui correspondent :" : "Matching records:"}</p><ul>${matches.map((record) => `<li><button type="button" class="button-secondary small-button" data-celtx-use="${escapeHtml(record.id)}">${fr ? "Relier à" : "Link to"} ${escapeHtml(ctx.titleOf(category.moduleId, record))}</button></li>`).join("")}</ul>` : `<p>${fr ? "Aucune fiche existante ne porte ce nom." : "No existing record has this name."}</p>`}<div class="celtx-link-actions"><button type="button" class="button-secondary small-button" data-celtx-create>${fr ? "Créer la fiche" : "Create record"} « ${escapeHtml(tag.label)} »</button><button type="button" class="link-button" data-celtx-close>${fr ? "Fermer" : "Close"}</button></div></div>`;
    panel.dataset.index = String(index);
    panel.dataset.tag = JSON.stringify(tag);
    panel.scrollIntoView({ block: "nearest" });
  };

  root.addEventListener("click", async (event) => {
    const categoryButton = event.target.closest("[data-celtx-category]");
    if (categoryButton && pendingSelection) {
      const category = categoryById(categoryButton.dataset.celtxCategory);
      tagbar.hidden = true;
      const records = category.moduleId ? ctx.recordsFor(category.moduleId) : [];
      const exact = matchRecords(pendingSelection.text, records, (record) => ctx.titleOf(category.moduleId, record)).find((record) => foldText(ctx.titleOf(category.moduleId, record)) === foldText(pendingSelection.text));
      const tag = { id: `tag-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, label: pendingSelection.text, category: category.id, moduleId: category.moduleId, recordId: exact?.id || "", sceneNumber: pendingSelection.sceneNumber, sourceExcerpt: pendingSelection.excerpt, reviewStatus: "approved", origin: "manual" };
      upsertTag(tag);
      if (!exact && category.moduleId) openLinkPanel(tag, ctx.getTags().findIndex((item) => item.id === tag.id || (item.category === tag.category && foldText(item.label) === foldText(tag.label))));
      else ctx.toast(exact ? (fr ? `Étiqueté et relié à la fiche existante « ${ctx.titleOf(category.moduleId, exact)} ».` : "Tagged and linked to the existing record.") : (fr ? "Étiqueté." : "Tagged."));
      return;
    }
    const goto = event.target.closest("[data-celtx-goto]");
    if (goto) { const line = editor.children[Number(goto.dataset.celtxGoto)]; if (line) { line.scrollIntoView({ block: "center" }); placeCaret(line, true); } return; }
    const useButton = event.target.closest("[data-celtx-use]");
    if (useButton) {
      const tag = JSON.parse(panel.dataset.tag || "{}");
      upsertTag({ ...tag, recordId: useButton.dataset.celtxUse, reviewStatus: "approved" });
      panel.innerHTML = "";
      ctx.toast(fr ? "Élément relié à la fiche existante." : "Linked to the existing record.");
      return;
    }
    if (event.target.closest("[data-celtx-create]")) {
      const tag = JSON.parse(panel.dataset.tag || "{}");
      const category = categoryById(tag.category);
      try {
        const record = await ctx.createRecordFor(category.moduleId, tag.label, tag);
        if (record) { upsertTag({ ...tag, recordId: record.id, reviewStatus: "approved" }); panel.innerHTML = ""; }
      } catch (error) { ctx.toast(error.message, true); }
      return;
    }
    if (event.target.closest("[data-celtx-close]")) { panel.innerHTML = ""; return; }
    const link = event.target.closest("[data-celtx-link]");
    if (link) { const tag = ctx.getTags()[Number(link.dataset.celtxLink)]; if (tag) openLinkPanel(tag, Number(link.dataset.celtxLink)); return; }
    const untag = event.target.closest("[data-celtx-untag]");
    if (untag) { const tags = [...ctx.getTags()]; tags.splice(Number(untag.dataset.celtxUntag), 1); ctx.setTags(tags); ctx.onDirty(); rerender(); return; }
    const accept = event.target.closest("[data-celtx-accept]");
    if (accept) {
      const tags = [...ctx.getTags()];
      const index = Number(accept.dataset.celtxAccept);
      const tag = { ...tags[index], reviewStatus: "approved" };
      tags[index] = tag;
      ctx.setTags(tags); ctx.onDirty(); rerender();
      if (!tag.recordId && categoryById(tag.category)?.moduleId) openLinkPanel(tag, index);
      return;
    }
    const ai = event.target.closest("[data-celtx-ai]");
    if (ai) {
      const { lines, types } = readCeltx(root);
      const start = Number(ai.dataset.celtxAi);
      let end = lines.length;
      for (let index = start + 1; index < lines.length; index += 1) if (types[index] === "scene") { end = index; break; }
      const sceneText = lines.slice(start, end).join("\n");
      ai.disabled = true;
      ai.textContent = fr ? "Gemini lit la scène…" : "Gemini is reading…";
      try {
        const proposals = await ctx.aiTagScene(sceneText);
        const sceneNumber = sceneNumbers(lines, types)[start];
        const tags = [...ctx.getTags()];
        let added = 0;
        for (const proposal of proposals) {
          const key = `${proposal.category}:${foldText(proposal.text)}`;
          if (tags.some((item) => `${item.category}:${foldText(item.label)}` === key)) continue;
          const category = categoryById(proposal.category);
          let recordId = proposal.recordId || "";
          if (!recordId && category.moduleId) {
            const exact = ctx.recordsFor(category.moduleId).find((record) => foldText(ctx.titleOf(category.moduleId, record)) === foldText(proposal.text));
            if (exact) recordId = exact.id;
          }
          tags.push({ id: `tag-${Date.now().toString(36)}-${added}`, label: proposal.text, category: category.id, moduleId: category.moduleId, recordId, sceneNumber, sourceExcerpt: sceneText.slice(0, 300), reviewStatus: "proposed", origin: "gemini", confidence: proposal.confidence });
          added += 1;
        }
        ctx.setTags(tags); ctx.onDirty(); rerender();
        ctx.toast(fr ? `Gemini propose ${added} élément(s) en pointillé. Valide ou refuse chacun à droite, puis enregistre.` : `Gemini suggested ${added} item(s).`);
      } catch (error) {
        ctx.toast(error.message, true);
        ai.disabled = false;
        ai.textContent = fr ? "Proposer avec Gemini" : "Suggest with Gemini";
      }
      return;
    }
    if (event.target.closest("[data-celtx-reformat]")) { ctx.onReformat?.(); }
  });

  refreshSide();
  syncElementSelect();
  return { rerender, read: () => readCeltx(root) };
}
