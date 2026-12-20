// Единая карточка блюда для главной и каталога: БЖУ-полоска, умные микро-бейджи, scrim-защита фото
(function () {
  const mealLabels = { breakfast: "Завтрак", snack: "Перекус", lunch: "Обед", dinner: "Ужин" };

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function macro(label, value, color) {
    const chip = el("span", "dc-macro");
    const dot = el("i");
    dot.style.background = color;
    chip.appendChild(dot);
    chip.appendChild(document.createTextNode(label + " " + value + " г"));
    return chip;
  }

  function buildSmartBadge(dish) {
    // Максимум 1 дополнительный микро-бейдж поверх фото (второй — категория)
    if (Array.isArray(dish.diets) && dish.diets.includes("Веганская")) {
      return el("span", "dc-pill dc-badge-smart dc-badge-vegan", "🥗 Веган");
    }
    if (Number(dish.p) >= 35) {
      return el("span", "dc-pill dc-badge-smart dc-badge-protein", "💪 " + dish.p + " г белка");
    }
    if (dish.prep_time && Number(dish.prep_time) <= 10) {
      return el("span", "dc-pill dc-badge-smart dc-badge-fast", "⚡ " + dish.prep_time + " мин");
    }
    return null;
  }

  function buildMacroRatioBar(dish) {
    const pKcal = Math.max(0, Number(dish.p) || 0) * 4;
    const fKcal = Math.max(0, Number(dish.f) || 0) * 9;
    const cKcal = Math.max(0, Number(dish.c) || 0) * 4;
    const total = Math.max(1, pKcal + fKcal + cKcal);

    const pPct = (pKcal / total) * 100;
    const fPct = (fKcal / total) * 100;
    const cPct = Math.max(0, 100 - pPct - fPct);

    const bar = el("div", "dc-ratio-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute(
      "aria-label",
      "Доля по калориям: белки " +
        Math.round(pPct) +
        "%, жиры " +
        Math.round(fPct) +
        "%, углеводы " +
        Math.round(cPct) +
        "%"
    );

    const segP = el("i", "dc-ratio-p");
    segP.style.width = pPct.toFixed(1) + "%";
    const segF = el("i", "dc-ratio-f");
    segF.style.width = fPct.toFixed(1) + "%";
    const segC = el("i", "dc-ratio-c");
    segC.style.width = cPct.toFixed(1) + "%";

    bar.appendChild(segP);
    bar.appendChild(segF);
    bar.appendChild(segC);
    return bar;
  }

  function appendFallbackMedia(media) {
    media.replaceChildren();
    media.appendChild(el("div", "dc-noimg", "Фото скоро появится"));
  }

  window.buildDishCard = function (dish, headingTag) {
    const card = el("article", "dc");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", dish.name + ", " + dish.kcal + " ккал. Открыть рецепт");

    function open() {
      if (typeof window.openDishModal === "function") window.openDishModal(dish);
      else window.location.href = "dish.html?id=" + dish.id;
    }
    card.addEventListener("click", open);
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
    });

    // Фото с мягким scrim и внутренней рамкой (через CSS)
    const media = el("div", "dc-media");
    const firstMeal = dish.meals && dish.meals[0];
    const smartBadge = buildSmartBadge(dish);

    if (dish.img) {
      const img = el("img");
      img.src = dish.img;
      img.alt = dish.name;
      img.loading = "lazy";
      img.addEventListener("error", function () {
        img.remove();
        if (!media.querySelector(".dc-noimg")) {
          const ph = el("div", "dc-noimg", "Фото скоро появится");
          media.insertBefore(ph, media.firstChild);
        }
      });
      media.appendChild(img);
    } else {
      appendFallbackMedia(media);
    }

    if (firstMeal) media.appendChild(el("span", "dc-pill dc-meal", mealLabels[firstMeal] || firstMeal));
    if (smartBadge) media.appendChild(smartBadge);
    card.appendChild(media);

    // Текст
    const body = el("div", "dc-body");
    const topMeta = el("div", "dc-top-meta");
    if (dish.diets && dish.diets.length > 0) {
      topMeta.appendChild(el("p", "dc-diet", dish.diets[0]));
    }
    if (dish.prep_time) {
      topMeta.appendChild(
        el("span", "dc-time-inline", (Number(dish.prep_time) <= 10 ? "⚡ " : "⏱ ") + dish.prep_time + " мин")
      );
    }
    body.appendChild(topMeta);

    body.appendChild(el(headingTag || "h3", "dc-title", dish.name));
    body.appendChild(buildMacroRatioBar(dish));

    const macros = el("div", "dc-macros");
    macros.appendChild(macro("Б", dish.p, "rgb(var(--leaf-rgb))"));
    macros.appendChild(macro("Ж", dish.f, "rgb(var(--tomato-rgb))"));
    macros.appendChild(macro("У", dish.c, "rgb(var(--amber-rgb))"));
    body.appendChild(macros);

    // Низ: калории + действия
    const foot = el("div", "dc-foot");
    const kcal = el("p", "dc-kcal tabular-nums", dish.kcal + " ккал");
    kcal.appendChild(el("small", "tabular-nums", dish.weight + (dish.liquid ? " мл" : " г") + " · порция"));
    foot.appendChild(kcal);

    const actions = el("div", "dc-actions");
    const link = el("a", "dc-link", "Готовить");
    link.href = "dish.html?id=" + dish.id;
    link.setAttribute("aria-label", "Открыть страницу готовки: " + dish.name);
    link.addEventListener("click", function (e) { e.stopPropagation(); });
    actions.appendChild(link);
    const go = el("span", "dc-go", "→");
    go.setAttribute("aria-hidden", "true");
    actions.appendChild(go);
    foot.appendChild(actions);

    body.appendChild(foot);
    card.appendChild(body);
    return card;
  };
})();
