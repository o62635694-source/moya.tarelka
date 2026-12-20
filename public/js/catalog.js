// Главная страница: загрузка блюд из /api/dishes со skeleton-заглушками, счётчиками в фильтрах, динамическим числом блюд в hero
(function () {
  const filterLabels = {
    all: "Все",
    breakfast: "Завтрак",
    lunch: "Обед",
    dinner: "Ужин",
    snack: "Перекус",
    "Веганская": "Веганская",
    "Кето": "Кето",
  };

  let allDishes = [];
  let activeFilter = "all";

  const catalogGrid = document.getElementById("catalog-grid");
  const catalogStatus = document.getElementById("catalog-status");
  const searchInput = document.getElementById("catalog-search");
  const filterButtons = document.querySelectorAll(".filter-btn");

  function setCatalogStatus(message) {
    if (!catalogStatus) return;
    if (message === "") {
      catalogStatus.textContent = "";
      catalogStatus.classList.add("hidden");
    } else {
      catalogStatus.textContent = message;
      catalogStatus.classList.remove("hidden");
    }
  }

  function renderSkeletons(count) {
    if (!catalogGrid) return;
    catalogGrid.replaceChildren();
    for (let i = 0; i < count; i++) {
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
      catalogGrid.appendChild(skel);
    }
  }

  function countForFilter(filter) {
    if (filter === "all") return allDishes.length;
    return allDishes.filter(function (dish) {
      return (
        (Array.isArray(dish.meals) && dish.meals.includes(filter)) ||
        (Array.isArray(dish.diets) && dish.diets.includes(filter))
      );
    }).length;
  }

  function updateFilterCounts() {
    filterButtons.forEach(function (btn) {
      const key = btn.dataset.filter || "all";
      const base = filterLabels[key] || btn.dataset.label || btn.textContent.trim();
      btn.dataset.label = base;
      const count = countForFilter(key);
      btn.replaceChildren();
      btn.appendChild(document.createTextNode(base));
      const badge = document.createElement("span");
      badge.className = "filter-count tabular-nums";
      badge.textContent = String(count);
      btn.appendChild(badge);
    });
  }

  function updateDynamicDishCounts(list) {
    const heroStat = document.getElementById("hero-dishes-count");
    if (heroStat) {
      heroStat.textContent = String(list.length);
    }
    const bentoStat = document.getElementById("bento-dishes-count");
    if (bentoStat) {
      bentoStat.textContent = String(list.length);
    }
    const countLabel = document.getElementById("bento-dishes-word");
    if (countLabel) {
      const n = list.length;
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) countLabel.textContent = "блюдо";
      else if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) countLabel.textContent = "блюда";
      else countLabel.textContent = "блюд";
    }
  }

  function renderDishes(list) {
    if (!catalogGrid) return;
    catalogGrid.replaceChildren();

    if (list.length === 0) {
      setCatalogStatus("Ничего не найдено. Попробуйте другой запрос или фильтр.");
      return;
    }

    setCatalogStatus("");
    list.forEach(function (dish) {
      catalogGrid.appendChild(window.buildDishCard(dish, "h3"));
    });
  }

  function applyCatalogFilters() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";

    const filtered = allDishes.filter(function (dish) {
      let matchesCategory = false;

      if (activeFilter === "all") {
        matchesCategory = true;
      } else if (dish.meals.includes(activeFilter)) {
        matchesCategory = true;
      } else if (dish.diets.includes(activeFilter)) {
        matchesCategory = true;
      }

      const matchesSearch =
        query === "" ||
        dish.name.toLowerCase().includes(query) ||
        dish.ingredients.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });

    renderDishes(filtered);
  }

  function updateFilterButtons(clickedBtn) {
    filterButtons.forEach(function (btn) {
      const isActive = btn === clickedBtn;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.classList.toggle("is-active", isActive);
    });
  }

  async function loadCatalog() {
    if (!catalogGrid) return;
    setCatalogStatus("");
    renderSkeletons(6);

    try {
      const response = await fetch("/api/dishes");
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      allDishes = await response.json();
      updateDynamicDishCounts(allDishes);
      updateFilterCounts();
      applyCatalogFilters();

      // Передаём загруженные блюда в интерактивные блоки главной (Hero switcher, Bento AI/fan)
      window.plateDishes = allDishes;
      window.dispatchEvent(new CustomEvent("plate:dishes-loaded", { detail: allDishes }));
    } catch {
      catalogGrid.replaceChildren();
      setCatalogStatus("Не удалось загрузить базу блюд с сервера.");
    }
  }

  if (searchInput) {
    searchInput.addEventListener("input", applyCatalogFilters);
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeFilter = btn.dataset.filter || "all";
      updateFilterButtons(btn);
      applyCatalogFilters();
    });
  });

  loadCatalog();
})();
