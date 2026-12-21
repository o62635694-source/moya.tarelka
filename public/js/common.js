// Общие модули для всех страниц: бургер-меню, тема (светлая по умолчанию), Toast-уведомления, компактный AI-нутрициолог и плавные эффекты

(function () {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function makeSvgIcon(paths, size) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", String(size || 18));
    svg.setAttribute("height", String(size || 18));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.1");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach(function (d) {
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  // 1. Бургер-меню
  function initBurgerMenu() {
    const burger = document.getElementById("burger");
    const menu = document.getElementById("menu");
    if (!burger || !menu) return;

    function closeMenu() {
      if (!menu.classList.contains("hidden")) {
        menu.classList.add("hidden");
        burger.setAttribute("aria-expanded", "false");
      }
    }

    burger.addEventListener("click", function () {
      const isHidden = menu.classList.toggle("hidden");
      burger.setAttribute("aria-expanded", String(!isHidden));
    });

    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
  }

  // 2. Светлая / Тёмная тема (по умолчанию — тёплая светлая тема)
  function applyTheme(theme, toggleBtn) {
    const isLight = theme !== "dark";
    document.body.classList.toggle("light", isLight);

    if (toggleBtn) {
      toggleBtn.textContent = isLight ? "Тёмная" : "Светлая";
      toggleBtn.setAttribute(
        "aria-label",
        isLight ? "Переключить на тёмную тему" : "Переключить на светлую тему"
      );
      toggleBtn.setAttribute("aria-pressed", String(!isLight));
    }
  }

  function initThemeToggle() {
    const toggleBtn = document.getElementById("theme-toggle");
    let savedTheme = "light";
    try {
      const stored = localStorage.getItem("plate_theme");
      if (stored === "dark" || stored === "light") savedTheme = stored;
    } catch {
      savedTheme = "light";
    }
    applyTheme(savedTheme, toggleBtn);

    if (!toggleBtn) return;

    toggleBtn.addEventListener("click", function () {
      const isCurrentlyLight = document.body.classList.contains("light");
      const nextTheme = isCurrentlyLight ? "dark" : "light";
      try {
        localStorage.setItem("plate_theme", nextTheme);
      } catch {
        // ignore storage errors
      }
      applyTheme(nextTheme, toggleBtn);
    });
  }

  // 3. Единые Toast-уведомления вместо alert()
  function ensureToastContainer() {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    return container;
  }

  window.showToast = function (message, type) {
    const container = ensureToastContainer();
    const toast = document.createElement("div");
    const kind = type || "info";
    toast.className = "toast-item toast-" + kind + " toast-enter";
    toast.setAttribute("role", kind === "error" ? "alert" : "status");

    const dot = document.createElement("span");
    dot.className = "toast-dot";
    dot.setAttribute("aria-hidden", "true");

    const textEl = document.createElement("span");
    textEl.className = "toast-text";
    textEl.textContent = message;

    const closeEl = document.createElement("button");
    closeEl.type = "button";
    closeEl.className = "toast-close";
    closeEl.textContent = "×";
    closeEl.setAttribute("aria-label", "Закрыть уведомление");
    closeEl.addEventListener("click", function () {
      toast.remove();
    });

    toast.appendChild(dot);
    toast.appendChild(textEl);
    toast.appendChild(closeEl);
    container.appendChild(toast);

    setTimeout(function () {
      if (toast.parentNode) {
        toast.classList.add("toast-leave");
        setTimeout(function () {
          toast.remove();
        }, 220);
      }
    }, 3500);
  };

  // 4. Компактный плавающий AI-Нутрициолог (на всех страницах)
  function getSavedUserContext() {
    try {
      const raw = localStorage.getItem("plate_context");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function initAiChatWidget() {
    if (document.getElementById("ai-chat-fab")) return;

    const chatHistory = [];

    // Компактная плавающая кнопка (круг на мобильных, элегантная пилюля на десктопе)
    const fab = document.createElement("button");
    fab.id = "ai-chat-fab";
    fab.type = "button";
    fab.className = "ai-fab";
    fab.setAttribute("aria-label", "Открыть AI-нутрициолога");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", "ai-chat-drawer");

    const iconWrap = document.createElement("span");
    iconWrap.className = "ai-fab-icon";
    iconWrap.appendChild(
      makeSvgIcon([
        "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
      ], 18)
    );

    const statusDot = document.createElement("span");
    statusDot.className = "ai-online-dot";
    statusDot.setAttribute("aria-hidden", "true");

    const fabLabel = document.createElement("span");
    fabLabel.className = "ai-fab-label";
    fabLabel.textContent = "AI-нутрициолог";

    fab.appendChild(iconWrap);
    fab.appendChild(fabLabel);
    fab.appendChild(statusDot);

    // Окно чата
    const drawer = document.createElement("section");
    drawer.id = "ai-chat-drawer";
    drawer.className = "hidden ai-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-label", "Чат с AI-нутрициологом");

    // Шапка чата
    const header = document.createElement("div");
    header.className = "ai-drawer-head";

    const titleWrap = document.createElement("div");
    titleWrap.className = "min-w-0";

    const titleRow = document.createElement("div");
    titleRow.className = "flex items-center gap-2";

    const title = document.createElement("p");
    title.className = "font-display font-bold text-sm text-ink truncate";
    title.textContent = "AI-нутрициолог";

    const onlinePill = document.createElement("span");
    onlinePill.className = "ai-online-pill";
    const onlineTinyDot = document.createElement("i");
    onlineTinyDot.setAttribute("aria-hidden", "true");
    onlinePill.appendChild(onlineTinyDot);
    onlinePill.appendChild(document.createTextNode("онлайн"));

    titleRow.appendChild(title);
    titleRow.appendChild(onlinePill);

    const sub = document.createElement("p");
    sub.id = "ai-chat-context-badge";
    sub.className = "text-xs text-muted mt-0.5 truncate";
    titleWrap.appendChild(titleRow);
    titleWrap.appendChild(sub);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ai-close-btn";
    closeBtn.textContent = "×";
    closeBtn.setAttribute("aria-label", "Свернуть чат");

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);

    // Сообщения
    const messagesBox = document.createElement("div");
    messagesBox.className = "ai-messages";

    // Быстрые вопросы
    const quickBar = document.createElement("div");
    quickBar.className = "ai-quick-bar";
    const quickQuestions = [
      "Что съесть на ужин?",
      "Чем заменить сладкое?",
      "Сколько воды пить?",
      "Топ по белку",
    ];

    // Форма ввода
    const form = document.createElement("form");
    form.className = "ai-form";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "Спросите про блюда, калории или замены...";
    input.setAttribute("aria-label", "Сообщение для AI-нутрициолога");
    input.className = "ai-input";

    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "ai-send-btn";
    sendBtn.setAttribute("aria-label", "Отправить вопрос");
    sendBtn.appendChild(
      makeSvgIcon(["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"], 16)
    );

    form.appendChild(input);
    form.appendChild(sendBtn);

    drawer.appendChild(header);
    drawer.appendChild(messagesBox);
    drawer.appendChild(quickBar);
    drawer.appendChild(form);

    document.body.appendChild(fab);
    document.body.appendChild(drawer);

    function refreshContextBadge() {
      const ctx = getSavedUserContext();
      if (ctx && ctx.calories) {
        sub.textContent =
          "Норма: " +
          ctx.calories +
          " ккал" +
          (ctx.diet && ctx.diet !== "all" ? " · " + ctx.diet : "");
      } else {
        sub.textContent = "Подберу блюда из базы под ваши цели";
      }
    }

    function appendMessage(role, text) {
      const row = document.createElement("div");
      row.className = role === "user" ? "ai-msg-row is-user" : "ai-msg-row is-bot";

      const bubble = document.createElement("div");
      bubble.className = role === "user" ? "ai-bubble is-user" : "ai-bubble is-bot";
      bubble.textContent = text;

      row.appendChild(bubble);
      messagesBox.appendChild(row);
      messagesBox.scrollTop = messagesBox.scrollHeight;
      return bubble;
    }

    function openChat(prefill) {
      refreshContextBadge();
      drawer.classList.remove("hidden");
      drawer.classList.add("is-open");
      fab.setAttribute("aria-expanded", "true");
      if (typeof prefill === "string" && prefill.trim()) {
        sendChatMessage(prefill);
      } else {
        input.focus();
      }
    }

    function closeChat() {
      drawer.classList.add("hidden");
      drawer.classList.remove("is-open");
      fab.setAttribute("aria-expanded", "false");
    }

    window.openAiChat = openChat;

    // Приветствие
    const initialCtx = getSavedUserContext();
    const greeting = initialCtx.calories
      ? "Привет! Вижу вашу норму " +
        initialCtx.calories +
        " ккал" +
        (initialCtx.goal ? " (цель: " + initialCtx.goal.toLowerCase() + ")" : "") +
        ". Подсказать варианты блюд или замены?"
      : "Привет! Я AI-нутрициолог «Моей тарелки». Помогу выбрать блюдо из базы, рассчитать ужин или заменить сладкое.";
    appendMessage("assistant", greeting);
    refreshContextBadge();

    async function sendChatMessage(text) {
      const clean = text.trim();
      if (!clean) return;

      refreshContextBadge();
      appendMessage("user", clean);
      input.value = "";
      sendBtn.disabled = true;

      const typingEl = appendMessage("assistant", "Подбираю ответ по базе блюд...");

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: clean,
            context: getSavedUserContext(),
            history: chatHistory,
          }),
        });
        const data = await window.readJsonResponse(res);
        if (!res.ok) {
          throw new Error(data.error || "Ошибка чата (HTTP " + res.status + ")");
        }
        typingEl.textContent = data.reply;
        chatHistory.push({ role: "user", text: clean });
        chatHistory.push({ role: "assistant", text: data.reply });
      } catch {
        typingEl.textContent =
          "Не удалось получить ответ прямо сейчас. Попробуйте ещё раз чуть позже.";
      } finally {
        sendBtn.disabled = false;
        messagesBox.scrollTop = messagesBox.scrollHeight;
      }
    }

    quickQuestions.forEach(function (qText) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "ai-quick-chip";
      chip.textContent = qText;
      chip.addEventListener("click", function () {
        sendChatMessage(qText);
      });
      quickBar.appendChild(chip);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendChatMessage(input.value);
    });

    fab.addEventListener("click", function () {
      if (drawer.classList.contains("hidden")) {
        openChat();
      } else {
        closeChat();
      }
    });

    closeBtn.addEventListener("click", closeChat);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !drawer.classList.contains("hidden")) {
        closeChat();
        fab.focus();
      }
    });
  }

  // 5. Тонкие эффекты: тень шапки, плавное появление блоков ниже сгиба
  function initFx() {
    const header = document.querySelector("header.sticky");
    function onScroll() {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!reduce && "IntersectionObserver" in window) {
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          const t = entry.target;
          t.classList.add("is-in");
          io.unobserve(t);
          setTimeout(function () {
            t.classList.remove("reveal", "is-in");
            t.style.removeProperty("--d");
          }, 900);
        });
      }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });

      document.querySelectorAll(".section-head, .bento-tile, .split, .consult, main details").forEach(function (el, i) {
        // Никогда не скрываем элементы, которые уже выше сгиба
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) return;
        el.classList.add("reveal");
        el.style.setProperty("--d", (i % 4) * 70 + "ms");
        io.observe(el);
      });
    }
  }

  // Безопасный парсер JSON-ответа: вместо "Unexpected end of JSON input" показывает понятный HTTP-статус
  window.readJsonResponse = async function (response) {
    if (response.status === 204) return {};
    const text = await response.text();
    if (!text || !text.trim()) {
      if (!response.ok) {
        return { error: "Сервер вернул пустой ответ (HTTP " + response.status + "). Проверьте настройки сервера и базы данных." };
      }
      return {};
    }
    try {
      return JSON.parse(text);
    } catch {
      if (!response.ok) {
        return { error: "Ошибка сервера (HTTP " + response.status + "). Ответ не в формате JSON." };
      }
      throw new Error("Некорректный JSON-ответ от сервера (HTTP " + response.status + ").");
    }
  };

  // Общий загрузчик базы блюд: сначала API, при ошибке (например, статический хостинг) — локальный data/dishes.json
  window.fetchDishesData = async function () {
    const sources = ["/api/dishes", "data/dishes.json"];
    let lastError = null;
    for (const url of sources) {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          lastError = new Error("HTTP " + res.status);
          continue;
        }
        const data = await res.json();
        if (Array.isArray(data)) {
          return data;
        }
        lastError = new Error("Некорректный формат базы блюд");
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error("Не удалось загрузить базу блюд");
  };

  initBurgerMenu();
  initFx();
  initThemeToggle();
  initAiChatWidget();
})();
