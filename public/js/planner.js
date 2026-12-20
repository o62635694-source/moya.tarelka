// Планировщик рациона: КБЖУ, кольцо калорий, Здоровая тарелка, ИМТ, кликабельные капли воды, таймлайн дня с Pin & Swap и список покупок
(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  // Хронологический таймлайн дня
  const slots = [
    { id: "breakfast", title: "Завтрак", time: "08:30" },
    { id: "lunch", title: "Обед", time: "13:00" },
    { id: "snack", title: "Перекус", time: "16:30" },
    { id: "dinner", title: "Ужин", time: "19:30" },
  ];

  const form = document.getElementById("form");
  const ageInput = document.getElementById("age");
  const heightInput = document.getElementById("height");
  const weightInput = document.getElementById("weight");

  const ageError = document.getElementById("error-age");
  const heightError = document.getElementById("error-height");
  const weightError = document.getElementById("error-weight");

  const resultPlaceholder = document.getElementById("result-placeholder");
  const resultData = document.getElementById("result-data");
  const resultKcal = document.getElementById("result-kcal");
  const kcalRingProgress = document.getElementById("kcal-ring-progress");
  const resultMenuMatch = document.getElementById("result-menu-match");
  const resultBmi = document.getElementById("result-bmi");
  const resultBmiCat = document.getElementById("result-bmi-cat");
  const bmiPointer = document.getElementById("bmi-pointer");

  const waterNormLabel = document.getElementById("water-norm-label");
  const waterProgressText = document.getElementById("water-progress-text");
  const waterDropsHost = document.getElementById("water-drops");
  const waterMinusBtn = document.getElementById("water-minus");
  const waterPlusBtn = document.getElementById("water-plus");

  const menuGrid = document.getElementById("menu-grid");
  const menuTotal = document.getElementById("menu-total");
  const menuKcalBarWrap = document.getElementById("menu-kcal-bar-wrap");
  const menuKcalBarFill = document.getElementById("menu-kcal-bar-fill");
  const menuKcalBarLabel = document.getElementById("menu-kcal-bar-label");
  const menuKcalBarRemain = document.getElementById("menu-kcal-bar-remain");
  const remixBtn = document.getElementById("remix");
  const shoppingBtn = document.getElementById("shopping-btn");
  const dietSelect = document.getElementById("diet");
  const allergyBoxes = document.querySelectorAll(".allergy");

  const shoppingModal = document.getElementById("shopping-modal");
  const shoppingClose = document.getElementById("shopping-close");
  const shoppingListEl = document.getElementById("shopping-list");
  const shoppingCopyBtn = document.getElementById("shopping-copy");

  const savePlanForm = document.getElementById("save-plan-form");
  const spNameInput = document.getElementById("sp-name");
  const spContactInput = document.getElementById("sp-contact");
  const spCommentInput = document.getElementById("sp-comment");
  const spErrName = document.getElementById("sp-err-name");
  const spErrContact = document.getElementById("sp-err-contact");
  const spServerError = document.getElementById("sp-server-error");
  const spSubmitBtn = document.getElementById("sp-submit");
  const spSuccess = document.getElementById("sp-success");
  const planSummaryBadge = document.getElementById("plan-summary-badge");

  const historyBody = document.getElementById("history");
  const clearBtn = document.getElementById("clear");

  let dishesList = [];
  let targetKcal = 0;
  let currentGoalText = "Удержать вес";
  let currentFactor = 1;
  let currentMenu = [null, null, null, null];
  let pinnedSlots = [false, false, false, false];

  let waterTargetGlasses = 8;
  let waterDrunkGlasses = 0;

  function formatKcal(num) {
    return Math.round(num).toLocaleString("ru-RU");
  }

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function loadWaterState() {
    try {
      const raw = localStorage.getItem("plate_water_" + todayKey());
      waterDrunkGlasses = raw ? Math.max(0, Number(raw) || 0) : 0;
    } catch {
      waterDrunkGlasses = 0;
    }
  }

  function makeDropletSvg() {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 28");
    svg.setAttribute("class", "water-drop-svg");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute(
      "d",
      "M12 2.2C12 2.2 3.5 11.7 3.5 17.5a8.5 8.5 0 1 0 17 0C20.5 11.7 12 2.2 12 2.2Z"
    );
    svg.appendChild(path);
    return svg;
  }

  function renderWaterDrops() {
    if (!waterDropsHost) return;
    waterDropsHost.replaceChildren();
    const visibleDrops = Math.min(12, Math.max(8, waterTargetGlasses));
    for (let i = 0; i < visibleDrops; i++) {
      const idx = i + 1;
      const isFilled = idx <= waterDrunkGlasses;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "water-drop-btn" + (isFilled ? " is-filled" : "");
      btn.setAttribute("aria-pressed", String(isFilled));
      btn.setAttribute(
        "aria-label",
        "Стакан воды " + idx + " из " + waterTargetGlasses
      );
      btn.appendChild(makeDropletSvg());
      btn.addEventListener("click", function () {
        waterDrunkGlasses = idx === waterDrunkGlasses ? idx - 1 : idx;
        saveWaterState();
      });
      waterDropsHost.appendChild(btn);
    }
  }

  function saveWaterState() {
    try {
      localStorage.setItem("plate_water_" + todayKey(), String(waterDrunkGlasses));
    } catch {
      // ignore storage errors
    }
    if (waterProgressText) {
      waterProgressText.textContent =
        waterDrunkGlasses + " / " + waterTargetGlasses + " стаканов";
    }
    renderWaterDrops();
  }

  function loadHistoryFromStorage() {
    try {
      const raw = localStorage.getItem("plate_history");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  let history = loadHistoryFromStorage();

  function getBannedAllergens() {
    const banned = [];
    allergyBoxes.forEach(function (box) {
      if (box.checked) banned.push(box.value);
    });
    return banned;
  }

  function syncUserContext() {
    const selectedMenu = currentMenu
      .map(function (dish, idx) {
        if (!dish) return null;
        return {
          slot: slots[idx].title,
          id: dish.id,
          name: dish.name,
          kcal: Math.round(dish.kcal * currentFactor),
        };
      })
      .filter(Boolean);

    const ctx = {
      calories: targetKcal || null,
      goal: currentGoalText,
      diet: dietSelect ? dietSelect.value : "all",
      allergies: getBannedAllergens(),
      selectedMenu: selectedMenu,
    };
    try {
      localStorage.setItem("plate_context", JSON.stringify(ctx));
    } catch {
      // ignore storage errors
    }

    if (planSummaryBadge) {
      if (targetKcal > 0) {
        planSummaryBadge.textContent =
          "Будет сохранено: " +
          formatKcal(targetKcal) +
          " ккал · " +
          currentGoalText +
          " · блюд в меню: " +
          selectedMenu.length;
      } else {
        planSummaryBadge.textContent =
          "Сначала выполните расчёт калорий выше, чтобы прикрепить меню к заявке.";
      }
    }
  }

  async function loadDishesData() {
    try {
      const response = await fetch("/api/dishes");
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      dishesList = await response.json();
    } catch {
      if (menuTotal) {
        menuTotal.textContent = "Не удалось загрузить базу блюд для генерации меню.";
      }
    }
  }

  function setInputError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    if (message === "") {
      errorEl.textContent = "";
      errorEl.classList.add("hidden");
      inputEl.classList.remove("border-tomato");
      inputEl.classList.add("border-line");
    } else {
      errorEl.textContent = message;
      errorEl.classList.remove("hidden");
      inputEl.classList.add("border-tomato");
      inputEl.classList.remove("border-line");
    }
  }

  function validatePlannerForm() {
    let isValid = true;

    const age = Number(ageInput.value.trim());
    if (ageInput.value.trim() === "" || Number.isNaN(age) || age < 14 || age > 90) {
      setInputError(ageInput, ageError, "Укажите возраст от 14 до 90 лет.");
      isValid = false;
    } else {
      setInputError(ageInput, ageError, "");
    }

    const height = Number(heightInput.value.trim());
    if (heightInput.value.trim() === "" || Number.isNaN(height) || height < 120 || height > 230) {
      setInputError(heightInput, heightError, "Укажите рост от 120 до 230 см.");
      isValid = false;
    } else {
      setInputError(heightInput, heightError, "");
    }

    const weight = Number(weightInput.value.trim());
    if (weightInput.value.trim() === "" || Number.isNaN(weight) || weight < 35 || weight > 250) {
      setInputError(weightInput, weightError, "Укажите вес от 35 до 250 кг.");
      isValid = false;
    } else {
      setInputError(weightInput, weightError, "");
    }

    return isValid;
  }

  function bmiCategory(bmi) {
    if (bmi < 18.5) return "недостаток веса";
    if (bmi < 25) return "норма";
    if (bmi < 30) return "избыточный вес";
    return "ожирение";
  }

  function updateCalorieRing(menuKcal) {
    if (!kcalRingProgress || targetKcal <= 0) return;
    const circumference = 2 * Math.PI * 48; // 301.59
    const ratio = menuKcal > 0 ? Math.min(1.15, menuKcal / targetKcal) : 1;
    const clamped = Math.min(1, ratio);
    kcalRingProgress.style.strokeDashoffset = String(circumference * (1 - clamped));

    const isOver = menuKcal > targetKcal * 1.08;
    kcalRingProgress.setAttribute(
      "stroke",
      isOver ? "rgb(var(--tomato-rgb))" : "rgb(var(--leaf-rgb))"
    );

    if (resultMenuMatch && menuKcal > 0) {
      const diff = menuKcal - targetKcal;
      resultMenuMatch.textContent =
        "Меню: " +
        formatKcal(menuKcal) +
        " / " +
        formatKcal(targetKcal) +
        " ккал (" +
        (diff >= 0 ? "+" + diff : diff) +
        " ккал)";
    }
  }

  function updateMenuKcalBar(totalKcal) {
    if (!menuKcalBarWrap || !menuKcalBarFill || targetKcal <= 0) return;
    menuKcalBarWrap.classList.remove("hidden");
    const pct = Math.min(100, Math.round((totalKcal / targetKcal) * 100));
    const diff = targetKcal - totalKcal;
    const isOver = totalKcal > targetKcal * 1.05;
    const isPerfect = Math.abs(diff) <= targetKcal * 0.05;

    menuKcalBarFill.style.width = pct + "%";
    menuKcalBarFill.classList.toggle("is-over", isOver);
    menuKcalBarFill.classList.toggle("is-perfect", isPerfect && !isOver);

    if (menuKcalBarLabel) {
      menuKcalBarLabel.textContent =
        "Собрано " + formatKcal(totalKcal) + " из " + formatKcal(targetKcal) + " ккал";
    }
    if (menuKcalBarRemain) {
      if (isPerfect) {
        menuKcalBarRemain.textContent = "Точное попадание в цель";
        menuKcalBarRemain.className = "text-xs font-bold text-leaf tabular-nums";
      } else if (diff > 0) {
        menuKcalBarRemain.textContent = "осталось " + formatKcal(diff) + " ккал";
        menuKcalBarRemain.className = "text-xs font-bold text-muted tabular-nums";
      } else {
        menuKcalBarRemain.textContent = "превышение +" + formatKcal(Math.abs(diff)) + " ккал";
        menuKcalBarRemain.className = "text-xs font-bold text-tomato tabular-nums";
      }
    }
  }

  function showResult(bmi, weight) {
    resultPlaceholder.classList.add("hidden");
    resultData.classList.remove("hidden");
    resultKcal.textContent = formatKcal(targetKcal);
    resultBmi.textContent = bmi.toFixed(1) + " ";
    resultBmiCat.textContent = "(" + bmiCategory(bmi) + ")";

    if (bmiPointer) {
      const pct = Math.min(95, Math.max(5, ((bmi - 15) / 20) * 100));
      bmiPointer.style.left = pct.toFixed(1) + "%";
    }

    const liters = Math.max(1.5, weight * 0.03).toFixed(1);
    waterTargetGlasses = Math.max(6, Math.round((Number(liters) * 1000) / 250));
    if (waterNormLabel) {
      waterNormLabel.textContent = liters + " л (" + waterTargetGlasses + " стак.)";
    }
    saveWaterState();
    updateCalorieRing(0);
  }

  function setBar(id, grams, percent) {
    const safePercent = Math.min(100, Math.max(0, Math.round(percent)));
    const bar = document.getElementById("bar-" + id);
    const txt = document.getElementById("txt-" + id);
    if (bar) bar.style.width = safePercent + "%";
    if (txt) txt.textContent = grams + " г";
  }

  function showMacros(weight) {
    const protein = Math.round(weight * 1.8);
    const fat = Math.round((targetKcal * 0.25) / 9);
    const carbs = Math.max(0, Math.round((targetKcal - protein * 4 - fat * 9) / 4));

    setBar("p", protein, (protein * 4 * 100) / targetKcal);
    setBar("f", fat, (fat * 9 * 100) / targetKcal);
    setBar("c", carbs, (carbs * 4 * 100) / targetKcal);
  }

  function isAllowed(dish) {
    const diet = dietSelect.value;
    const dietOk = diet === "all" || dish.diets.includes(diet);
    const banned = getBannedAllergens().map(function (a) { return a.toLowerCase().trim(); });
    const allergyOk = !dish.allergens.some(function (allergen) {
      return banned.includes(allergen.toLowerCase().trim());
    });
    return dietOk && allergyOk;
  }

  function randomItem(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function recalculateFactor() {
    let baseSum = 0;
    currentMenu.forEach(function (dish) {
      if (dish) baseSum += dish.kcal;
    });
    currentFactor =
      baseSum === 0 ? 1 : Math.min(1.5, Math.max(0.7, targetKcal / baseSum));
  }

  function swapSingleSlot(slotIndex) {
    const slot = slots[slotIndex];
    const currentDish = currentMenu[slotIndex];
    const usedIds = currentMenu
      .filter(function (d, idx) {
        return d && idx !== slotIndex;
      })
      .map(function (d) {
        return d.id;
      });

    const candidates = dishesList.filter(function (dish) {
      return (
        dish.meals.includes(slot.id) &&
        isAllowed(dish) &&
        !usedIds.includes(dish.id) &&
        (!currentDish || dish.id !== currentDish.id)
      );
    });

    if (candidates.length === 0) {
      if (typeof window.showToast === "function") {
        window.showToast("Других подходящих блюд для этого приёма нет.", "info");
      }
      return;
    }

    currentMenu[slotIndex] = randomItem(candidates);
    recalculateFactor();
    renderMenu(true);
  }

  function createTimelineRow(dish, slotIndex, factor, animate) {
    const slot = slots[slotIndex];
    const isPinned = pinnedSlots[slotIndex];

    const row = document.createElement("div");
    row.className = "timeline-row" + (animate ? " timeline-enter" : "");
    row.style.setProperty("--slot-i", String(slotIndex));

    // Левая метка времени и узел линии таймлайна
    const rail = document.createElement("div");
    rail.className = "timeline-rail";

    const timeEl = document.createElement("span");
    timeEl.className = "timeline-time tabular-nums";
    timeEl.textContent = slot.time;

    const dot = document.createElement("span");
    dot.className = "timeline-dot" + (isPinned ? " is-pinned" : "");
    dot.setAttribute("aria-hidden", "true");

    rail.appendChild(timeEl);
    rail.appendChild(dot);

    if (dish === null) {
      const emptyCard = document.createElement("article");
      emptyCard.className = "timeline-card bg-card border border-line rounded-2xl p-5";
      const slotHeading = document.createElement("h3");
      slotHeading.className = "font-display font-bold text-base";
      slotHeading.textContent = slot.title;
      const note = document.createElement("p");
      note.className = "text-sm text-muted mt-2";
      note.textContent = "Нет подходящих блюд. Попробуйте ослабить фильтры.";
      emptyCard.appendChild(slotHeading);
      emptyCard.appendChild(note);
      row.appendChild(rail);
      row.appendChild(emptyCard);
      return row;
    }

    const card = document.createElement("article");
    card.className = "timeline-card dish-card" + (isPinned ? " is-pinned" : "");

    // Верхняя панель Pin & Swap
    const toolbar = document.createElement("div");
    toolbar.className = "timeline-toolbar";

    const slotMeta = document.createElement("div");
    slotMeta.className = "flex items-center gap-2 flex-wrap";

    const slotLabel = document.createElement("span");
    slotLabel.className = "timeline-slot-badge";
    slotLabel.textContent = slot.title;
    slotMeta.appendChild(slotLabel);

    if (isPinned) {
      const pinnedBadge = document.createElement("span");
      pinnedBadge.className = "timeline-pinned-badge";
      pinnedBadge.textContent = "Закреплено";
      slotMeta.appendChild(pinnedBadge);
    }

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "flex items-center gap-1.5";

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = "timeline-action-btn" + (isPinned ? " is-pinned" : "");
    pinBtn.setAttribute("aria-pressed", String(isPinned));
    pinBtn.setAttribute(
      "aria-label",
      (isPinned ? "Открепить блюдо: " : "Закрепить блюдо: ") + dish.name
    );
    pinBtn.textContent = isPinned ? "🔒 Закреплено" : "📌 Закрепить";
    pinBtn.addEventListener("click", function () {
      pinnedSlots[slotIndex] = !pinnedSlots[slotIndex];
      renderMenu(false);
    });

    const swapBtn = document.createElement("button");
    swapBtn.type = "button";
    swapBtn.className = "timeline-action-btn hover:border-tomato hover:text-tomato";
    swapBtn.setAttribute("aria-label", "Заменить блюдо: " + dish.name);
    swapBtn.textContent = "↻ Заменить";
    swapBtn.addEventListener("click", function () {
      pinnedSlots[slotIndex] = false;
      swapSingleSlot(slotIndex);
    });

    actionsWrap.appendChild(pinBtn);
    actionsWrap.appendChild(swapBtn);
    toolbar.appendChild(slotMeta);
    toolbar.appendChild(actionsWrap);
    card.appendChild(toolbar);

    const bodyGrid = document.createElement("div");
    bodyGrid.className = "timeline-body";

    if (dish.img) {
      const thumbWrap = document.createElement("div");
      thumbWrap.className = "timeline-thumb";
      const img = document.createElement("img");
      img.src = dish.img;
      img.alt = dish.name;
      img.loading = "lazy";
      img.addEventListener("error", function () {
        thumbWrap.replaceChildren();
        thumbWrap.textContent = "Фото скоро";
        thumbWrap.classList.add("is-empty");
      });
      thumbWrap.addEventListener("click", function () {
        if (typeof window.openDishModal === "function") window.openDishModal(dish);
      });
      thumbWrap.appendChild(img);
      bodyGrid.appendChild(thumbWrap);
    }

    const content = document.createElement("div");
    content.className = "flex-1 min-w-0 flex flex-col";

    const title = document.createElement("h3");
    title.className = "font-extrabold text-base sm:text-lg leading-snug cursor-pointer hover:text-leaf";
    title.textContent = dish.name;
    title.addEventListener("click", function () {
      if (typeof window.openDishModal === "function") window.openDishModal(dish);
    });
    content.appendChild(title);

    const kcal = Math.round(dish.kcal * factor);
    const weight = Math.round(dish.weight * factor);
    const unit = dish.liquid ? " мл" : " г";

    const kcalLine = document.createElement("p");
    kcalLine.className = "text-sm font-extrabold text-tomato mt-1.5 tabular-nums";
    kcalLine.textContent = kcal + " ккал · " + weight + unit;
    content.appendChild(kcalLine);

    const macroLine = document.createElement("p");
    macroLine.className = "text-xs text-muted mt-0.5 tabular-nums";
    macroLine.textContent =
      "Б " +
      Math.round(dish.p * factor) +
      " г · Ж " +
      Math.round(dish.f * factor) +
      " г · У " +
      Math.round(dish.c * factor) +
      " г";
    content.appendChild(macroLine);

    const ingredientsLine = document.createElement("p");
    ingredientsLine.className = "text-xs text-muted mt-2 line-clamp-2";
    ingredientsLine.textContent = "Состав: " + dish.ingredients;
    content.appendChild(ingredientsLine);

    const bottomLink = document.createElement("a");
    bottomLink.href = "dish.html?id=" + dish.id;
    bottomLink.className = "mt-auto pt-2.5 text-xs font-bold text-leaf hover:underline w-fit";
    bottomLink.textContent = "Рецепт и порции →";
    content.appendChild(bottomLink);

    bodyGrid.appendChild(content);
    card.appendChild(bodyGrid);

    row.appendChild(rail);
    row.appendChild(card);
    return row;
  }

  function renderMenu(animate) {
    menuGrid.replaceChildren();
    let totalKcal = 0;
    let totalP = 0;
    let totalF = 0;
    let totalC = 0;

    currentMenu.forEach(function (dish, index) {
      if (dish !== null) {
        totalKcal += Math.round(dish.kcal * currentFactor);
        totalP += Math.round(dish.p * currentFactor);
        totalF += Math.round(dish.f * currentFactor);
        totalC += Math.round(dish.c * currentFactor);
      }
      menuGrid.appendChild(createTimelineRow(dish, index, currentFactor, Boolean(animate)));
    });

    menuTotal.textContent =
      "Итого за день: " +
      formatKcal(totalKcal) +
      " / " +
      formatKcal(targetKcal) +
      " ккал · Б " +
      totalP +
      " г · Ж " +
      totalF +
      " г · У " +
      totalC +
      " г.";

    updateMenuKcalBar(totalKcal);
    updateCalorieRing(totalKcal);
    syncUserContext();
  }

  function buildMenu() {
    if (targetKcal === 0 || dishesList.length === 0) return;

    const options = slots.map(function (slot) {
      return dishesList.filter(function (dish) {
        return dish.meals.includes(slot.id) && isAllowed(dish);
      });
    });

    const lockedDishes = currentMenu.map(function (dish, idx) {
      if (pinnedSlots[idx] && dish && isAllowed(dish)) {
        return dish;
      }
      pinnedSlots[idx] = false;
      return null;
    });

    let bestSet = null;
    let bestDiff = Infinity;

    for (let i = 0; i < 50; i++) {
      const usedIds = lockedDishes.filter(Boolean).map(function (d) { return d.id; });

      const candidate = options.map(function (list, idx) {
        if (lockedDishes[idx]) return lockedDishes[idx];
        const free = list.filter(function (dish) { return !usedIds.includes(dish.id); });
        if (free.length === 0) return null;
        const chosen = randomItem(free);
        usedIds.push(chosen.id);
        return chosen;
      });

      let sum = 0;
      candidate.forEach(function (dish) {
        if (dish) sum += dish.kcal;
      });

      const diff = Math.abs(sum - targetKcal);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestSet = candidate;
      }
    }

    currentMenu = bestSet || [null, null, null, null];
    recalculateFactor();
    renderMenu(true);
  }

  function openShoppingModal() {
    const activeDishes = currentMenu.filter(Boolean);
    if (activeDishes.length === 0) {
      if (typeof window.showToast === "function") {
        window.showToast("Сначала рассчитайте и соберите меню на день.", "info");
      }
      return;
    }

    const rawItems = [];
    activeDishes.forEach(function (dish) {
      dish.ingredients
        .replace(/\.$/, "")
        .split(",")
        .forEach(function (part) {
          const clean = part.trim();
          if (clean) rawItems.push(clean);
        });
    });

    shoppingListEl.replaceChildren();
    rawItems.forEach(function (itemText) {
      const label = document.createElement("label");
      label.className =
        "flex items-center gap-3 p-2.5 rounded-xl bg-paper border border-line cursor-pointer hover:border-leaf";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "accent-leaf w-4 h-4 shrink-0";

      const span = document.createElement("span");
      span.className = "text-ink";
      span.textContent = itemText;

      cb.addEventListener("change", function () {
        span.classList.toggle("line-through", cb.checked);
        span.classList.toggle("text-muted", cb.checked);
      });

      label.appendChild(cb);
      label.appendChild(span);
      shoppingListEl.appendChild(label);
    });

    shoppingModal.dataset.copyText = rawItems.map(function (item) { return "• " + item; }).join("\n");
    shoppingModal.classList.remove("hidden");
  }

  function closeShoppingModal() {
    if (shoppingModal) shoppingModal.classList.add("hidden");
  }

  function renderHistory() {
    if (!historyBody) return;
    historyBody.replaceChildren();

    if (history.length === 0) {
      const emptyRow = document.createElement("tr");
      const emptyCell = document.createElement("td");
      emptyCell.colSpan = 4;
      emptyCell.className = "p-4 text-muted text-center";
      emptyCell.textContent = "Пока пусто. Сделайте первый расчёт выше.";
      emptyRow.appendChild(emptyCell);
      historyBody.appendChild(emptyRow);
      return;
    }

    history
      .slice()
      .reverse()
      .forEach(function (item) {
        const row = document.createElement("tr");
        row.className = "border-t border-line";

        const dateCell = document.createElement("td");
        dateCell.className = "p-3 tabular-nums";
        dateCell.textContent = item.date;

        const weightCell = document.createElement("td");
        weightCell.className = "p-3 font-semibold tabular-nums";
        weightCell.textContent = item.weight + " кг";

        const goalCell = document.createElement("td");
        goalCell.className = "p-3";
        goalCell.textContent = item.goal;

        const kcalCell = document.createElement("td");
        kcalCell.className = "p-3 font-bold text-leaf tabular-nums";
        kcalCell.textContent = formatKcal(item.kcal) + " ккал";

        row.appendChild(dateCell);
        row.appendChild(weightCell);
        row.appendChild(goalCell);
        row.appendChild(kcalCell);
        historyBody.appendChild(row);
      });
  }

  function saveHistory(weight, goalText) {
    history.push({
      date: new Date().toLocaleDateString("ru-RU"),
      weight: weight,
      goal: goalText,
      kcal: targetKcal,
    });
    try {
      localStorage.setItem("plate_history", JSON.stringify(history));
    } catch {
      // ignore storage errors
    }
    renderHistory();
  }

  function initSavePlanForm() {
    if (!savePlanForm) return;

    spNameInput.addEventListener("input", function () {
      setInputError(spNameInput, spErrName, "");
    });
    spContactInput.addEventListener("input", function () {
      setInputError(spContactInput, spErrContact, "");
    });

    savePlanForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      spSuccess.classList.add("hidden");
      spServerError.classList.add("hidden");

      const userName = spNameInput.value.trim();
      const contact = spContactInput.value.trim();
      const comment = spCommentInput.value.trim();

      let valid = true;
      if (userName.length < 2) {
        setInputError(spNameInput, spErrName, "Введите имя (минимум 2 символа).");
        valid = false;
      }
      if (!contact) {
        setInputError(spContactInput, spErrContact, "Укажите email, телефон или @telegram.");
        valid = false;
      }
      if (!valid) return;

      const selectedMenu = currentMenu
        .map(function (dish, idx) {
          if (!dish) return null;
          return {
            slot: slots[idx].title,
            id: dish.id,
            name: dish.name,
            kcal: Math.round(dish.kcal * currentFactor),
          };
        })
        .filter(Boolean);

      spSubmitBtn.disabled = true;
      spSubmitBtn.textContent = "Сохранение...";

      try {
        const res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_name: userName,
            contact: contact,
            goal: currentGoalText,
            calories: targetKcal > 0 ? targetKcal : null,
            diet: dietSelect ? dietSelect.value : "Любой",
            allergies: getBannedAllergens(),
            selected_menu: selectedMenu,
            comment: comment,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (data.errors?.user_name) setInputError(spNameInput, spErrName, data.errors.user_name);
          if (data.errors?.contact) setInputError(spContactInput, spErrContact, data.errors.contact);
          spServerError.textContent = data.error || "Проверьте правильность данных.";
          spServerError.classList.remove("hidden");
          return;
        }

        spSuccess.textContent =
          "Рацион и заявка сохранены для " + data.user_name + "! Специалист свяжется с вами.";
        spSuccess.classList.remove("hidden");
        if (typeof window.showToast === "function") {
          window.showToast("Рацион сохранён в базе!", "success");
        }
        savePlanForm.reset();
      } catch {
        spServerError.textContent = "Ошибка соединения с сервером.";
        spServerError.classList.remove("hidden");
      } finally {
        spSubmitBtn.disabled = false;
        spSubmitBtn.textContent = "Сохранить рацион и отправить";
      }
    });
  }

  function initPlanner() {
    if (!form) return;

    // Компактная интерактивная «Здоровая тарелка» рядом с БЖУ
    const plateHost = document.getElementById("healthy-plate-planner");
    if (plateHost && typeof window.mountHealthyPlate === "function") {
      window.mountHealthyPlate(plateHost, { compact: true });
    }

    loadWaterState();
    saveWaterState();

    [
      [ageInput, ageError],
      [heightInput, heightError],
      [weightInput, weightError],
    ].forEach(function (pair) {
      pair[0].addEventListener("input", function () {
        setInputError(pair[0], pair[1], "");
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validatePlannerForm()) return;

      const sex = document.getElementById("sex").value;
      const age = Number(ageInput.value.trim());
      const height = Number(heightInput.value.trim());
      const weight = Number(weightInput.value.trim());
      const activity = Number(document.getElementById("activity").value);
      const goalSelect = document.getElementById("goal");
      const goalFactor = Number(goalSelect.value);
      currentGoalText = goalSelect.options[goalSelect.selectedIndex].text;

      let bmr = 10 * weight + 6.25 * height - 5 * age;
      bmr = sex === "male" ? bmr + 5 : bmr - 161;
      targetKcal = Math.round(bmr * activity * goalFactor);

      const bmi = weight / ((height / 100) * (height / 100));

      showResult(bmi, weight);
      showMacros(weight);
      buildMenu();
      saveHistory(weight, currentGoalText);
      if (typeof window.showToast === "function") {
        window.showToast("Норма рассчитана: " + formatKcal(targetKcal) + " ккал", "success");
      }
    });

    if (waterPlusBtn) {
      waterPlusBtn.addEventListener("click", function () {
        waterDrunkGlasses = Math.min(20, waterDrunkGlasses + 1);
        saveWaterState();
      });
    }
    if (waterMinusBtn) {
      waterMinusBtn.addEventListener("click", function () {
        waterDrunkGlasses = Math.max(0, waterDrunkGlasses - 1);
        saveWaterState();
      });
    }

    if (remixBtn) remixBtn.addEventListener("click", buildMenu);
    if (dietSelect) dietSelect.addEventListener("change", buildMenu);
    allergyBoxes.forEach(function (box) {
      box.addEventListener("change", buildMenu);
    });

    if (shoppingBtn) shoppingBtn.addEventListener("click", openShoppingModal);
    if (shoppingClose) shoppingClose.addEventListener("click", closeShoppingModal);
    if (shoppingModal) {
      shoppingModal.addEventListener("click", function (e) {
        if (e.target === shoppingModal) closeShoppingModal();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && shoppingModal && !shoppingModal.classList.contains("hidden")) {
        closeShoppingModal();
      }
    });

    if (shoppingCopyBtn) {
      shoppingCopyBtn.addEventListener("click", async function () {
        const text = "Список покупок (Моя тарелка):\n" + (shoppingModal.dataset.copyText || "");
        try {
          await navigator.clipboard.writeText(text);
          if (typeof window.showToast === "function") {
            window.showToast("Список покупок скопирован!", "success");
          }
        } catch {
          if (typeof window.showToast === "function") {
            window.showToast("Не удалось скопировать в буфер обмена.", "error");
          }
        }
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        history = [];
        try {
          localStorage.removeItem("plate_history");
        } catch {
          // ignore
        }
        renderHistory();
        if (typeof window.showToast === "function") {
          window.showToast("История расчётов очищена.", "info");
        }
      });
    }

    initSavePlanForm();
    renderHistory();
    loadDishesData();
    syncUserContext();
  }

  initPlanner();
})();
