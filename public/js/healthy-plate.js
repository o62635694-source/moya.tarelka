// Интерактивная SVG-схема «Здоровая тарелка» (½ овощи, ¼ белки, ¼ углеводы + капля полезных жиров)
(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  const SEGMENTS = [
    {
      id: "veggies",
      label: "½ Овощи и зелень",
      short: "½",
      tip: "Половина тарелки — брокколи, шпинат, томаты, огурцы и зелень для клетчатки и объёма.",
      color: "rgb(var(--leaf-rgb))",
      path: "M 100 18 A 82 82 0 0 0 100 182 Z",
      textX: 60,
      textY: 100,
    },
    {
      id: "protein",
      label: "¼ Белки",
      short: "¼",
      tip: "Четверть — рыба, птица, яйца, творог или тофу: сытость и поддержка мышц.",
      color: "rgb(var(--tomato-rgb))",
      path: "M 100 18 A 82 82 0 0 1 182 100 L 100 100 Z",
      textX: 136,
      textY: 66,
    },
    {
      id: "carbs",
      label: "¼ Сложные углеводы",
      short: "¼",
      tip: "Четверть — гречка, киноа, бурый рис, нут или цельнозерновая паста для ровной энергии.",
      color: "rgb(var(--amber-rgb))",
      path: "M 182 100 A 82 82 0 0 1 100 182 L 100 100 Z",
      textX: 136,
      textY: 136,
    },
  ];

  const FATS_INFO = {
    id: "fats",
    label: "Полезные жиры",
    tip: "Капля оливкового масла, горсть орехов, семена чиа или ломтик авокадо к каждому приёму пищи.",
    color: "rgb(var(--deep-rgb))",
  };

  function makeSvg(tag, attrs) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, String(attrs[k]));
    });
    return node;
  }

  window.mountHealthyPlate = function (container, options) {
    if (!container) return;
    const opts = options || {};
    const compact = Boolean(opts.compact);

    container.replaceChildren();
    container.classList.add("hp-widget");
    if (compact) container.classList.add("hp-compact");

    const visual = document.createElement("div");
    visual.className = "hp-visual";

    const svg = makeSvg("svg", {
      viewBox: "0 0 200 200",
      class: "hp-svg",
      role: "group",
      "aria-label": "Интерактивная схема «Здоровая тарелка»",
    });

    // Внешний ободок тарелки
    svg.appendChild(
      makeSvg("circle", {
        cx: 100,
        cy: 100,
        r: 95,
        class: "hp-rim",
      })
    );
    svg.appendChild(
      makeSvg("circle", {
        cx: 100,
        cy: 100,
        r: 86,
        class: "hp-rim-inner",
      })
    );

    const legend = document.createElement("div");
    legend.className = "hp-legend";

    const tipBox = document.createElement("p");
    tipBox.className = "hp-tip";
    tipBox.setAttribute("aria-live", "polite");
    tipBox.textContent = "Наведите или нажмите на сегмент тарелки, чтобы увидеть его роль.";

    const allButtons = [];
    const allShapes = new Map();

    function setActive(segObj) {
      allButtons.forEach(function (b) {
        const active = b.dataset.seg === segObj.id;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      allShapes.forEach(function (shape, id) {
        shape.classList.toggle("is-active", id === segObj.id);
        shape.classList.toggle("is-dimmed", id !== segObj.id);
      });
      tipBox.textContent = segObj.label + " — " + segObj.tip;
    }

    SEGMENTS.forEach(function (seg) {
      const g = makeSvg("g", {
        class: "hp-seg",
        tabindex: 0,
        role: "button",
        "aria-label": seg.label + ". " + seg.tip,
      });

      const path = makeSvg("path", {
        d: seg.path,
        fill: seg.color,
        class: "hp-slice",
      });

      const lbl = makeSvg("text", {
        x: seg.textX,
        y: seg.textY,
        "text-anchor": "middle",
        "dominant-baseline": "central",
        class: "hp-slice-label",
      });
      lbl.textContent = seg.short;

      g.appendChild(path);
      g.appendChild(lbl);
      svg.appendChild(g);
      allShapes.set(seg.id, g);

      g.addEventListener("mouseenter", function () { setActive(seg); });
      g.addEventListener("focus", function () { setActive(seg); });
      g.addEventListener("click", function () { setActive(seg); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setActive(seg);
        }
      });

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hp-chip";
      btn.dataset.seg = seg.id;
      btn.setAttribute("aria-pressed", "false");
      const dot = document.createElement("i");
      dot.style.background = seg.color;
      btn.appendChild(dot);
      btn.appendChild(document.createTextNode(seg.label));
      btn.addEventListener("mouseenter", function () { setActive(seg); });
      btn.addEventListener("click", function () { setActive(seg); });
      legend.appendChild(btn);
      allButtons.push(btn);
    });

    // Белые тонкие разделители между секциями
    svg.appendChild(makeSvg("line", { x1: 100, y1: 16, x2: 100, y2: 184, class: "hp-divider" }));
    svg.appendChild(makeSvg("line", { x1: 100, y1: 100, x2: 184, y2: 100, class: "hp-divider" }));

    // Центральная капля полезных жиров
    const fatGroup = makeSvg("g", {
      class: "hp-seg hp-fat-drop",
      tabindex: 0,
      role: "button",
      "aria-label": FATS_INFO.label + ". " + FATS_INFO.tip,
    });
    fatGroup.appendChild(
      makeSvg("circle", {
        cx: 100,
        cy: 100,
        r: 20,
        class: "hp-fat-ring",
      })
    );
    fatGroup.appendChild(
      makeSvg("path", {
        d: "M 100 88 C 100 88 109 98.5 109 104 A 9 9 0 1 1 91 104 C 91 98.5 100 88 100 88 Z",
        fill: FATS_INFO.color,
        class: "hp-fat-shape",
      })
    );
    svg.appendChild(fatGroup);
    allShapes.set(FATS_INFO.id, fatGroup);

    fatGroup.addEventListener("mouseenter", function () { setActive(FATS_INFO); });
    fatGroup.addEventListener("focus", function () { setActive(FATS_INFO); });
    fatGroup.addEventListener("click", function () { setActive(FATS_INFO); });
    fatGroup.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActive(FATS_INFO);
      }
    });

    const fatBtn = document.createElement("button");
    fatBtn.type = "button";
    fatBtn.className = "hp-chip";
    fatBtn.dataset.seg = FATS_INFO.id;
    fatBtn.setAttribute("aria-pressed", "false");
    const fatDot = document.createElement("i");
    fatDot.style.background = FATS_INFO.color;
    fatBtn.appendChild(fatDot);
    fatBtn.appendChild(document.createTextNode(FATS_INFO.label));
    fatBtn.addEventListener("mouseenter", function () { setActive(FATS_INFO); });
    fatBtn.addEventListener("click", function () { setActive(FATS_INFO); });
    legend.appendChild(fatBtn);
    allButtons.push(fatBtn);

    visual.appendChild(svg);

    const info = document.createElement("div");
    info.className = "hp-info";
    if (!compact) {
      const kicker = document.createElement("p");
      kicker.className = "hp-kicker";
      kicker.textContent = "Правило «Моей тарелки»";
      info.appendChild(kicker);
    }
    info.appendChild(legend);
    info.appendChild(tipBox);

    container.appendChild(visual);
    container.appendChild(info);

    setActive(SEGMENTS[0]);
  };
})();
