if (!globalThis.__keepallCreateToastCollections) {
  // Interface text helpers (extension/README.md, "Interface text").
  const msg = (key, ...subs) => chrome.i18n.getMessage(key, subs.map(String)) || key;
  // Messages go into the panel's markup, so a translation's own characters must stay text.
  const escapeHtml = (text) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
  globalThis.__keepallCreateToastCollections = function ({ request, onClose, onMoved, onTagged, host, document: panelDocument = document }) {
    const panel = panelDocument.createElement("section");
    panel.className = "toast-collections";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", msg("toastOrganizeLabel"));
    panel.innerHTML = `<div class="toast-collections-header"><span>${escapeHtml(msg("toastOrganizeHeading"))}</span><button type="button" class="toast-close" aria-label="${escapeHtml(msg("toastCloseOrganizer"))}">×</button></div>
      <div class="toast-collections-controls"><div class="toast-organize-types" role="group" aria-label="${escapeHtml(msg("toastOrganizationType"))}">
        <button type="button" data-kind="collection" aria-pressed="true">${escapeHtml(msg("toastCollectionKind"))}</button>
        <button type="button" data-kind="tag" aria-pressed="false">${escapeHtml(msg("toastTagKind"))}</button>
      </div>
      <div class="toast-collections-search-wrap"><input class="toast-collections-search" type="search" placeholder="${escapeHtml(msg("toastFindOrCreateCollection"))}" aria-label="${escapeHtml(msg("toastFindCollection"))}" autocomplete="off" maxlength="120" disabled><button type="button" class="toast-search-clear" aria-label="${escapeHtml(msg("toastClearSearch"))}" hidden disabled><span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></span></button></div></div>
      <div class="toast-collections-list" role="group" aria-label="${escapeHtml(msg("toastCollectionsList"))}"></div>
      <div class="toast-collections-footer"><p class="toast-collections-status" role="status">${escapeHtml(msg("toastLoading"))}</p><button type="button" class="toast-collections-retry" hidden>${escapeHtml(msg("toastRetry"))}</button></div>`;
    const search = panel.querySelector("input");
    const clear = panel.querySelector(".toast-search-clear");
    const status = panel.querySelector("p");
    const list = panel.querySelector(".toast-collections-list");
    const close = panel.querySelector(".toast-close");
    const retry = panel.querySelector(".toast-collections-retry");
    const switches = [...panel.querySelectorAll("[data-kind]")];
    let options;
    let kind = "collection";
    const queries = { collection: "", tag: "" };
    let saving = false;
    let loading = false;
    let disposed = false;
    let stale = false;
    const normalize = (name) => name.trim().replace(/\s+/g, " ");
    close.addEventListener("click", () => { if (!saving) onClose(true); });
    for (const control of switches) {
      control.addEventListener("click", () => {
        if (saving || loading || stale) return;
        queries[kind] = search.value;
        kind = control.dataset.kind;
        search.value = queries[kind];
        search.setAttribute("aria-label", msg(kind === "tag" ? "toastFindTag" : "toastFindCollection"));
        search.placeholder = msg(kind === "tag" ? "toastFindOrCreateTag" : "toastFindOrCreateCollection");
        list.setAttribute("aria-label", msg(kind === "tag" ? "toastTagsList" : "toastCollectionsList"));
        for (const tab of switches) tab.setAttribute("aria-pressed", String(tab === control));
        render();
        if (options) search.focus();
      });
    }
    search.addEventListener("input", () => { queries[kind] = search.value; render(); });
    clear.addEventListener("click", () => {
      if (search.disabled) return;
      search.value = "";
      queries[kind] = "";
      render();
      search.focus();
    });
    function handleKey(event, target = event.target) {
      if (event.key === "Escape" && !saving) {
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
      }
      if (saving || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key) || event.isComposing) return;
      const choices = [...list.querySelectorAll("button:not(:disabled)")];
      if (target === search) {
        event.preventDefault();
        const target = event.key === "ArrowUp" ? choices.at(-1) : choices[0];
        if (event.key === "Enter") target?.click();
        else target?.focus();
      } else if (event.key !== "Enter" && choices.includes(target)) {
        event.preventDefault();
        const index = choices.indexOf(target) + (event.key === "ArrowDown" ? 1 : -1);
        if (index < 0) search.focus();
        else choices[index % choices.length]?.focus();
      }
    }
    panel.addEventListener("keydown", (event) => handleKey(event));
    // The notice lives in its own frame, so a press in the page never reaches it and the reverse.
    const outside = (event) => {
      if (!saving && !event.composedPath().includes(host)) onClose(false);
    };
    const outsideFrame = (event) => {
      // The toast's other controls manage the organizer themselves.
      if (!saving && !panel.parentElement?.contains(event.target)) onClose(false);
    };
    document.addEventListener("pointerdown", outside);
    if (panelDocument !== document) panelDocument.addEventListener("pointerdown", outsideFrame);

    function choice(label, selected, action, id) {
      const button = panelDocument.createElement("button");
      button.type = "button";
      button.className = "toast-collection";
      button.disabled = saving || loading || stale;
      if (id !== undefined) button.dataset.id = id ?? "unsorted";
      if (selected !== undefined) button.setAttribute("aria-pressed", String(selected));
      const name = panelDocument.createElement("span");
      name.className = "toast-collection-name";
      name.textContent = label;
      if (selected === undefined) {
        button.classList.add("toast-create");
        const plus = panelDocument.createElement("span");
        plus.className = "toast-create-icon";
        plus.setAttribute("aria-hidden", "true");
        plus.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
        button.append(plus, name);
      } else {
        const check = panelDocument.createElement("span");
        check.className = "toast-collection-check";
        check.setAttribute("aria-hidden", "true");
        check.textContent = selected ? "✓" : "";
        button.append(name, check);
      }
      button.addEventListener("click", () => void action());
      return button;
    }

    function render() {
      clear.hidden = !search.value;
      if (!options) return;
      const name = normalize(search.value);
      const query = name.toLowerCase();
      const isTag = kind === "tag";
      const entries = isTag ? options.tags : [{ id: null, name: msg("toastUnsorted") }, ...options.collections];
      const selected = (id) => isTag ? options.tagIds.includes(id) : id === (options.collectionIds[0] ?? null);
      const choices = entries.filter((entry) => normalize(entry.name).toLowerCase().includes(query))
        .sort((left, right) => Number(selected(right.id)) - Number(selected(left.id)));
      // With no search, lift recently used names under their own heading so frequent choices stay one click away.
      const recentIds = query ? [] : (isTag ? options.recentTagIds : options.recentCollectionIds) ?? [];
      const recent = recentIds.map((id) => choices.find((entry) => entry.id === id && !selected(entry.id))).filter(Boolean).slice(0, 4);
      const chosen = choices.filter((entry) => selected(entry.id));
      const rest = choices.filter((entry) => !selected(entry.id) && !recent.includes(entry));
      list.replaceChildren();
      const group = (label) => {
        const heading = panelDocument.createElement("div");
        heading.className = "toast-collections-group";
        heading.setAttribute("aria-hidden", "true");
        heading.textContent = label;
        list.append(heading);
      };
      const append = (entry) => list.append(choice(entry.name, selected(entry.id), () => save(entry, false), entry.id));
      chosen.forEach(append);
      if (recent.length) {
        group(msg("toastRecent"));
        recent.forEach(append);
        if (rest.length) group(msg(isTag ? "toastAllTags" : "toastAllCollections"));
      }
      rest.forEach(append);
      if (name && choices.length === 0) {
        list.append(choice(msg("toastCreate", name), undefined, () => save({ name }, true)));
      }
      status.setAttribute("role", "status");
      status.textContent = choices.length || name ? "" : msg(isTag ? "toastFirstTag" : "toastNoCollections");
    }

    function setDisabled(value) {
      search.disabled = value;
      clear.disabled = value;
      close.disabled = value;
      for (const control of [...switches, ...list.children]) control.disabled = value;
    }

    async function save(entry, creating) {
      if (saving || loading || stale) return;
      saving = true;
      setDisabled(true);
      status.setAttribute("role", "status");
      status.textContent = msg(creating ? "toastCreating" : kind === "tag" ? "toastUpdatingTags" : "toastMoving");
      let focusId;
      const typed = Boolean(normalize(search.value));
      try {
        if (kind === "tag") {
          const result = await request("tag", {
            ...(creating ? { tagName: entry.name } : { tagId: entry.id }),
            assigned: creating || !options.tagIds.includes(entry.id),
            expectedTagIds: options.tagIds,
          });
          if (disposed) return;
          options.tagIds = result.tagIds;
          if (!options.tags.some((tag) => tag.id === result.tag.id)) options.tags.push(result.tag);
          // After adding from a search, empty it so the next tag can be typed right away.
          if (typed && result.assigned) {
            search.value = "";
            queries.tag = "";
          } else focusId = result.tag.id;
          render();
          onTagged(result);
        } else {
          const result = await request("move", {
            collectionId: creating ? null : entry.id,
            ...(creating ? { collectionName: entry.name } : {}),
            expectedCollectionIds: options.collectionIds,
          });
          if (disposed) return;
          onMoved(result);
          stale = true;
          saving = false;
          close.disabled = false;
          await loadOptions({ entry, creating });
        }
      } catch (error) {
        if (disposed) return;
        status.setAttribute("role", "alert");
        status.textContent = error.message || msg("toastOrganizeFailed");
      } finally {
        saving = false;
        if (!disposed) {
          setDisabled(stale);
          close.disabled = false;
          if (focusId) focusChoice(focusId);
          else if (kind === "tag" && !search.value) search.focus();
        }
      }
    }

    function focusChoice(id) {
      const row = [...list.children].find((button) => button.dataset.id === (id ?? "unsorted"));
      (row ?? search).focus();
    }

    async function loadOptions(selection) {
      if (loading || disposed) return;
      loading = true;
      setDisabled(true);
      close.disabled = false;
      retry.hidden = true;
      retry.disabled = true;
      status.setAttribute("role", "status");
      status.textContent = msg("toastLoading");
      try {
        const result = await request("collections");
        if (disposed) return;
        options = result;
        stale = false;
        render();
        setDisabled(false);
        if (selection) focusChoice(selection.creating ? options.collectionIds[0] ?? null : selection.entry.id);
        else search.focus();
      } catch (error) {
        if (disposed) return;
        status.setAttribute("role", "alert");
        status.textContent = stale ? msg("toastRefreshFailed") : error.message || msg("toastLoadFailed");
        if (!stale) for (const control of switches) control.disabled = false;
        retry.hidden = false;
        retry.disabled = false;
      } finally {
        loading = false;
      }
    }
    retry.addEventListener("click", () => void loadOptions());
    void loadOptions();
    return {
      element: panel,
      focus: () => search.focus(),
      handleKey,
      destroy: () => {
        disposed = true;
        document.removeEventListener("pointerdown", outside);
        panelDocument.removeEventListener("pointerdown", outsideFrame);
        panel.remove();
      },
    };
  };
}
