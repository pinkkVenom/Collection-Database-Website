document.addEventListener("DOMContentLoaded", () => {
  initMuseum();
});

const overviewGrid = document.getElementById("overviewGrid");
const itemsGrid = document.getElementById("itemsGrid");
const photocardsGrid = document.getElementById("photocardsGrid");
const dollsGrid = document.getElementById("dollsGrid");
const tabs = document.querySelectorAll(".tab");
const tabContents = document.querySelectorAll(".tab-content");

const albumFilterState = {
  item_type: "all",
  artist_name: "all",
  region: "all",
  nameSearch: ""
};

const photocardFilterState = {
  artist_name: "all",
  member: "all",
  era: "all",
  region: "all",
  nameSearch: ""
};

const dollFilterState = {
  brand: "all",
  nameSearch: ""
};

let itemIdSearchTerm = "";
let pcIdSearchTerm = "";
let dollIdSearchTerm = "";

// escapes user-typed text (notes like "<3", etc.) before it goes into innerHTML
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// -------------------------
// formatLabel / getRarityClass / buildPhotocardLabel now live in
// photocard-utils.js (shared with edit-item.js's picker) — see that file.
// -------------------------

function formatRarity(tier) {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}

// -------------------------
//gets all data at once
// -------------------------
async function loadData() {
  const [itemsRes, pcsRes, dollsRes] = await Promise.all([
    fetch("/api/ownedItems"),
    fetch("/api/ownedPhotocards"),
    fetch("/api/ownedDolls")
  ]);

  allItems = await itemsRes.json();
  allPhotocards = await pcsRes.json();
  allDolls = await dollsRes.json();

  populateItemFilters();
  populatePhotocardFilters();
}

// -------------------------
//rendering/loading active tab
// -------------------------
function renderInitialTab() {
  const activeTab = document.querySelector(".tab.active");

  if (!activeTab) return;

  const tabId = activeTab.dataset.tab;

  // Clear all grids first
  overviewGrid.innerHTML = "";
  itemsGrid.innerHTML = "";
  photocardsGrid.innerHTML = "";
  dollsGrid.innerHTML = "";

  if (tabId === "overviewTab") {
    renderOverview();
  }

  if (tabId === "itemsTab") {
    applyItemFilters(); // respects saved filter state
  }

  if (tabId === "photocardsTab") {
    applyPhotocardFilters();
  }

  if (tabId === "dollsTab") {
    applyDollFilters();
  }
}

// -------------------------
//change active tab based on which button the user clicks
// -------------------------
function setupTabListeners() {
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tabContents.forEach(tc => tc.classList.remove("active"));

      tab.classList.add("active");
      document.getElementById(tab.dataset.tab).classList.add("active");

      renderInitialTab();
    });
  });
}


// -------------------------
//MUSEUM PAGE INITIALIZATION
// -------------------------
async function initMuseum() {
  await loadData();
  renderInitialTab();
  setupTabListeners();
}

// -------------------------
//random mix for Overview
// -------------------------
function renderOverview() {
  const grid = document.getElementById("overviewGrid");
  grid.innerHTML = "";

  // Combine albums, photocards and dolls
  const combined = [...allItems, ...allPhotocards, ...allDolls];
    
  if (combined.length === 0) return;

  // Shuffle array and pick first N items (e.g., 10)
  const shuffled = combined.sort(() => 0.5 - Math.random()).slice(0, 10);

  shuffled.forEach(item => {
    const card = document.createElement("div");
    card.className = "item-card";

    if (item.item_name) {
      // Album
      card.innerHTML = `
        <div class="image-wrapper square">
            ${item.image_front_url ? `<img src="${item.image_front_url}" alt="${item.member}" class="image">` : ""}
        </div>
        <div class="main-text">
            <h3 class="title-text">${item.item_name}</h3>
            <p class="sub-text">${item.artist_name}</p>
        </div>
      `;
    } else if (item.character) {
      // Doll
      card.innerHTML = `
        <div class="image-wrapper">
            ${item.image_front_url ? `<img src="${escapeHtml(item.image_front_url)}" alt="${escapeHtml(item.character)}" class="image">` : ""}
        </div>
        <div class="main-text">
            <h3 class="title-text">${escapeHtml(item.character)}</h3>
            <p class="sub-text">${escapeHtml(formatLabel(item.brand))}</p>
        </div>
      `;
    } else if (item.member) {
      // Photocard
      card.innerHTML = `
        <div class="image-wrapper">
            ${item.image_front_url ? `<img src="${item.image_front_url}" alt="${item.member}" class="image">` : ""}
        </div>
        <div class="main-text">
            <h3 class="title-text">${item.member}</h3>
            <p class="sub-text">${item.artist_name}</p>
        </div>
      `;
    }

    grid.appendChild(card);
  });
}

// -------------------------
//retrieve album filters
// -------------------------
let allItems = [];

function populateItemFilters() {
  const groupSelect = document.getElementById("itemGroupFilter");
  const regionSelect = document.getElementById("itemRegionFilter");

  groupSelect.innerHTML = `<option value="all">All Artists</option>`;

  const groups = [...new Set(
    allItems
      .map(i => i.artist_name)
      .filter(Boolean)
  )].sort();

  groups.forEach(g => {
    groupSelect.appendChild(new Option(g, g));
  });

  if (regionSelect) {
    regionSelect.innerHTML = `<option value="all">All Regions</option>`;
    const regions = [...new Set(allItems.map(i => i.region).filter(Boolean))].sort();
    regions.forEach(r => regionSelect.appendChild(new Option(formatLabel(r), r)));
  }
}

function renderItems(items) {
  const grid = document.getElementById("itemsGrid");
  grid.innerHTML = "";

  if (items.length === 0) {
    grid.innerHTML = `<p class="empty-state">No items match your filters.</p>`;
    return;
  }

  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "item-card";
    let cardHTML = `
    <div class="image-wrapper square">
        ${item.image_front_url ? `<img src="${item.image_front_url}" alt="${item.member}" class="image">` : ""}
    </div>
    <div class="main-text">
        <h3 class="title-text">${item.item_name}</h3>
        <p class="sub-text">${item.artist_name}</p>
    </div>
    <div class="text-meta">
        <div><span>Item Type</span><span>${formatLabel(item.item_type) || "Unknown"}</span></div>
        <div><span>Publishing Label</span><span>${item.publishing_label || "Unknown"}</span></div>
        <div>
          <span>KOMCA</span>
          <span>
            ${
              item.komca_number !== null && item.komca_number !== undefined
                ? item.komca_number
                : "Unknown"
            }
          </span>
        </div>
        <div><span>Release Date</span><span>${item.release_date || "Unknown"}</span></div>
        <div><span>Region</span><span>${formatLabel(item.region) || "Unknown"}</span></div>
        <div>
          <span>Rarity</span>
          <span>${formatLabel(item.item_rarity) || "Unknown"}</span>
        </div>
        <div><span>Purchase Location</span><span>${item.purchase_location || "Unknown"}</span></div>
        <div><span>Condition</span><span>${formatLabel(item.condition) || "Unknown"}</span></div>
        <div><span>Estimated Market Price</span><span>${item.est_marketprice || "Unknown"}</span></div>
        <div><span>ID</span><span>${item.id}</span></div>
    `;

    // Only add notes div if notes exist and are not empty or just whitespace
    if (item.notes && item.notes.trim() !== "") {
        cardHTML += `
        <div class="notes">
            <strong>Notes:</strong> ${item.notes}
        </div>
        `;
  }
    card.innerHTML = cardHTML;
    grid.appendChild(card);
  });
}

document.getElementById("itemTypeFilter").addEventListener("change", e => {
  albumFilterState.item_type = e.target.value;
  applyItemFilters();
});

document.getElementById("itemGroupFilter").addEventListener("change", e => {
  albumFilterState.artist_name = e.target.value;
  applyItemFilters();
});

const itemRegionFilterEl = document.getElementById("itemRegionFilter");
if (itemRegionFilterEl) {
  itemRegionFilterEl.addEventListener("change", e => {
    albumFilterState.region = e.target.value;
    applyItemFilters();
  });
}

document.getElementById("itemIdSearch").addEventListener("input", e => {
  itemIdSearchTerm = e.target.value.trim();
  applyItemFilters();
});

document.getElementById("itemNameSearch")
  .addEventListener("input", e => {
    albumFilterState.nameSearch = e.target.value.toLowerCase().trim();
    applyItemFilters();
});


function applyItemFilters() {
  let filtered = [...allItems];

  if (albumFilterState.item_type !== "all") {
    filtered = filtered.filter(item =>
      item.item_type?.toLowerCase() === albumFilterState.item_type.toLowerCase()
    );
  }

  if (albumFilterState.artist_name !== "all") {
    filtered = filtered.filter(item =>
      item.artist_name?.toLowerCase() === albumFilterState.artist_name.toLowerCase()
    );
  }

  if (albumFilterState.region !== "all") {
    filtered = filtered.filter(item =>
      item.region?.toLowerCase() === albumFilterState.region.toLowerCase()
    );
  }

  if (itemIdSearchTerm !== "") {
    albumFilterState.item_type = "all";
    albumFilterState.artist_name = "all";
    albumFilterState.region = "all";
    filtered = filtered.filter(item =>
      String(item.id) === itemIdSearchTerm
    );
  }
  if (albumFilterState.nameSearch) {
    const search = albumFilterState.nameSearch;

    filtered = filtered.filter(item =>
      item.item_name?.toLowerCase().includes(search) ||
      item.artist_name?.toLowerCase().includes(search) ||
      item.region?.toLowerCase().includes(search)
    );
  }


  renderItems(filtered);
}

// -------------------------
//retrieve photocard filters
// -------------------------
let allPhotocards = [];

function populatePhotocardFilters() {
  const groupSelect = document.getElementById("pcGroupFilter");
  const memberSelect = document.getElementById("pcMemberFilter");
  const eraSelect = document.getElementById("pcEraFilter");
  const regionSelect = document.getElementById("pcRegionFilter");

  const groups = [...new Set(allPhotocards.map(p => p.artist_name))].sort();
  const members = [...new Set(allPhotocards.map(p => p.member))].sort();
  const eras = [...new Set(allPhotocards.map(p => p.era).filter(Boolean))].sort();
  const regions = [...new Set(allPhotocards.map(p => p.region).filter(Boolean))].sort();

  groups.forEach(g => groupSelect.appendChild(new Option(g, g)));
  members.forEach(m => memberSelect.appendChild(new Option(m, m)));
  if (eraSelect) eras.forEach(e => eraSelect.appendChild(new Option(e, e)));
  if (regionSelect) regions.forEach(r => regionSelect.appendChild(new Option(formatLabel(r), r)));
}

function renderPhotocards(cards) {
  const grid = document.getElementById("photocardsGrid");
  grid.innerHTML = "";

  if (cards.length === 0) {
    grid.innerHTML = `<p class="empty-state">No photocards found.</p>`;
    return;
  }

  cards.forEach(pc => {
    const card = document.createElement("div");
    card.className = "item-card";

    const imageHTML = pc.image_front_url
      ? `
        <div class="pc-flip-card">
          <div class="pc-flip-inner ${pc.image_back_url}">
            <div class="pc-front">
              <img src="${pc.image_front_url}" alt="${pc.member} front">
            </div>
            <div class="pc-back">
              ${
                pc.image_back_url
                  ? `<img src="${pc.image_back_url}" alt="${pc.member} back">`
                  : `
                    <div class="pc-back-placeholder">
                      <span>No image yet</span>
                    </div>
                  `
              }
            </div>
          </div>
        </div>
      `
      : '';

    const { label: pcLabel, legacy: pcLegacy } = buildPhotocardLabel(pc);

    let cardHTML = `
      <div class="image-wrapper">
        ${imageHTML}
      </div>

      <div class="main-text">
        <h3 class="title-text">${pc.member}</h3>
        <p class="sub-text">${pc.artist_name}</p>
      </div>

      <div>
        <span>Rarity</span>
        <span class="rarity-badge ${getRarityClass(pc.pc_rarity)}">
          ${formatLabel(pc.pc_rarity) || "Unknown"}
        </span>
      </div>

      <div class="pc-label">
        ${pcLabel}
        ${pcLegacy ? '<span class="legacy-tag">Needs era/outfit</span>' : ''}
      </div>

      <div class="text-meta">
        <div><span>Source</span><span>${formatLabel(pc.pc_source) || "Unknown"}</span></div>
        <div><span>Region</span><span>${formatLabel(pc.region) || "Unknown"}</span></div>
        <div><span>Trade Value</span><span class="highlight">${pc.trade_value || "Unknown"}</span></div>
        <div><span>Condition</span><span>${formatLabel(pc.condition) || "Unknown"}</span></div>
        <div><span>Purchase</span><span>${pc.purchase_location || "Unknown"}</span></div>
        <div><span>ID</span><span>${pc.id}</span></div>
      </div>
    `;

    // Notes go OUTSIDE meta and only render if meaningful
    if (pc.notes && pc.notes.trim() !== "") {
      cardHTML += `
        <div class="notes">
          <strong>Notes:</strong> ${pc.notes}
        </div>
      `;
    }

    card.innerHTML = cardHTML;
    grid.appendChild(card);
  });
}

// -------------------------
//handlers for filtering
//(filtering by group, member)
//(id search function)
//(photocard flips when clicked so you can see the back)
// -------------------------
document.getElementById("pcGroupFilter").addEventListener("change", e => {
  photocardFilterState.artist_name = e.target.value;
  applyPhotocardFilters();
});

document.getElementById("pcMemberFilter").addEventListener("change", e => {
  photocardFilterState.member = e.target.value;
  applyPhotocardFilters();
});

const pcEraFilterEl = document.getElementById("pcEraFilter");
if (pcEraFilterEl) {
  pcEraFilterEl.addEventListener("change", e => {
    photocardFilterState.era = e.target.value;
    applyPhotocardFilters();
  });
}

const pcRegionFilterEl = document.getElementById("pcRegionFilter");
if (pcRegionFilterEl) {
  pcRegionFilterEl.addEventListener("change", e => {
    photocardFilterState.region = e.target.value;
    applyPhotocardFilters();
  });
}

document.getElementById("pcIdSearch").addEventListener("input", e => {
  pcIdSearchTerm = e.target.value.trim();
  applyPhotocardFilters();
});

document.getElementById("pcNameSearch")
  .addEventListener("input", e => {
    photocardFilterState.nameSearch = e.target.value.toLowerCase().trim();
    applyPhotocardFilters();
});

document.addEventListener('click', (e) => {
  const flipInner = e.target.closest('.pc-flip-inner');

  if (!flipInner || flipInner.classList.contains('no-flip')) return;

  flipInner.classList.toggle('flipped');
});

// -------------------------
//apply filters to webpage
// -------------------------
function applyPhotocardFilters() {
  let filtered = [...allPhotocards];

  if (photocardFilterState.artist_name !== "all") {
    filtered = filtered.filter(pc =>
      pc.artist_name?.toLowerCase() === photocardFilterState.artist_name.toLowerCase()
    );
  }

  if (photocardFilterState.member !== "all") {
    filtered = filtered.filter(pc =>
      pc.member?.toLowerCase() === photocardFilterState.member.toLowerCase()
    );
  }

  if (photocardFilterState.era !== "all") {
    filtered = filtered.filter(pc =>
      pc.era?.toLowerCase() === photocardFilterState.era.toLowerCase()
    );
  }

  if (photocardFilterState.region !== "all") {
    filtered = filtered.filter(pc =>
      pc.region?.toLowerCase() === photocardFilterState.region.toLowerCase()
    );
  }

  if (pcIdSearchTerm !== "") {
    photocardFilterState.artist_name = "all";
    photocardFilterState.member = "all";
    photocardFilterState.era = "all";
    photocardFilterState.region = "all";
    filtered = filtered.filter(pc =>
      String(pc.id) === pcIdSearchTerm
    );
  }

  if (photocardFilterState.nameSearch) {
    const search = photocardFilterState.nameSearch;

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

  renderPhotocards(filtered);
}

// -------------------------
//dolls: data, cards, filters
// -------------------------
let allDolls = [];

function renderDolls(dolls) {
  const grid = document.getElementById("dollsGrid");
  grid.innerHTML = "";

  if (dolls.length === 0) {
    grid.innerHTML = `<p class="empty-state">No dolls found.</p>`;
    return;
  }

  dolls.forEach(doll => {
    const card = document.createElement("div");
    card.className = "item-card";

    let cardHTML = `
      <div class="image-wrapper">
        ${doll.image_front_url ? `<img src="${escapeHtml(doll.image_front_url)}" alt="${escapeHtml(doll.character)}" class="image">` : ""}
      </div>

      <div class="main-text">
        <h3 class="title-text">${escapeHtml(doll.character)}</h3>
        <p class="sub-text">${escapeHtml(formatLabel(doll.brand))}</p>
      </div>

      <div class="text-meta">
        <div><span>Generation</span><span>${escapeHtml(doll.generation) || "Unknown"}</span></div>
        <div><span>Doll Type</span><span>${escapeHtml(doll.doll_type) || "Unknown"}</span></div>
        <div><span>Release Year</span><span>${escapeHtml(doll.release_year) || "Unknown"}</span></div>
        <div><span>Hair Type</span><span>${escapeHtml(formatLabel(doll.hair_type)) || "Unknown"}</span></div>
        <div><span>Skin Color</span><span>${escapeHtml(doll.skin_color) || "Unknown"}</span></div>
        <div><span>Body Type</span><span>${escapeHtml(formatLabel(doll.body_type)) || "Unknown"}</span></div>
        <div><span>Accessories</span><span>${escapeHtml(formatLabel(doll.accessory_completion)) || "Unknown"}</span></div>
        <div><span>In Box</span><span>${doll.boxed ? "Yes" : "No"}</span></div>
        <div><span>Purchase Location</span><span>${escapeHtml(doll.purchase_location) || "Unknown"}</span></div>
        <div><span>Estimated Market Price</span><span>${escapeHtml(doll.est_marketprice) || "Unknown"}</span></div>
        <div><span>ID</span><span>${doll.id}</span></div>
      </div>
    `;

    // Notes only render if meaningful
    if (doll.notes && doll.notes.trim() !== "") {
      cardHTML += `
        <div class="notes">
          <strong>Notes:</strong> ${escapeHtml(doll.notes)}
        </div>
      `;
    }

    card.innerHTML = cardHTML;
    grid.appendChild(card);
  });
}

document.getElementById("dollTypeFilter").addEventListener("change", e => {
  dollFilterState.brand = e.target.value;
  applyDollFilters();
});

document.getElementById("dollIdSearch").addEventListener("input", e => {
  dollIdSearchTerm = e.target.value.trim();
  applyDollFilters();
});

document.getElementById("dollNameSearch").addEventListener("input", e => {
  dollFilterState.nameSearch = e.target.value.toLowerCase().trim();
  applyDollFilters();
});

function applyDollFilters() {
  let filtered = [...allDolls];

  if (dollFilterState.brand !== "all") {
    filtered = filtered.filter(doll =>
      doll.brand?.toLowerCase() === dollFilterState.brand.toLowerCase()
    );
  }

  if (dollIdSearchTerm !== "") {
    dollFilterState.brand = "all";
    document.getElementById("dollTypeFilter").value = "all";
    filtered = [...allDolls].filter(doll =>
      String(doll.id) === dollIdSearchTerm
    );
  }

  if (dollFilterState.nameSearch) {
    const search = dollFilterState.nameSearch;

    filtered = filtered.filter(doll =>
      doll.character?.toLowerCase().includes(search) ||
      doll.doll_type?.toLowerCase().includes(search) ||
      doll.generation?.toLowerCase().includes(search) ||
      formatLabel(doll.brand).toLowerCase().includes(search)
    );
  }

  renderDolls(filtered);
}
