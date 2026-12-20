// Страница конкретного блюда: журнальный режим готовки, sticky-колонка, SVG donut БЖУ, чек-лист ингредиентов и шаги рецепта
(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const mealTitles = {
    breakfast: "Завтрак",
    snack: "Перекус",
    lunch: "Обед",
    dinner: "Ужин",
  };

  const statusBox = document.getElementById("dish-status");
  const dishCard = document.getElementById("dish-card");
  const dishImg = document.getElementById("dish-img");
  const dishNoImg = document.getElementById("dish-no-img");
  const dishDonutHost = document.getElementById("dish-donut-host");
  const dishTags = document.getElementById("dish-tags");
  const dishName = document.getElementById("dish-name");
  const dishKcal = document.getElementById("dish-kcal");
  const dishWeight = document.getElementById("dish-weight");
  const dishP = document.getElementById("dish-p");
  const dishF = document.getElementById("dish-f");
  const dishC = document.getElementById("dish-c");
  const dishIngredients = document.getElementById("dish-ingredients");
  const copyMissingBtn = document.getElementById("copy-missing-ingredients");
  const dishRecipe = document.getElementById("dish-recipe");
  const recipeProgressBar = document.getElementById("recipe-progress-bar");
  const recipeProgressText = document.getElementById("recipe-progress-text");
  const dishAllergens = document.getElementById("dish-allergens");
  const scaleButtons = document.querySelectorAll(".scale-btn");
  const relatedSection = document.getElementById("related-section");
  const relatedGrid = document.getElementById("related-grid");

  let currentDish = null;
  let ingredientState = []; // { text, have }

  function showDishError(message) {
    if (statusBox) {
      statusBox.textContent = message;
      statusBox.classList.remove("hidden");
    }
    if (dishCard) {
      dishCard.classList.add("hidden");
    }
  }

  function animateValue(el, text) {
    if (!el) return;
    el.classList.remove("num-pop");
    void el.offsetWidth;
    el.textContent = text;
    el.classList.add("num-pop");
  }

  function buildDonutChart(p, f, c) {
    if (!dishDonutHost) return;
    dishDonutHost.replaceChildren();

    const pKcal = Math.max(0, p) * 4;
    const fKcal = Math.max(0, f) * 9;
    const cKcal = Math.max(0, c) * 4;
    const total = Math.max(1, pKcal + fKcal + cKcal);
    const pPct = Math.round((pKcal / total) * 100);
    const fPct = Math.round((fKcal / total) * 100);
    const cPct = Math.max(0, 100 - pPct - fPct);

    const circumference = 2 * Math.PI * 36;
    const pLen = (pKcal / total) * circumference;
    const fLen = (fKcal / total) * circumference;
    const cLen = (cKcal / total) * circumference;

    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "w-24 h-24 shrink-0 -rotate-90");
    svg.setAttribute("role", "img");
    svg.setAttribute(
      "aria-label",
      "Распределение калорий: белки " + pPct + "%, жиры " + fPct + "%, углеводы " + cPct + "%"
    );

    function addCircle(color, len, offset) {
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", "50");
      circle.setAttribute("cy", "50");
      circle.setAttribute("r", "36");
      circle.setAttribute("fill", "transparent");
      circle.setAttribute("stroke", color);
      circle.setAttribute("stroke-width", "12");
      circle.setAttribute("stroke-dasharray", len.toFixed(2) + " " + circumference.toFixed(2));
      circle.setAttribute("stroke-dashoffset", (-offset).toFixed(2));
      svg.appendChild(circle);
    }

    addCircle("rgb(var(--leaf-rgb))", pLen, 0);
    addCircle("rgb(var(--tomato-rgb))", fLen, pLen);
    addCircle("rgb(var(--amber-rgb))", cLen, pLen + fLen);

    const legend = document.createElement("div");
    legend.className = "space-y-1.5 flex-1 min-w-0 text-xs sm:text-sm";
    [
      { label: "Белки", pct: pPct, color: "rgb(var(--leaf-rgb))" },
      { label: "Жиры", pct: fPct, color: "rgb(var(--tomato-rgb))" },
      { label: "Углеводы", pct: cPct, color: "rgb(var(--amber-rgb))" },
    ].forEach(function (item) {
      const row = document.createElement("div");
      row.className = "flex items-center justify-between gap-2";
      const left = document.createElement("span");
      left.className = "flex items-center gap-2 text-muted font-semibold";
      const dot = document.createElement("i");
      dot.className = "w-2.5 h-2.5 rounded-full shrink-0";
      dot.style.background = item.color;
      left.appendChild(dot);
      left.appendChild(document.createTextNode(item.label));
      const right = document.createElement("span");
      right.className = "font-extrabold text-ink tabular-nums";
      right.textContent = item.pct + "%";
      row.appendChild(left);
      row.appendChild(right);
      legend.appendChild(row);
    });

    dishDonutHost.appendChild(svg);
    dishDonutHost.appendChild(legend);
  }

  function renderNutrition(dish, scale, animate) {
    const unit = dish.liquid ? " мл" : " г";
    const kcalText = Math.round(dish.kcal * scale) + " ккал";
    const weightText = Math.round(dish.weight * scale) + unit;
    const pVal = Math.round(dish.p * scale);
    const fVal = Math.round(dish.f * scale);
    const cVal = Math.round(dish.c * scale);

    if (animate) {
      animateValue(dishKcal, kcalText);
      animateValue(dishWeight, weightText);
      animateValue(dishP, pVal + " г");
      animateValue(dishF, fVal + " г");
      animateValue(dishC, cVal + " г");
    } else {
      dishKcal.textContent = kcalText;
      dishWeight.textContent = weightText;
      dishP.textContent = pVal + " г";
      dishF.textContent = fVal + " г";
      dishC.textContent = cVal + " г";
    }

    buildDonutChart(pVal, fVal, cVal);
  }

  function updateScaleButtons(activeBtn) {
    scaleButtons.forEach(function (btn) {
      const isActive = btn === activeBtn;
      btn.setAttribute("aria-pressed", String(isActive));
      btn.classList.toggle("border-leaf", isActive);
      btn.classList.toggle("bg-leaf", isActive);
      btn.classList.toggle("text-paper", isActive);
      btn.classList.toggle("border-line", !isActive);
      btn.classList.toggle("bg-paper", !isActive);
      btn.classList.toggle("text-ink", !isActive);
    });
  }

  function renderIngredientsChecklist(rawIngredients) {
    if (!dishIngredients) return;
    dishIngredients.replaceChildren();

    const parts = (rawIngredients || "")
      .replace(/\.$/, "")
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    ingredientState = parts.map(function (text) {
      return { text: text, have: false };
    });

    ingredientState.forEach(function (item) {
      const label = document.createElement("label");
      label.className = "cook-ing-item";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "w-4 h-4 accent-leaf shrink-0";

      const span = document.createElement("span");
      span.className = "cook-ing-text";
      span.textContent = item.text;

      cb.addEventListener("change", function () {
        item.have = cb.checked;
        label.classList.toggle("is-checked", cb.checked);
      });

      label.appendChild(cb);
      label.appendChild(span);
      dishIngredients.appendChild(label);
    });
  }

  function renderRecipeSteps(rawRecipe) {
    if (!dishRecipe) return;
    dishRecipe.replaceChildren();

    const fallback =
      "1. Подготовьте свежие ингредиенты.\n2. Приготовьте согласно базовой технологии и подавайте тёплым.";
    const lines = (rawRecipe || fallback)
      .split(/\n+/)
      .map(function (line) { return line.trim().replace(/^\d+[\.)]\s*/, ""); })
      .filter(Boolean);

    const completed = new Array(lines.length).fill(false);

    function updateProgress() {
      const doneCount = completed.filter(Boolean).length;
      const pct = lines.length ? Math.round((doneCount / lines.length) * 100) : 0;
      if (recipeProgressBar) recipeProgressBar.style.width = pct + "%";
      if (recipeProgressText) {
        recipeProgressText.textContent = "Готово " + doneCount + " из " + lines.length + " шагов";
      }
    }

    lines.forEach(function (text, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cook-step-card";
      btn.setAttribute("aria-pressed", "false");

      const num = document.createElement("span");
      num.className = "cook-step-num tabular-nums";
      num.textContent = String(idx + 1).padStart(2, "0");

      const body = document.createElement("span");
      body.className = "cook-step-text";
      body.textContent = text;

      const check = document.createElement("span");
      check.className = "cook-step-check";
      check.setAttribute("aria-hidden", "true");
      check.textContent = "✓";

      btn.addEventListener("click", function () {
        completed[idx] = !completed[idx];
        btn.classList.toggle("is-done", completed[idx]);
        btn.setAttribute("aria-pressed", String(completed[idx]));
        updateProgress();
      });

      btn.appendChild(num);
      btn.appendChild(body);
      btn.appendChild(check);
      dishRecipe.appendChild(btn);
    });

    updateProgress();
  }

  function renderDishDetails(dish) {
    currentDish = dish;
    document.title = dish.name + " — Моя тарелка";

    if (dish.img) {
      dishImg.src = dish.img;
      dishImg.alt = dish.name;
      dishImg.classList.remove("hidden");
      dishNoImg.classList.add("hidden");
      dishImg.onerror = function () {
        dishImg.classList.add("hidden");
        dishNoImg.classList.remove("hidden");
      };
    } else {
      dishImg.classList.add("hidden");
      dishNoImg.classList.remove("hidden");
    }

    dishTags.replaceChildren();
    dish.meals.forEach(function (meal) {
      const badge = document.createElement("span");
      badge.className = "text-xs font-bold px-3 py-1 rounded-full bg-leaf/15 text-leaf";
      badge.textContent = mealTitles[meal] || meal;
      dishTags.appendChild(badge);
    });

    dish.diets.forEach(function (diet) {
      const badge = document.createElement("span");
      badge.className =
        "text-xs font-semibold px-3 py-1 rounded-full bg-paper border border-line text-muted";
      badge.textContent = diet;
      dishTags.appendChild(badge);
    });

    if (dish.prep_time) {
      const timeBadge = document.createElement("span");
      timeBadge.className =
        "text-xs font-semibold px-3 py-1 rounded-full bg-paper border border-line text-ink tabular-nums";
      timeBadge.textContent = (Number(dish.prep_time) <= 10 ? "⚡ " : "⏱ ") + dish.prep_time + " мин";
      dishTags.appendChild(timeBadge);
    }

    dishName.textContent = dish.name;
    renderIngredientsChecklist(dish.ingredients);
    renderRecipeSteps(dish.recipe);

    dishAllergens.replaceChildren();
    if (!dish.allergens || dish.allergens.length === 0) {
      const okBadge = document.createElement("span");
      okBadge.className = "text-xs font-semibold px-3 py-1 rounded-full bg-leaf/15 text-leaf";
      okBadge.textContent = "Без основных аллергенов";
      dishAllergens.appendChild(okBadge);
    } else {
      dish.allergens.forEach(function (allergen) {
        const warnBadge = document.createElement("span");
        warnBadge.className =
          "text-xs font-semibold px-3 py-1 rounded-full bg-tomato/15 text-tomato";
        warnBadge.textContent = allergen;
        dishAllergens.appendChild(warnBadge);
      });
    }

    renderNutrition(dish, 1, false);

    statusBox.classList.add("hidden");
    dishCard.classList.remove("hidden");
  }

  function renderRelatedDishes(allDishes, targetDish) {
    if (!relatedSection || !relatedGrid) return;

    const related = allDishes
      .filter(function (item) {
        if (item.id === targetDish.id) return false;
        return item.meals.some(function (meal) {
          return targetDish.meals.includes(meal);
        });
      })
      .slice(0, 3);

    if (related.length === 0) return;

    relatedGrid.replaceChildren();
    related.forEach(function (item) {
      if (typeof window.buildDishCard === "function") {
        relatedGrid.appendChild(window.buildDishCard(item, "h3"));
        return;
      }
      const link = document.createElement("a");
      link.href = "dish.html?id=" + item.id;
      link.className =
        "dish-card flex flex-col bg-card border border-line rounded-2xl overflow-hidden hover:border-leaf/70 shadow-sm";
      const body = document.createElement("div");
      body.className = "p-4";
      const title = document.createElement("h3");
      title.className = "font-extrabold text-base leading-snug";
      title.textContent = item.name;
      body.appendChild(title);
      link.appendChild(body);
      relatedGrid.appendChild(link);
    });

    relatedSection.classList.remove("hidden");
  }

  async function initDishPage() {
    const params = new URLSearchParams(window.location.search);
    const dishId = Number(params.get("id"));

    if (!params.get("id") || Number.isNaN(dishId)) {
      showDishError("Блюдо не выбрано. Перейдите в базу блюд и нажмите на любую карточку.");
      return;
    }

    try {
      const response = await fetch("/api/dishes");
      if (!response.ok) {
        throw new Error("HTTP " + response.status);
      }
      const allDishes = await response.json();
      const found = allDishes.find(function (item) {
        return item.id === dishId;
      });

      if (!found) {
        showDishError("Блюдо с таким номером не найдено.");
        return;
      }

      renderDishDetails(found);
      renderRelatedDishes(allDishes, found);
    } catch {
      showDishError("Не удалось загрузить данные блюда с сервера.");
    }
  }

  scaleButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!currentDish) return;
      const scale = Number(btn.dataset.scale) || 1;
      updateScaleButtons(btn);
      renderNutrition(currentDish, scale, true);
    });
  });

  if (copyMissingBtn) {
    copyMissingBtn.addEventListener("click", async function () {
      const missing = ingredientState.filter(function (item) { return !item.have; });
      if (missing.length === 0) {
        if (typeof window.showToast === "function") {
          window.showToast("Все ингредиенты уже есть дома!", "success");
        }
        return;
      }
      const title = currentDish ? currentDish.name : "Блюдо";
      const text =
        "Нужно купить для «" +
        title +
        "»:\n" +
        missing.map(function (m) { return "• " + m.text; }).join("\n");
      try {
        await navigator.clipboard.writeText(text);
        if (typeof window.showToast === "function") {
          window.showToast("Скопировано ингредиентов: " + missing.length, "success");
        }
      } catch {
        if (typeof window.showToast === "function") {
          window.showToast("Не удалось скопировать в буфер обмена.", "error");
        }
      }
    });
  }

  initDishPage();
})();
