document.addEventListener("DOMContentLoaded", () => {
const categorySelect = document.getElementById("categorySelect");
const itemForm = document.getElementById("itemForm");
const dollForm = document.getElementById("dollForm");
const photocardForm = document.getElementById("photocardForm");

if (!categorySelect) return;
// -------------------------
//hides certain form type based on which item type youre adding to database
// -------------------------
function hideAllForms() {
  itemForm.classList.add("hidden");
  photocardForm.classList.add("hidden");
  dollForm.classList.add("hidden");
}

categorySelect.addEventListener("change", () => {
  currentCategory = categorySelect.value;

  hideAllForms();

  if (!currentCategory) return;

  if (currentCategory === "photocard") {
    photocardForm.classList.remove("hidden");
  }

  if (currentCategory === "item") {
    itemForm.classList.remove("hidden");
  }

  if (currentCategory === "doll") {
    dollForm.classList.remove("hidden");
  }
});

// -------------------------
//submit to items API
// -------------------------
itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(itemForm);
  try {
    const response = await fetch("/api/ownedItems", {
      method: "POST",
      body: formData
    });
    
    const result = await response.json();
    console.log(result);
    alert("Item added successfully!");
    itemForm.reset();

  } catch (err) {

    console.error(err);
    alert("Failed to add item.");

  }
});

// -------------------------
//submit to photocards API
// -------------------------
photocardForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(photocardForm);
  try {
    const response = await fetch("/api/ownedPhotocards", {
      method: "POST",
      body: formData
    });
    
    const result = await response.json();
    console.log(result);
    alert("Photocard added successfully!");
    photocardForm.reset();

  } catch (err) {

    console.error(err);
    alert("Failed to add photocard.");

  }

});

// -------------------------
//submit to Dolls API
// -------------------------
dollForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const formData = new FormData(dollForm);
  try {
    const response = await fetch("/api/ownedDolls", {
      method: "POST",
      body: formData
    });
    
    const result = await response.json();
    console.log(result);
    if (!response.ok || !result.success) throw new Error(result.error || "Server error");
    alert("Doll added successfully!");
    dollForm.reset();

  } catch (err) {

    console.error(err);
    alert("Failed to add doll.");

  }
});

});