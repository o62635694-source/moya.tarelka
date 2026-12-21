// Форма заявки на главной странице (POST /api/requests)
const contactForm = document.getElementById("contact-form");
const nameInput = document.getElementById("contact-name");
const ageInput = document.getElementById("contact-age");
const infoInput = document.getElementById("contact-info");
const goalInput = document.getElementById("contact-goal");

const nameError = document.getElementById("error-name");
const ageError = document.getElementById("error-age");
const infoError = document.getElementById("error-contact");
const goalError = document.getElementById("error-goal");

const submitBtn = document.getElementById("contact-submit");
const successBox = document.getElementById("contact-success");

function setFieldError(inputEl, errorEl, message) {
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

function isValidEmailOrPhone(value) {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (emailPattern.test(value)) return true;

  const telegramPattern = /^@[a-zA-Z0-9_]{3,32}$/;
  if (telegramPattern.test(value)) return true;

  const phonePattern = /^\+?[\d\s\-()]{10,18}$/;
  const digitsOnly = value.replace(/\D/g, "");
  return phonePattern.test(value) && digitsOnly.length >= 10 && digitsOnly.length <= 15;
}

function validateContactForm() {
  let isValid = true;

  const nameVal = nameInput.value.trim();
  const ageVal = ageInput.value.trim();
  const infoVal = infoInput.value.trim();
  const goalVal = goalInput.value.trim();

  if (nameVal.length < 2) {
    setFieldError(nameInput, nameError, "Пожалуйста, введите ваше имя (минимум 2 символа).");
    isValid = false;
  } else {
    setFieldError(nameInput, nameError, "");
  }

  const ageNumber = Number(ageVal);
  if (ageVal === "" || Number.isNaN(ageNumber) || ageNumber < 14 || ageNumber > 100) {
    setFieldError(ageInput, ageError, "Укажите возраст от 14 до 100 лет.");
    isValid = false;
  } else {
    setFieldError(ageInput, ageError, "");
  }

  if (infoVal === "") {
    setFieldError(infoInput, infoError, "Введите email, телефон или @telegram.");
    isValid = false;
  } else if (!isValidEmailOrPhone(infoVal)) {
    setFieldError(
      infoInput,
      infoError,
      "Введите email (name@mail.kz), телефон (+7 700 123 45 67) или @username."
    );
    isValid = false;
  } else {
    setFieldError(infoInput, infoError, "");
  }

  if (goalVal === "") {
    setFieldError(goalInput, goalError, "Напишите вашу цель или пожелания.");
    isValid = false;
  } else {
    setFieldError(goalInput, goalError, "");
  }

  return isValid;
}

function getSavedPlanContext() {
  try {
    const raw = localStorage.getItem("plate_context");
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function initContactForm() {
  if (!contactForm) return;

  const pairs = [
    [nameInput, nameError],
    [ageInput, ageError],
    [infoInput, infoError],
    [goalInput, goalError],
  ];

  pairs.forEach(function (pair) {
    pair[0].addEventListener("input", function () {
      setFieldError(pair[0], pair[1], "");
    });
  });

  contactForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (successBox) successBox.classList.add("hidden");

    if (!validateContactForm()) return;

    const ctx = getSavedPlanContext();
    const payload = {
      user_name: nameInput.value.trim(),
      contact: infoInput.value.trim(),
      goal: goalInput.value.trim(),
      calories: ctx.calories || null,
      diet: ctx.diet || "Любой",
      allergies: Array.isArray(ctx.allergies) ? ctx.allergies : [],
      selected_menu: Array.isArray(ctx.selectedMenu) ? ctx.selectedMenu : [],
      comment: "Возраст: " + ageInput.value.trim() + " лет. " + goalInput.value.trim(),
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Отправка...";

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await window.readJsonResponse(response);
      if (!response.ok) {
        if (data.errors?.user_name) setFieldError(nameInput, nameError, data.errors.user_name);
        if (data.errors?.contact) setFieldError(infoInput, infoError, data.errors.contact);
        throw new Error(data.error || "Ошибка отправки (HTTP " + response.status + ")");
      }

      if (successBox) {
        successBox.textContent =
          "Спасибо, " + payload.user_name + "! Ваша заявка сохранена.";
        successBox.classList.remove("hidden");
      }
      if (typeof window.showToast === "function") {
        window.showToast("Заявка успешно отправлена!", "success");
      }
      contactForm.reset();
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Не удалось отправить заявку. Проверьте соединение.";
      if (typeof window.showToast === "function") {
        window.showToast(msg, "error");
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Отправить заявку";
    }
  });
}

initContactForm();
