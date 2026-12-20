// Модальное окно рецепта с SVG-диаграммой БЖУ, временем готовки и пошаговым рецептом

(function () {
  const mealNames = {
    breakfast: "Завтрак",
    snack: "Перекус",
    lunch: "Обед",
    dinner: "Ужин",
  };

  let modalRoot = null;

  function buildDonutSvg(p, f, c) {
    const pKcal = p * 4;
    const fKcal = f * 9;
    const cKcal = c * 4;
    const total = Math.max(1, pKcal + fKcal + cKcal);

    const circumference = 2 * Math.PI * 34;
    const pLen = (pKcal / total) * circumference;
    const fLen = (fKcal / total) * circumference;
    const cLen = (cKcal / total) * circumference;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 90 90");
    svg.setAttribute("class", "w-24 h-24 shrink-0 -rotate-90");

    function addCircle(color, len, offset) {
      const circle = document.createElementNS(svgNS, "circle");
      circle.setAttribute("cx", "45");
      circle.setAttribute("cy", "45");
      circle.setAttribute("r", "34");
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

    return svg;
  }

  function closeModal() {
    if (modalRoot) {
      modalRoot.classList.add("hidden");
      document.body.style.overflow = "";
    }
  }

  function ensureModalRoot() {
    if (modalRoot) return modalRoot;

    modalRoot = document.createElement("div");
    modalRoot.id = "recipe-modal";
    modalRoot.className =
      "hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4";
    modalRoot.setAttribute("role", "dialog");
    modalRoot.setAttribute("aria-modal", "true");

    modalRoot.addEventListener("click", function (e) {
      if (e.target === modalRoot) closeModal();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modalRoot && !modalRoot.classList.contains("hidden")) {
        closeModal();
      }
    });

    document.body.appendChild(modalRoot);
    return modalRoot;
  }

  window.openDishModal = function (dish) {
    const root = ensureModalRoot();
    root.replaceChildren();

    const card = document.createElement("div");
    card.className =
      "modal-pop bg-card border border-line rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl";

    // Верх с фото и кнопкой закрытия
    const mediaWrap = document.createElement("div");
    mediaWrap.className = "relative h-56 sm:h-64 bg-line/30 dc-modal-media";

    if (dish.img) {
      const img = document.createElement("img");
      img.src = dish.img;
      img.alt = dish.name;
      img.className = "w-full h-full object-cover";
      img.addEventListener("error", function () {
        img.remove();
        const ph = document.createElement("div");
        ph.className = "w-full h-full flex items-center justify-center text-muted font-semibold";
        ph.textContent = "Фото скоро появится";
        mediaWrap.insertBefore(ph, mediaWrap.firstChild);
      });
      mediaWrap.appendChild(img);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className =
        "w-full h-full flex items-center justify-center text-muted font-semibold";
      placeholder.textContent = "Фото скоро появится";
      mediaWrap.appendChild(placeholder);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className =
      "absolute top-4 right-4 w-9 h-9 rounded-full bg-paper/90 text-ink border border-line font-bold text-lg flex items-center justify-center hover:border-tomato";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Закрыть рецепт");
    closeBtn.addEventListener("click", closeModal);
    mediaWrap.appendChild(closeBtn);

    const body = document.createElement("div");
    body.className = "p-6 sm:p-8 space-y-5";

    // Теги
    const tags = document.createElement("div");
    tags.className = "flex flex-wrap gap-2";

    (dish.meals || []).forEach(function (m) {
      const tag = document.createElement("span");
      tag.className = "text-xs font-bold px-3 py-1 rounded-full bg-leaf/15 text-leaf";
      tag.textContent = mealNames[m] || m;
      tags.appendChild(tag);
    });

    (dish.diets || []).forEach(function (d) {
      const tag = document.createElement("span");
      tag.className =
        "text-xs font-semibold px-3 py-1 rounded-full bg-paper border border-line text-muted";
      tag.textContent = d;
      tags.appendChild(tag);
    });

    if (dish.prep_time) {
      const timeTag = document.createElement("span");
      timeTag.className =
        "text-xs font-semibold px-3 py-1 rounded-full bg-paper border border-line text-ink";
      timeTag.textContent = "⏱ " + dish.prep_time + " мин";
      tags.appendChild(timeTag);
    }

    const title = document.createElement("h2");
    title.className = "text-2xl sm:text-3xl font-extrabold text-ink leading-tight";
    title.textContent = dish.name;

    // Блок КБЖУ + круговая диаграмма
    const macroBox = document.createElement("div");
    macroBox.className =
      "bg-paper border border-line rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4";

    const donutWrap = document.createElement("div");
    donutWrap.className = "flex items-center gap-4";
    donutWrap.appendChild(buildDonutSvg(dish.p, dish.f, dish.c));

    const kcalInfo = document.createElement("div");
    const kcalVal = document.createElement("p");
    kcalVal.className = "text-2xl font-extrabold text-tomato";
    kcalVal.textContent = dish.kcal + " ккал";
    const weightVal = document.createElement("p");
    weightVal.className = "text-xs text-muted";
    weightVal.textContent =
      "Порция: " + dish.weight + (dish.liquid ? " мл" : " г");
    kcalInfo.appendChild(kcalVal);
    kcalInfo.appendChild(weightVal);
    donutWrap.appendChild(kcalInfo);

    const macroGrid = document.createElement("div");
    macroGrid.className = "grid grid-cols-3 gap-3 sm:ml-auto text-center";

    [
      { label: "Белки", val: dish.p + " г", cls: "text-leaf" },
      { label: "Жиры", val: dish.f + " г", cls: "text-tomato" },
      { label: "Углеводы", val: dish.c + " г", cls: "text-ink" },
    ].forEach(function (item) {
      const cell = document.createElement("div");
      cell.className = "bg-card border border-line rounded-xl px-3 py-2";
      const lbl = document.createElement("p");
      lbl.className = "text-[11px] text-muted";
      lbl.textContent = item.label;
      const val = document.createElement("p");
      val.className = "text-sm font-extrabold mt-0.5 " + item.cls;
      val.textContent = item.val;
      cell.appendChild(lbl);
      cell.appendChild(val);
      macroGrid.appendChild(cell);
    });

    macroBox.appendChild(donutWrap);
    macroBox.appendChild(macroGrid);

    // Аллергены
    const allergyWrap = document.createElement("div");
    allergyWrap.className = "flex flex-wrap items-center gap-2";
    const allergyTitle = document.createElement("span");
    allergyTitle.className = "text-xs font-bold uppercase tracking-wider text-muted mr-1";
    allergyTitle.textContent = "Аллергены:";
    allergyWrap.appendChild(allergyTitle);

    if (!dish.allergens || dish.allergens.length === 0) {
      const ok = document.createElement("span");
      ok.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-leaf/15 text-leaf";
      ok.textContent = "Нет основных аллергенов";
      allergyWrap.appendChild(ok);
    } else {
      dish.allergens.forEach(function (a) {
        const warn = document.createElement("span");
        warn.className = "text-xs font-semibold px-2.5 py-1 rounded-full bg-tomato/15 text-tomato";
        warn.textContent = a;
        allergyWrap.appendChild(warn);
      });
    }

    // Ингредиенты
    const ingWrap = document.createElement("div");
    const ingTitle = document.createElement("h3");
    ingTitle.className = "text-xs font-bold uppercase tracking-wider text-leaf mb-1.5";
    ingTitle.textContent = "Ингредиенты";
    const ingText = document.createElement("p");
    ingText.className = "text-sm text-muted leading-relaxed";
    ingText.textContent = dish.ingredients;
    ingWrap.appendChild(ingTitle);
    ingWrap.appendChild(ingText);

    // Рецепт
    const recWrap = document.createElement("div");
    const recTitle = document.createElement("h3");
    recTitle.className = "text-xs font-bold uppercase tracking-wider text-leaf mb-1.5";
    recTitle.textContent = "Пошаговый рецепт";
    const recText = document.createElement("p");
    recText.className = "text-sm text-ink whitespace-pre-line leading-relaxed";
    recText.textContent =
      dish.recipe ||
      "1. Подготовьте свежие ингредиенты.\n2. Приготовьте согласно технологии и подавайте к столу.";
    recWrap.appendChild(recTitle);
    recWrap.appendChild(recText);

    // Кнопки действий
    const actions = document.createElement("div");
    actions.className = "pt-2 flex flex-col sm:flex-row gap-3";

    const fullLink = document.createElement("a");
    fullLink.href = "dish.html?id=" + dish.id;
    fullLink.className =
      "flex-1 text-center bg-tomato text-white font-bold text-sm px-5 py-3 rounded-xl hover:opacity-90";
    fullLink.textContent = "Пересчитать порцию (×0.5 – ×2)";

    const plannerLink = document.createElement("a");
    plannerLink.href = "planner.html";
    plannerLink.className =
      "flex-1 text-center border border-line bg-paper hover:border-leaf font-bold text-sm px-5 py-3 rounded-xl";
    plannerLink.textContent = "Добавить в рацион";

    actions.appendChild(fullLink);
    actions.appendChild(plannerLink);

    body.appendChild(tags);
    body.appendChild(title);
    body.appendChild(macroBox);
    body.appendChild(allergyWrap);
    body.appendChild(ingWrap);
    body.appendChild(recWrap);
    body.appendChild(actions);

    card.appendChild(mediaWrap);
    card.appendChild(body);
    root.appendChild(card);

    root.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  };
})();
