document.addEventListener("DOMContentLoaded", () => {
  const categorySelect = document.getElementById("categorySelect");
  const photocardForm = document.getElementById("photocardForm");
  const albumForm = document.getElementById("albumForm");
  const dollForm = document.getElementById("dollForm")

  const albumBrowserSection = document.getElementById("albumBrowserSection");
  const photocardBrowserSection = document.getElementById("photocardBrowserSection");
  const dollBrowserSection = document.getElementById("dollBrowserSection");

  const drawer = document.getElementById("editDrawer");
  const drawerCloseBtn = document.getElementById("drawerClose");
  const unsavedDialog = document.getElementById("unsavedDialog");

  let activeForm = null;      // the form currently open in the drawer
  let cleanSnapshot = null;   // what that form looked like when it opened
  let afterSave = null;       // what to do once a "save, then continue" finishes
  let shownCategory = "";     // category the dropdown was last allowed to show

  const imageInput = albumForm.querySelector('[name="image_front"]');


  if (imageInput) {
  imageInput.value = "";
}

  // -------------------------
  // Category change
  // -------------------------
  categorySelect.addEventListener("change", () => {
    const wanted = categorySelect.value;

    // with unsaved edits open, snap the dropdown back until they've decided
    if (isDirty()) categorySelect.value = shownCategory;

    guardUnsaved(() => {
      categorySelect.value = wanted;
      shownCategory = wanted;
      switchCategory(wanted);
    });
  });

  function switchCategory(category) {
    currentCategory = category;
    closeDrawer();

    albumBrowserSection.classList.add("hidden");
    photocardBrowserSection.classList.add("hidden");
    dollBrowserSection.classList.add("hidden");

    if (currentCategory === "album") {
      albumBrowserSection.classList.remove("hidden");
      loadAlbumPicker();
    }

    if (currentCategory === "photocard") {
      photocardBrowserSection.classList.remove("hidden");
      loadPhotocardPicker();
    }

    if (currentCategory === "doll") {
      dollBrowserSection.classList.remove("hidden");
      loadDollPicker();
    }
  }

  // -------------------------
  // Helper to load item data into a form
  // -------------------------
  function loadItemData(url, form, mapDataFn) {
    fetch(url)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        mapDataFn(form, data);
        openDrawer(form);
      })
      .catch(err => console.error("Failed to load item data:", err));
  }

  // -------------------------
  // Map data to forms
  // -------------------------
  function mapPhotocardData(form, pc) {
    setFormValues(form, {
      artist_name: pc.artist_name,
      member: pc.member,
      pc_source: pc.pc_source,
      pc_version: pc.pc_version,
      era: pc.era ?? "",
      outfit: pc.outfit ?? "",
      variant: pc.variant ?? "",
      format: pc.format ?? "",
      region: pc.region ?? "",
      pc_rarity: pc.pc_rarity,
      condition: pc.condition,
      purchase_location: pc.purchase_location,
      trade_value: pc.trade_value,
      image_front_url: pc.image_front_url,
      image_back_url: pc.image_back_url,
      notes: pc.notes
    });
  }

  function mapAlbumData(form, album) {
    setFormValues(form, {
      item_type: album.item_type,
      item_name: album.item_name,
      artist_name: album.artist_name,
      publishing_label: album.publishing_label,
      komca_number: album.komca_number ?? "",
      release_date: album.release_date,
      item_rarity: album.item_rarity,
      region: album.region ?? "",
      purchase_location: album.purchase_location,
      condition: album.condition,
      est_marketprice: album.est_marketprice ?? "",
      notes: album.notes,
      image_front_url: album.image_front_url
    });
  }

  function mapDollData(form, doll) {
    setFormValues(form, {
      brand: doll.brand,
      character: doll.character,
      generation: doll.generation,
      doll_type: doll.doll_type,
      release_year: doll.release_year,
      hair_type: doll.hair_type,
      skin_color: doll.skin_color,
      body_type: doll.body_type,
      accessory_completion: doll.accessory_completion,
      boxed: !!doll.boxed,
      purchase_location: doll.purchase_location,
      est_marketprice: doll.est_marketprice,
      image_front_url: doll.image_front_url,
      notes: doll.notes
    });
  }

  // -------------------------
  // Edit drawer: opens beside the list, closes (and clears) after saving
  // -------------------------
  function openDrawer(form) {
    hideAllForms();

    // a file picked for the previous item must not carry over to this one
    form.querySelectorAll('input[type="file"]').forEach(input => { input.value = ""; });

    form.classList.remove("hidden");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    drawer.scrollTop = 0;

    activeForm = form;
    cleanSnapshot = takeSnapshot(form);
  }

  function closeDrawer() {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    hideAllForms();
    clearAlbumSelection();
    clearPhotocardSelection();
    clearDollSelection();
    currentItemId = null;
    activeForm = null;
    cleanSnapshot = null;
  }

  // -------------------------
  // Unsaved changes: anything that would throw away an edit asks first
  // -------------------------
  function takeSnapshot(form) {
    // text, selects and checkboxes (files are checked separately)
    return JSON.stringify([...new FormData(form).entries()].filter(([, v]) => typeof v === "string"));
  }

  function isDirty() {
    if (!activeForm) return false;
    const pickedFile = [...activeForm.querySelectorAll('input[type="file"]')].some(i => i.files.length > 0);
    return pickedFile || takeSnapshot(activeForm) !== cleanSnapshot;
  }

  function askUnsaved() {
    if (unsavedDialog.open) return Promise.resolve("stay");

    return new Promise(resolve => {
      unsavedDialog.querySelector('[data-choice="save"]').onclick = () => {
        unsavedDialog.close();
        resolve("save");
      };
      unsavedDialog.querySelector('[data-choice="discard"]').onclick = () => {
        unsavedDialog.close();
        resolve("discard");
      };
      // Cancel button, or Escape: close the dialog and stay where you are
      unsavedDialog.querySelector('[data-choice="stay"]').onclick = () => unsavedDialog.close();
      unsavedDialog.addEventListener("close", () => resolve("stay"), { once: true });
      unsavedDialog.showModal();
    });
  }

  // runs `proceed` right away if there's nothing unsaved, otherwise asks first
  function guardUnsaved(proceed) {
    if (!isDirty()) {
      proceed();
      return;
    }

    askUnsaved().then(choice => {
      if (choice === "discard") {
        proceed();
        return;
      }

      if (choice === "save") {
        // a required field is empty: stay here and show which one
        if (!activeForm.reportValidity()) return;

        afterSave = proceed;
        activeForm.requestSubmit();
      }
    });
  }

  // the submit handlers pick up the pending "then continue" action
  function takeAfterSave() {
    const next = afterSave;
    afterSave = null;
    return next;
  }

  async function finishSave(refreshFn, message, next) {
    closeDrawer();
    await refreshFn();
    showToast(message);
    if (next) next();
  }

  drawerCloseBtn.addEventListener("click", () => guardUnsaved(closeDrawer));

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && drawer.classList.contains("open") && !unsavedDialog.open) {
      guardUnsaved(closeDrawer);
    }
  });

  // leaving or reloading the page with unsaved edits gets the browser's own warning
  window.addEventListener("beforeunload", e => {
    if (isDirty()) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  // small message at the bottom-left (replaces the alert pop-ups)
  function showToast(message, isError = false) {
    let toast = document.getElementById("toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "toast";
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = "toast show" + (isError ? " error" : "");
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove("show"), 3500);
  }

  // re-fetch after a save so the cards show the new info, keeping your filters as they are
  function refreshPhotocardPicker() {
    return fetch("/api/ownedPhotocards").then(r => r.json()).then(cards => {
      allPhotocardsForPicker = cards;
      applyPickerFilters();
    }).catch(err => console.error("Failed to refresh photocards:", err));
  }

  function refreshAlbumPicker() {
    return fetch("/api/ownedItems").then(r => r.json()).then(items => {
      allItemsForPicker = items;
      applyAlbumPickerFilters();
    }).catch(err => console.error("Failed to refresh albums:", err));
  }

  function refreshDollPicker() {
    return fetch("/api/ownedDolls").then(r => r.json()).then(dolls => {
      allDollsForPicker = dolls;
      applyDollPickerFilters();
    }).catch(err => console.error("Failed to refresh dolls:", err));
  }

  // -------------------------
  // Helper Functions
  // -------------------------
  function hideAllForms() {
    photocardForm.classList.add("hidden");
    albumForm.classList.add("hidden");
    dollForm.classList.add("hidden");
  }

function setFormValues(form, values) {
  for (const [key, val] of Object.entries(values)) {
    const el = form.elements[key];
    if (!el) continue;

    if (el.type === "checkbox") {
      el.checked = !!val;      // 1 → ticked, 0/null → unticked
    } else {
      el.value = val;
    }
  }
}

  // -------------------------
  // Photocard browser: search/filter a museum-style grid instead of
  // scrolling one giant dropdown, then click a card to load it below.
  // -------------------------
  let allPhotocardsForPicker = [];
  let selectedPhotocardCard = null;

  const pcPickerFilterState = {
    artist_name: "all",
    member: "all",
    era: "all",
    region: "all",
    nameSearch: ""
  };
  let pcPickerIdSearchTerm = "";

  const pcGroupFilterEl = document.getElementById("editPcGroupFilter");
  const pcMemberFilterEl = document.getElementById("editPcMemberFilter");
  const pcEraFilterEl = document.getElementById("editPcEraFilter");
  const pcRegionFilterEl = document.getElementById("editPcRegionFilter");
  const pcIdSearchEl = document.getElementById("editPcIdSearch");
  const pcNameSearchEl = document.getElementById("editPcNameSearch");
  const photocardPickerGrid = document.getElementById("editPhotocardsGrid");

  function clearPhotocardSelection() {
    if (selectedPhotocardCard) {
      selectedPhotocardCard.classList.remove("selected");
      selectedPhotocardCard = null;
    }
  }

  function loadPhotocardPicker() {
    fetch("/api/ownedPhotocards")
      .then(res => res.json())
      .then(cards => {
        allPhotocardsForPicker = cards;
        populatePickerFilters();
        applyPickerFilters();
      })
      .catch(err => console.error("Failed to load photocards:", err));
  }

  function populatePickerFilters() {
    pcGroupFilterEl.innerHTML = `<option value="all">All Groups</option>`;
    pcMemberFilterEl.innerHTML = `<option value="all">All Members</option>`;
    pcEraFilterEl.innerHTML = `<option value="all">All Eras</option>`;
    pcRegionFilterEl.innerHTML = `<option value="all">All Regions</option>`;

    const groups = [...new Set(allPhotocardsForPicker.map(p => p.artist_name).filter(Boolean))].sort();
    const members = [...new Set(allPhotocardsForPicker.map(p => p.member).filter(Boolean))].sort();
    const eras = [...new Set(allPhotocardsForPicker.map(p => p.era).filter(Boolean))].sort();
    const regions = [...new Set(allPhotocardsForPicker.map(p => p.region).filter(Boolean))].sort();

    groups.forEach(g => pcGroupFilterEl.appendChild(new Option(g, g)));
    members.forEach(m => pcMemberFilterEl.appendChild(new Option(m, m)));
    eras.forEach(e => pcEraFilterEl.appendChild(new Option(e, e)));
    regions.forEach(r => pcRegionFilterEl.appendChild(new Option(formatLabel(r), r)));
  }

  function applyPickerFilters() {
    let filtered = [...allPhotocardsForPicker];

    if (pcPickerFilterState.artist_name !== "all") {
      filtered = filtered.filter(pc =>
        pc.artist_name?.toLowerCase() === pcPickerFilterState.artist_name.toLowerCase()
      );
    }

    if (pcPickerFilterState.member !== "all") {
      filtered = filtered.filter(pc =>
        pc.member?.toLowerCase() === pcPickerFilterState.member.toLowerCase()
      );
    }

    if (pcPickerFilterState.era !== "all") {
      filtered = filtered.filter(pc =>
        pc.era?.toLowerCase() === pcPickerFilterState.era.toLowerCase()
      );
    }

    if (pcPickerFilterState.region !== "all") {
      filtered = filtered.filter(pc =>
        pc.region?.toLowerCase() === pcPickerFilterState.region.toLowerCase()
      );
    }

    if (pcPickerIdSearchTerm !== "") {
      filtered = filtered.filter(pc => String(pc.id) === pcPickerIdSearchTerm);
    }

    if (pcPickerFilterState.nameSearch) {
      const search = pcPickerFilterState.nameSearch;
      filtered = filtered.filter(pc =>
        pc.pc_version?.toLowerCase().includes(search) ||
        pc.member?.toLowerCase().includes(search) ||
        pc.era?.toLowerCase().includes(search) ||
        pc.outfit?.toLowerCase().includes(search) ||
        pc.variant?.toLowerCase().includes(search) ||
        pc.format?.toLowerCase().includes(search) ||
        pc.region?.toLowerCase().includes(search)
      );
    }

    renderPhotocardPicker(filtered);
  }

  function renderPhotocardPicker(cards) {
    photocardPickerGrid.innerHTML = "";

    if (cards.length === 0) {
      photocardPickerGrid.innerHTML = `<p class="empty-state">No photocards match your filters.</p>`;
      return;
    }

    cards.forEach(pc => {
      const card = document.createElement("div");
      card.className = "item-card picker-card";
      card.dataset.id = pc.id;

      const { label: pcLabel, legacy: pcLegacy } = buildPhotocardLabel(pc);

      card.innerHTML = `
        <div class="image-wrapper">
          ${pc.image_front_url ? `<img src="${pc.image_front_url}" alt="${pc.member}" class="image">` : ""}
        </div>

        <div class="main-text">
          <h3 class="title-text">${pc.member}</h3>
          <p class="sub-text">${pc.artist_name}</p>
        </div>

        <span class="rarity-badge ${getRarityClass(pc.pc_rarity)}">
          ${formatLabel(pc.pc_rarity) || "Unknown"}
        </span>

        <div class="pc-label">
          ${pcLabel}
          ${pcLegacy ? '<span class="legacy-tag">Needs era/outfit</span>' : ''}
        </div>

        <div class="picker-id">ID #${pc.id}</div>

        <button type="button" class="picker-select-btn">Edit this card</button>
      `;

      card.querySelector(".picker-select-btn").addEventListener("click", () => {
        selectPhotocardForEdit(pc.id, card);
      });

      photocardPickerGrid.appendChild(card);
    });
  }

  function selectPhotocardForEdit(id, cardEl) {
    guardUnsaved(() => {
      // the grid may have been redrawn while saving, so find the card again
      const liveCard = photocardPickerGrid.querySelector(`.picker-card[data-id="${id}"]`) || cardEl;

      currentCategory = "photocard";
      currentItemId = id;

      clearPhotocardSelection();
      liveCard.classList.add("selected");
      selectedPhotocardCard = liveCard;

      loadItemData(`/api/ownedPhotocards/${id}`, photocardForm, mapPhotocardData);
    });
  }

  pcGroupFilterEl.addEventListener("change", e => {
    pcPickerFilterState.artist_name = e.target.value;
    applyPickerFilters();
  });

  pcMemberFilterEl.addEventListener("change", e => {
    pcPickerFilterState.member = e.target.value;
    applyPickerFilters();
  });

  pcEraFilterEl.addEventListener("change", e => {
    pcPickerFilterState.era = e.target.value;
    applyPickerFilters();
  });

  pcRegionFilterEl.addEventListener("change", e => {
    pcPickerFilterState.region = e.target.value;
    applyPickerFilters();
  });

  pcIdSearchEl.addEventListener("input", e => {
    pcPickerIdSearchTerm = e.target.value.trim();
    applyPickerFilters();
  });

  pcNameSearchEl.addEventListener("input", e => {
    pcPickerFilterState.nameSearch = e.target.value.toLowerCase().trim();
    applyPickerFilters();
  });

  // -------------------------
  // Album browser: same idea as the photocard picker above, just against
  // /api/ownedItems and the album fields (much smaller list, but keeps
  // the interaction consistent between the two categories).
  // -------------------------
  let allItemsForPicker = [];
  let selectedAlbumCard = null;

  const itemPickerFilterState = {
    item_type: "all",
    artist_name: "all",
    region: "all",
    nameSearch: ""
  };
  let itemPickerIdSearchTerm = "";

  const itemTypeFilterEl = document.getElementById("editItemTypeFilter");
  const itemGroupFilterEl = document.getElementById("editItemGroupFilter");
  const itemRegionFilterEl = document.getElementById("editItemRegionFilter");
  const itemIdSearchEl = document.getElementById("editItemIdSearch");
  const itemNameSearchEl = document.getElementById("editItemNameSearch");
  const itemPickerGrid = document.getElementById("editItemsGrid");

  function clearAlbumSelection() {
    if (selectedAlbumCard) {
      selectedAlbumCard.classList.remove("selected");
      selectedAlbumCard = null;
    }
  }

  function loadAlbumPicker() {
    fetch("/api/ownedItems")
      .then(res => res.json())
      .then(items => {
        allItemsForPicker = items;
        populateAlbumPickerFilters();
        applyAlbumPickerFilters();
      })
      .catch(err => console.error("Failed to load albums:", err));
  }

  function populateAlbumPickerFilters() {
    itemGroupFilterEl.innerHTML = `<option value="all">All Artists</option>`;
    itemRegionFilterEl.innerHTML = `<option value="all">All Regions</option>`;

    const groups = [...new Set(allItemsForPicker.map(i => i.artist_name).filter(Boolean))].sort();
    const regions = [...new Set(allItemsForPicker.map(i => i.region).filter(Boolean))].sort();

    groups.forEach(g => itemGroupFilterEl.appendChild(new Option(g, g)));
    regions.forEach(r => itemRegionFilterEl.appendChild(new Option(formatLabel(r), r)));
  }

  function applyAlbumPickerFilters() {
    let filtered = [...allItemsForPicker];

    if (itemPickerFilterState.item_type !== "all") {
      filtered = filtered.filter(item =>
        item.item_type?.toLowerCase() === itemPickerFilterState.item_type.toLowerCase()
      );
    }

    if (itemPickerFilterState.artist_name !== "all") {
      filtered = filtered.filter(item =>
        item.artist_name?.toLowerCase() === itemPickerFilterState.artist_name.toLowerCase()
      );
    }

    if (itemPickerFilterState.region !== "all") {
      filtered = filtered.filter(item =>
        item.region?.toLowerCase() === itemPickerFilterState.region.toLowerCase()
      );
    }

    if (itemPickerIdSearchTerm !== "") {
      filtered = filtered.filter(item => String(item.id) === itemPickerIdSearchTerm);
    }

    if (itemPickerFilterState.nameSearch) {
      const search = itemPickerFilterState.nameSearch;
      filtered = filtered.filter(item =>
        item.item_name?.toLowerCase().includes(search) ||
        item.artist_name?.toLowerCase().includes(search) ||
        item.region?.toLowerCase().includes(search)
      );
    }

    renderAlbumPicker(filtered);
  }

  function renderAlbumPicker(items) {
    itemPickerGrid.innerHTML = "";

    if (items.length === 0) {
      itemPickerGrid.innerHTML = `<p class="empty-state">No albums/items match your filters.</p>`;
      return;
    }

    items.forEach(item => {
      const card = document.createElement("div");
      card.className = "item-card picker-card";
      card.dataset.id = item.id;

      card.innerHTML = `
        <div class="image-wrapper square">
          ${item.image_front_url ? `<img src="${item.image_front_url}" alt="${item.item_name}" class="image">` : ""}
        </div>

        <div class="main-text">
          <h3 class="title-text">${item.item_name}</h3>
          <p class="sub-text">${item.artist_name}</p>
        </div>

        <span class="rarity-badge ${getRarityClass(item.item_rarity)}">
          ${formatLabel(item.item_rarity) || "Unknown"}
        </span>

        <div class="pc-label">${formatLabel(item.item_type) || "Unknown"}</div>

        <div class="picker-id">ID #${item.id}</div>

        <button type="button" class="picker-select-btn">Edit this item</button>
      `;

      card.querySelector(".picker-select-btn").addEventListener("click", () => {
        selectAlbumForEdit(item.id, card);
      });

      itemPickerGrid.appendChild(card);
    });
  }

  function selectAlbumForEdit(id, cardEl) {
    guardUnsaved(() => {
      const liveCard = itemPickerGrid.querySelector(`.picker-card[data-id="${id}"]`) || cardEl;

      currentCategory = "album";
      currentItemId = id;

      clearAlbumSelection();
      liveCard.classList.add("selected");
      selectedAlbumCard = liveCard;

      loadItemData(`/api/ownedItems/${id}`, albumForm, mapAlbumData);
    });
  }

  itemTypeFilterEl.addEventListener("change", e => {
    itemPickerFilterState.item_type = e.target.value;
    applyAlbumPickerFilters();
  });

  itemGroupFilterEl.addEventListener("change", e => {
    itemPickerFilterState.artist_name = e.target.value;
    applyAlbumPickerFilters();
  });

  itemRegionFilterEl.addEventListener("change", e => {
    itemPickerFilterState.region = e.target.value;
    applyAlbumPickerFilters();
  });

  itemIdSearchEl.addEventListener("input", e => {
    itemPickerIdSearchTerm = e.target.value.trim();
    applyAlbumPickerFilters();
  });

  itemNameSearchEl.addEventListener("input", e => {
    itemPickerFilterState.nameSearch = e.target.value.toLowerCase().trim();
    applyAlbumPickerFilters();
  });


  // -------------------------
  // Doll browser: same idea as the photocard picker above, just against
  // /api/ownedDolls and the doll fields (much smaller list, but keeps
  // the interaction consistent between the two categories).
  // -------------------------
  let allDollsForPicker = [];
  let selectedDollCard = null;

  const dollPickerFilterState = {
    character: "all",
    brand: "all",
    nameSearch: ""
  };
  let dollPickerIdSearchTerm = "";

  const dollCharacterFilterEl = document.getElementById("editCharacterFilter");
  const dollIdSearchEl = document.getElementById("editDollIdSearch");
  const dollBrandFilterEl = document.getElementById("editBrandFilter");
  const dollNameSearchEl = document.getElementById("editDollNameSearch");
  const dollPickerGrid = document.getElementById("editDollsGrid");

  function clearDollSelection() {
    if (selectedDollCard) {
      selectedDollCard.classList.remove("selected");
      selectedDollCard = null;
    }
  }

  function loadDollPicker() {
    fetch("/api/ownedDolls")
      .then(res => res.json())
      .then(doll => {
        allDollsForPicker = doll;
        populateDollPickerFilters();
        applyDollPickerFilters();
      })
      .catch(err => console.error("Failed to load dolls:", err));
  }

  function populateDollPickerFilters() {
    dollBrandFilterEl.innerHTML = `<option value="all">All Brands</option>`;
    dollCharacterFilterEl.innerHTML = `<option value="all">All Characters</option>`;

    const brand = [...new Set(allDollsForPicker.map(i => i.brand).filter(Boolean))].sort();
    const character = [...new Set(allDollsForPicker.map(i => i.character).filter(Boolean))].sort();

    brand.forEach(g => dollBrandFilterEl.appendChild(new Option(formatLabel(g), g)));
    character.forEach(r => dollCharacterFilterEl.appendChild(new Option(formatLabel(r), r)));
  }

  function applyDollPickerFilters() {
    let filtered = [...allDollsForPicker];

    if (dollPickerFilterState.character !== "all") {
      filtered = filtered.filter(doll =>
        doll.character?.toLowerCase() === dollPickerFilterState.character.toLowerCase()
      );
    }

    if (dollPickerFilterState.brand !== "all") {
      filtered = filtered.filter(doll =>
        doll.brand?.toLowerCase() === dollPickerFilterState.brand.toLowerCase()
      );
    }

    if (dollPickerIdSearchTerm !== "") {
      filtered = filtered.filter(doll => String(doll.id) === dollPickerIdSearchTerm);
    }

    if (dollPickerFilterState.nameSearch) {
      const search = dollPickerFilterState.nameSearch;
      filtered = filtered.filter(doll =>
        doll.character?.toLowerCase().includes(search) ||
        doll.brand?.toLowerCase().includes(search)
      );
    }

    renderDollPicker(filtered);
  }

  function renderDollPicker(doll) {
    dollPickerGrid.innerHTML = "";

    if (doll.length === 0) {
      dollPickerGrid.innerHTML = `<p class="empty-state">No dolls match your filters.</p>`;
      return;
    }

    doll.forEach(doll => {
      const card = document.createElement("div");
      card.className = "item-card picker-card";
      card.dataset.id = doll.id;

      card.innerHTML = `
        <div class="image-wrapper square">
          ${doll.image_front_url ? `<img src="${doll.image_front_url}" alt="${doll.character}" class="image">` : ""}
        </div>

        <div class="main-text">
          <h3 class="title-text">${doll.character}</h3>
          <p class="sub-text">${formatLabel(doll.brand)}</p>
        </div>

        <div class="doll-label">${formatLabel(doll.doll_type) || "Unknown"}</div>

        <div class="picker-id">ID #${doll.id}</div>

        <button type="button" class="picker-select-btn">Edit this doll</button>
      `;

      card.querySelector(".picker-select-btn").addEventListener("click", () => {
        selectDollForEdit(doll.id, card);
      });

      dollPickerGrid.appendChild(card);
    });
  }

  function selectDollForEdit(id, cardEl) {
    guardUnsaved(() => {
      const liveCard = dollPickerGrid.querySelector(`.picker-card[data-id="${id}"]`) || cardEl;

      currentCategory = "doll";
      currentItemId = id;

      clearDollSelection();
      liveCard.classList.add("selected");
      selectedDollCard = liveCard;

      loadItemData(`/api/ownedDolls/${id}`, dollForm, mapDollData);
    });
  }

  dollBrandFilterEl.addEventListener("change", e => {
    dollPickerFilterState.brand = e.target.value;
    applyDollPickerFilters();
  });

  dollCharacterFilterEl.addEventListener("change", e => {
    dollPickerFilterState.character = e.target.value;
    applyDollPickerFilters();
  });

  dollIdSearchEl.addEventListener("input", e => {
    dollPickerIdSearchTerm = e.target.value.trim();
    applyDollPickerFilters();
  });

  dollNameSearchEl.addEventListener("input", e => {
    dollPickerFilterState.nameSearch = e.target.value.toLowerCase().trim();
    applyDollPickerFilters();
  });

  // -------------------------
  // Form submission (updates the database with your edits)
  // -------------------------
  photocardForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const next = takeAfterSave();

    if (!currentItemId) {
      console.error("No photocard selected");
      return;
    }

    const formData = new FormData(photocardForm);


    const res = await fetch(`/api/ownedPhotocards/${currentItemId}`, {
    method: "PUT",
    body: formData
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Server error response:", text);
      showToast("Photocard update failed - check the server terminal.", true);
      return;
    }

    const data = await res.json();
    console.log("Success:", data);
    console.log("Update result:", data);
    await finishSave(refreshPhotocardPicker, "Photocard updated!", next);
  });

  albumForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const next = takeAfterSave();

    if (!currentItemId) {
      console.error("No album selected");
      return;
    }

    const formData = new FormData(albumForm);

    const res = await fetch(`/api/ownedItems/${currentItemId}`, {
      method: "PUT",
      body: formData
    });

    if (!res.ok) {
      console.error("Server error response:", await res.text());
      showToast("Album update failed - check the server terminal.", true);
      return;
    }

    const data = await res.json();
    console.log("Success:", data);
    console.log("Update result:", data);
    await finishSave(refreshAlbumPicker, "Album updated!", next);
  });

  dollForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const next = takeAfterSave();

    if (!currentItemId) {
      console.error("No doll selected");
      return;
    }

    const formData = new FormData(dollForm);

    const res = await fetch(`/api/ownedDolls/${currentItemId}`, {
      method: "PUT",
      body: formData
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error("Server error response:", err);
      showToast(`Doll update failed: ${err.error || "check the server terminal."}`, true);
      return;
    }

    const data = await res.json();
    console.log("Success:", data);
    console.log("Update result:", data);
    await finishSave(refreshDollPicker, "Doll updated!", next);
  });

});
