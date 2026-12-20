// Отдельная страница-каталог «Все блюда» (catalog.html)
(function () {
  const grid = document.getElementById("catalog-page-grid");
  const statusEl = document.getElementById("catalog-page-status");
  const countEl = document.getElementById("catalog-count");

  const searchInput = document.getElementById("f-search");
  const catSelect = document.getElementById("f-category");
  const dietSelect = document.getElementById("f-diet");
  const sortSelect = document.getElementById("f-sort");
  const maxKcalInput = document.getElementById("f-max-kcal");
  const maxKcalVal = document.getElementById("f-max-kcal-val");
  const resetBtn = document.getElementById("f-reset");

  let dishes = [];
  let dynamicMaxKcal = 700;

  function setStatus(msg) {
    if (!statusEl) return;
    if (!msg) {
      statusEl.textContent = "";
      statusEl.classList.add("hidden");
    } else {
      statusEl.textContent = msg;
      statusEl.classList.remove("hidden");
    }
  }

  function renderSkeletons() {
    if (!grid) return;
    grid.replaceChildren();
    for (let i = 0; i < 6; i++) {
      const skel = document.createElement("div");
      skel.className = "skeleton-pulse dc-skeleton";

      const imgBox = document.createElement("div");
      imgBox.className = "dc-skel-media";

      const body = document.createElement("div");
      body.className = "dc-skel-body";

      const l1 = document.createElement("div");
      l1.className = "dc-skel-line w-24 h-3";
      const l2 = document.createElement("div");
      l2.className = "dc-skel-line w-3/4 h-5";
      const bar = document.createElement("div");
      bar.className = "dc-skel-line w-full h-1.5";
      const chips = document.createElement("div");
      chips.className = "flex gap-2";
      for (let j = 0; j < 3; j++) {
        const c = document.createElement("div");
        c.className = "dc-skel-line w-14 h-6 rounded-lg";
        chips.appendChild(c);
      }
      const foot = document.createElement("div");
      foot.className = "flex justify-between items-center pt-3 border-t border-dashed border-line";
      const k = document.createElement("div");
      k.className = "dc-skel-line w-20 h-6";
      const go = document.createElement("div");
      go.className = "dc-skel-line w-9 h-9 rounded-full";
      foot.appendChild(k);
      foot.appendChild(go);

      body.appendChild(l1);
      body.appendChild(l2);
      body.appendChild(bar);
      body.appendChild(chips);
      body.appendChild(foot);
      skel.appendChild(imgBox);
      skel.appendChild(body);
      grid.appendChild(skel);
    }
  }

  function updateDynamicSliderBounds() {
    if (!maxKcalInput) return;
    const maxDishKcal = dishes.reduce(function (max, d) {
      return Math.max(max, Number(d.kcal) || 0);
    }, 0);
    dynamicMaxKcal = Math.max(700, Math.ceil(maxDishKcal / 50) * 50);
    maxKcalInput.max = String(dynamicMaxKcal);
    maxKcalInput.value = String(dynamicMaxKcal);
    if (maxKcalVal) maxKcalVal.textContent = dynamicMaxKcal + " ккал";
  }

  function applyFilters() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const cat = catSelect?.value || "all";
    const diet = dietSelect?.value || "all";
    const sort = sortSelect?.value || "default";
    const maxKcal = Number(maxKcalInput?.value || dynamicMaxKcal);

    let list = dishes.filter(function (d) {
      const catOk = cat === "all" || d.meals.includes(cat);
      const dietOk = diet === "all" || d.diets.includes(diet);
      const kcalOk = d.kcal <= maxKcal;
      const qOk =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.ingredients.toLowerCase().includes(q);
      return catOk && dietOk && kcalOk && qOk;
    });

    if (sort === "kcal-asc") list = [...list].sort((a, b) => a.kcal - b.kcal);
    else if (sort === "kcal-desc") list = [...list].sort((a, b) => b.kcal - a.kcal);
    else if (sort === "protein-desc") list = [...list].sort((a, b) => b.p - a.p);
    else if (sort === "time-asc") list = [...list].sort((a, b) => a.prep_time - b.prep_time);

    if (countEl) {
      countEl.textContent = "Найдено блюд: " + list.length;
    }

    grid.replaceChildren();
    if (list.length === 0) {
      setStatus("По заданным фильтрам ничего не найдено. Попробуйте увеличить лимит калорий.");
      return;
    }
    setStatus("");
    list.forEach(function (d) {
      grid.appendChild(window.buildDishCard(d, "h2"));
    });
  }

  async function init() {
    if (!grid) return;
    renderSkeletons();
    try {
      const res = await fetch("/api/dishes");
      if (!res.ok) throw new Error("HTTP " + res.status);
      dishes = await res.json();
      updateDynamicSliderBounds();
      applyFilters();
    } catch {
      grid.replaceChildren();
      setStatus("Не удалось загрузить каталог блюд.");
      if (countEl) countEl.textContent = "Ошибка загрузки";
    }
  }

  if (searchInput) searchInput.addEventListener("input", applyFilters);
  if (catSelect) catSelect.addEventListener("change", applyFilters);
  if (dietSelect) dietSelect.addEventListener("change", applyFilters);
  if (sortSelect) sortSelect.addEventListener("change", applyFilters);
  if (maxKcalInput) {
    maxKcalInput.addEventListener("input", function () {
      if (maxKcalVal) maxKcalVal.textContent = maxKcalInput.value + " ккал";
      applyFilters();
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      if (searchInput) searchInput.value = "";
      if (catSelect) catSelect.value = "all";
      if (dietSelect) dietSelect.value = "all";
      if (sortSelect) sortSelect.value = "default";
      if (maxKcalInput) maxKcalInput.value = String(dynamicMaxKcal);
      if (maxKcalVal) maxKcalVal.textContent = dynamicMaxKcal + " ккал";
      applyFilters();
    });
  }

  init();
})();
