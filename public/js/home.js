// Интерактивные блоки главной страницы: переключатель целей в Hero, Bento-демо (вода, список покупок, AI, веер блюд) и «Здоровая тарелка»
(function () {
  // 1. Интерактивная схема «Здоровая тарелка»
  const plateHost = document.getElementById("healthy-plate-home");
  if (plateHost && typeof window.mountHealthyPlate === "function") {
    window.mountHealthyPlate(plateHost, { compact: false });
  }

  // 2. Переключатель цели прямо в Hero
  const GOALS = {
    lose: {
      label: "Похудеть · пример",
      kcal: "1 650",
      pPct: 35,
      fPct: 25,
      cPct: 40,
      matchDiet: "Высокобелковая",
      maxKcal: 360,
      fallbackDish: "Куриная грудка с брокколи",
    },
    keep: {
      label: "Удержать вес · пример",
      kcal: "2 150",
      pPct: 30,
      fPct: 25,
      cPct: 45,
      matchDiet: "Классическая",
      maxKcal: 450,
      fallbackDish: "Запечённый лосось с авокадо",
    },
    gain: {
      label: "Набрать массу · пример",
      kcal: "2 650",
      pPct: 30,
      fPct: 22,
      cPct: 48,
      matchDiet: "Высокобелковая",
      maxKcal: 650,
      fallbackDish: "Стейк из говядины со спаржей",
    },
  };

  let activeGoal = "keep";
  let loadedDishes = Array.isArray(window.plateDishes) ? window.plateDishes : [];

  const goalBtns = document.querySelectorAll(".hero-goal-btn");
  const fcLabel = document.getElementById("hero-fc-label");
  const fcKcal = document.getElementById("hero-fc-kcal");
  const fcBarP = document.getElementById("hero-fc-bar-p");
  const fcBarF = document.getElementById("hero-fc-bar-f");
  const fcBarC = document.getElementById("hero-fc-bar-c");
  const fcPctP = document.getElementById("hero-fc-pct-p");
  const fcPctF = document.getElementById("hero-fc-pct-f");
  const fcPctC = document.getElementById("hero-fc-pct-c");
  const fcDishName = document.getElementById("hero-fc-dish");
  const fcDishLink = document.getElementById("hero-fc-dish-link");

  function pickDishForGoal(goalKey) {
    const cfg = GOALS[goalKey];
    if (!loadedDishes.length) return null;
    if (goalKey === "lose") {
      return [...loadedDishes]
        .filter((d) => d.kcal <= cfg.maxKcal && d.p >= 22)
        .sort((a, b) => b.p - a.p)[0] || loadedDishes[0];
    }
    if (goalKey === "gain") {
      return [...loadedDishes].sort((a, b) => b.kcal - a.kcal)[0];
    }
    return (
      loadedDishes.find((d) => d.id === 2) ||
      loadedDishes.find((d) => d.kcal >= 350 && d.kcal <= 520) ||
      loadedDishes[0]
    );
  }

  function applyHeroGoal(goalKey) {
    activeGoal = goalKey;
    const cfg = GOALS[goalKey];
    if (!cfg) return;

    goalBtns.forEach(function (btn) {
      const isActive = btn.dataset.goal === goalKey;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    if (fcLabel) fcLabel.textContent = cfg.label;
    if (fcKcal) {
      fcKcal.classList.remove("num-pop");
      void fcKcal.offsetWidth;
      fcKcal.textContent = cfg.kcal;
      fcKcal.classList.add("num-pop");
    }
    if (fcBarP) fcBarP.style.width = Math.min(100, cfg.pPct * 2) + "%";
    if (fcBarF) fcBarF.style.width = Math.min(100, cfg.fPct * 2) + "%";
    if (fcBarC) fcBarC.style.width = Math.min(100, cfg.cPct * 1.9) + "%";
    if (fcPctP) fcPctP.textContent = cfg.pPct + "%";
    if (fcPctF) fcPctF.textContent = cfg.fPct + "%";
    if (fcPctC) fcPctC.textContent = cfg.cPct + "%";

    const dish = pickDishForGoal(goalKey);
    if (fcDishName) {
      fcDishName.textContent = dish ? dish.name : cfg.fallbackDish;
    }
    if (fcDishLink) {
      fcDishLink.href = dish ? "dish.html?id=" + dish.id : "catalog.html";
    }
  }

  goalBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyHeroGoal(btn.dataset.goal || "keep");
    });
  });

  // 3. Bento: интерактивные мини-капли воды
  const bentoDrops = document.querySelectorAll(".bento-drop-btn");
  const bentoWaterText = document.getElementById("bento-water-text");
  const bentoRing = document.getElementById("bento-kcal-ring");
  let bentoWaterCount = 3;

  function renderBentoWater() {
    bentoDrops.forEach(function (btn, idx) {
      const filled = idx < bentoWaterCount;
      btn.classList.toggle("is-filled", filled);
      btn.setAttribute("aria-pressed", String(filled));
    });
    if (bentoWaterText) {
      bentoWaterText.textContent = bentoWaterCount + " из " + bentoDrops.length + " стаканов";
    }
    if (bentoRing) {
      const c = 2 * Math.PI * 36;
      const pct = Math.max(0.2, bentoWaterCount / bentoDrops.length);
      bentoRing.style.strokeDashoffset = String(c * (1 - pct));
    }
  }

  bentoDrops.forEach(function (btn, idx) {
    btn.addEventListener("click", function () {
      bentoWaterCount = idx + 1 === bentoWaterCount ? idx : idx + 1;
      renderBentoWater();
    });
  });
  renderBentoWater();

  // 4. Bento: кнопка «Спросить AI» открывает виджет чата
  const bentoAiBtn = document.getElementById("bento-ask-ai");
  if (bentoAiBtn) {
    bentoAiBtn.addEventListener("click", function () {
      if (typeof window.openAiChat === "function") {
        window.openAiChat();
      } else {
        const fab = document.getElementById("ai-chat-fab");
        if (fab) fab.click();
      }
    });
  }

  // 5. Bento: интерактивные чекбоксы списка покупок
  const bentoChecks = document.querySelectorAll(".bento-shop-cb");
  const bentoShopCount = document.getElementById("bento-shop-count");
  function updateBentoShop() {
    let done = 0;
    bentoChecks.forEach(function (cb) {
      if (cb.checked) done++;
      const row = cb.closest(".bento-shop-item");
      if (row) row.classList.toggle("is-done", cb.checked);
    });
    if (bentoShopCount) {
      bentoShopCount.textContent = "Отмечено " + done + " из " + bentoChecks.length;
    }
  }
  bentoChecks.forEach(function (cb) {
    cb.addEventListener("change", updateBentoShop);
  });
  updateBentoShop();

  // 6. Обновление реальных блюд в Hero и Bento после загрузки /api/dishes
  function syncDishesIntoShowcase(dishes) {
    loadedDishes = Array.isArray(dishes) ? dishes : [];
    applyHeroGoal(activeGoal);

    // Реальная карточка-ответ в Bento AI-диалоге
    const aiDishName = document.getElementById("bento-ai-dish-name");
    const aiDishMeta = document.getElementById("bento-ai-dish-meta");
    const aiDishImg = document.getElementById("bento-ai-dish-img");
    const aiDishLink = document.getElementById("bento-ai-dish-link");
    const pick =
      loadedDishes.find((d) => d.meals.includes("dinner") && d.kcal <= 400 && d.img) ||
      loadedDishes.find((d) => d.img);
    if (pick) {
      if (aiDishName) aiDishName.textContent = pick.name;
      if (aiDishMeta) aiDishMeta.textContent = pick.kcal + " ккал · Б " + pick.p + " г";
      if (aiDishImg) {
        aiDishImg.src = pick.img;
        aiDishImg.alt = pick.name;
      }
      if (aiDishLink) aiDishLink.href = "dish.html?id=" + pick.id;
    }
  }

  window.addEventListener("plate:dishes-loaded", function (e) {
    syncDishesIntoShowcase(e.detail);
  });

  applyHeroGoal(activeGoal);
  if (loadedDishes.length) {
    syncDishesIntoShowcase(loadedDishes);
  }
})();
