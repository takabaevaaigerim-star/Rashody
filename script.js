
// Загружает сохранённые данные и запускает приложение.
(function () {
  "use strict";

  // Находит элемент страницы по его идентификатору.
  const $ = (id) => document.getElementById(id);

  const STORAGE_KEY = "rashody-expenses-v1";
  const BUDGET_KEY = "rashody-monthly-budgets-v1";
  const LIMIT_KEY = "rashody-category-limits-v1";

  const categories = [
    "Еда", "Продукты", "Кафе", "Транспорт", "Дом",
    "Одежда", "Здоровье", "Кредиты", "Рассрочки", "Другое"
  ];

  const otherBank = "Другой банк";
  const banks = ["Kaspi Bank", "Halyk Bank", "Банк ЦентрКредит", "ForteBank", otherBank];

  const tips = [
    "Записывайте расходы в тот же день.",
    "Планируйте бюджет в начале месяца.",
    "Сравнивайте расходы с предыдущим месяцем.",
    "Проверяйте остаток бюджета перед покупкой.",
    "Избегайте необдуманных покупок.",
    "Откладывайте часть дохода на финансовую подушку."
  ];

  let expenses = [];
  let budgets = {};
  let limits = {};
  let tipIndex = 0;

  // Показывает приветствие по местному времени и случайный совет.
  function showGreeting() {
    const hour = new Date().getHours();
    const greeting = $("greeting");

    if (hour < 12) {
      greeting.textContent = "Доброе утро";
    } else if (hour < 18) {
      greeting.textContent = "Добрый день";
    } else {
      greeting.textContent = "Добрый вечер";
    }

    tipIndex = Math.floor(Math.random() * tips.length);
    $("daily-tip").textContent = "Совет дня. " + tips[tipIndex];
  }

  // Показывает следующий совет и возвращается к первому после последнего.
  function showNextTip() {
    tipIndex = tipIndex + 1;
    if (tipIndex >= tips.length) {
      tipIndex = 0;
    }
    $("daily-tip").textContent = "Совет дня. " + tips[tipIndex];
  }

  // Возвращает текущую местную дату в формате ГГГГ-ММ-ДД.
  function today() {
    const now = new Date();
    return new Date(
      now.getTime() - now.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
  }

  // Возвращает текущий месяц в формате ГГГГ-ММ.
  function month() {
    return today().slice(0, 7);
  }

  // Форматирует сумму в целых тенге с разделителями тысяч.
  function money(value) {
    return Math.round(value).toLocaleString("ru-RU") + " ₸";
  }

  // Форматирует сумму для экрана и удерживает знак тенге рядом с числом.
  function displayMoney(value) {
    return money(value).replace(/\s/g, " ").replace(/ ₸$/, "\u00a0₸");
  }

  // Преобразует ввод в положительное целое число или возвращает null.
  function parseAmount(raw) {
    const text = String(raw).replace(/\s/g, "");
    if (!/^\d+$/.test(text)) return null;
    const number = Number(text);
    return Number.isSafeInteger(number) && number > 0
      ? number : null;
  }

  // Возвращает сумму нового расхода или текст ошибки.
  function checkExpenseAmount(raw) {
    const text = raw.trim().replace(/\s/g, "");
    const amount = Number(text);

    if (text === "") {
      return "Введите сумму";
    } else if (Number.isNaN(amount) || !/^-?\d+$/.test(text)) {
      return "Введите сумму в целых тенге, например 5 000";
    } else if (amount < 1 || amount > 10_000_000) {
      return "Введите сумму от 1 до 10 000 000 ₸";
    }

    return amount;
  }

  // Возвращает сообщение об ошибке, если категории нет в списке расходов.
  function checkExpenseCategory(category) {
    return categories.includes(category) ? "" : "Выберите категорию из списка";
  }

  // Возвращает сообщение об ошибке, если банк отсутствует в списке.
  function checkExpenseBank(bank) {
    return banks.includes(bank) ? "" : "Выберите банк из списка";
  }

  // Проверяет, что для другого банка введено название.
  function checkExpenseCustomBank(raw) {
    return raw.trim() === "" ? "Введите название банка" : "";
  }

  // Проверяет дату расхода по сегодняшней дате в местном календаре.
  function checkExpenseDate(dateInput) {
    const date = dateInput.valueAsNumber;
    if (dateInput.validity.badInput || Number.isNaN(date)) {
      return "Выберите дату";
    }
    return date > Date.parse(today()) ? "Дата не может быть в будущем" : "";
  }

  // Проверяет длину комментария и отклоняет ввод из одних пробелов.
  function checkExpenseComment(raw, maxLength) {
    if (raw.length > maxLength) {
      return "Комментарий должен быть не длиннее 200 символов";
    } else if (raw !== "" && raw.trim() === "") {
      return "Введите комментарий или оставьте поле пустым";
    }
    return "";
  }

  // Обновляет сообщение под полем и признак ошибки для средств доступности.
  function showExpenseFieldError(field, errorElement, message) {
    errorElement.textContent = message;
    if (message === "") {
      field.removeAttribute("aria-invalid");
    } else {
      field.setAttribute("aria-invalid", "true");
    }
  }

  // Читает данные из localStorage и возвращает запасное значение при ошибке или отсутствии данных.
  function readJSON(key, fallback) {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      return data === null ? fallback : data;
    } catch {
      return fallback;
    }
  }

  // Сохраняет данные в localStorage и сообщает, удалось ли это.
  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  // Создаёт HTML-элемент с текстом и при необходимости задаёт ему класс.
  function text(tag, value, className) {
    const el = document.createElement(tag);
    el.textContent = value;
    if (className) el.className = className;
    return el;
  }

  // Показывает поля выбора и ввода банка в зависимости от категории и выбранного банка.
  function updateBankField() {
    const needsBank = ["Кредиты", "Рассрочки"]
      .includes(expenseCategory.value);
    const needsCustomBank = needsBank && expenseBank.value === otherBank;
    expenseBankField.hidden = !needsBank;
    expenseCustomBankField.hidden = !needsCustomBank;

    if (!needsBank) {
      showExpenseFieldError(expenseBank, expenseBankError, "");
    }
    if (!needsCustomBank) {
      showExpenseFieldError(expenseCustomBank, expenseCustomBankError, "");
    }
  }

  // Выводит поля лимитов по категориям на текущий месяц.
  function renderLimitFields() {
    const container = $("category-limit-fields");
    container.replaceChildren();

    const current = limits[month()] || {};

    // Создаёт поле для лимита одной категории и подставляет сохранённое значение.
    categories.forEach((category, index) => {
      const label = document.createElement("label");
      label.textContent = category + ", ₸";
      label.className = "flex min-w-0 flex-col gap-2 text-label font-semibold text-on-surface-variant";

      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "numeric";
      input.id = "category-limit-" + index;
      input.dataset.category = category;
      input.placeholder = "Лимит (необязательно)";
      input.className = "min-h-11 w-full min-w-0 rounded-md3-small border border-solid border-outline bg-surface px-4 py-2 font-app text-body text-on-surface placeholder:text-on-surface-variant placeholder:opacity-100 focus:outline-2 focus:outline-offset-2 focus:outline-primary";

      const value = current[category];
      input.value = Number.isSafeInteger(value) && value > 0
        ? String(value) : "";

      label.appendChild(input);
      container.appendChild(label);
    });
  }

  // Показывает траты по категориям и степень использования их лимитов.
  function renderCategoryDetails(totals) {
    const container = $("category-budget-list");
    container.replaceChildren();

    const current = limits[month()] || {};

    // Создаёт карточку категории с суммами и, при заданном лимите, индикатором.
    categories.forEach((category) => {
      const spent = totals[category] || 0;
      const limit = current[category];
      const hasLimit = Number.isSafeInteger(limit) && limit > 0;
      const over = hasLimit && spent > limit;

      const card = document.createElement("div");
      card.className = "category-budget-item rounded-md3-medium border border-solid border-secondary-container bg-surface-container p-4 text-body [&.category-over-budget]:border-error [&.category-over-budget]:bg-error-container";
      if (over) card.classList.add("category-over-budget");

      card.appendChild(text("h4", category, "mt-0 mb-4 text-body font-bold"));

      // Добавляет в карточку строку с подписью и значением.
      function addLine(label, value) {
        const row = document.createElement("p");
        row.className = "my-2 flex justify-between gap-2";
        row.appendChild(text("span", label));
        row.appendChild(text("strong", value, "text-right wrap-anywhere"));
        card.appendChild(row);
      }

      addLine("Лимит", hasLimit ? displayMoney(limit) : "Не установлен");
      addLine("Потрачено", displayMoney(spent));
      addLine("Осталось", hasLimit ? displayMoney(limit - spent) : "—");

      if (hasLimit) {
        const percentage = spent / limit * 100;
        const progress = document.createElement("div");
        progress.className = "category-progress mt-4 h-3 w-full overflow-hidden rounded-md3-medium bg-secondary-container";
        progress.setAttribute("role", "progressbar");
        progress.setAttribute("aria-label", category);
        progress.setAttribute("aria-valuemin", "0");
        progress.setAttribute("aria-valuemax", "100");
        progress.setAttribute(
          "aria-valuenow",
          String(Math.min(100, Math.round(percentage)))
        );

        const fill = document.createElement("div");
        fill.className = "category-progress-fill h-full rounded-md3-medium bg-primary transition-[width] duration-200 ease-in-out [&.over-budget]:bg-error";
        if (over) fill.classList.add("over-budget");
        fill.style.width = Math.min(100, percentage) + "%";
        progress.appendChild(fill);
        card.appendChild(progress);

        card.appendChild(text(
          "small",
          Math.round(percentage) + "% лимита использовано",
          "category-progress-caption mt-2 block text-label text-on-surface-variant"
        ));

        if (over) {
          card.appendChild(text(
            "p",
            "Лимит превышен на " + displayMoney(spent - limit),
            "category-warning my-2 font-bold text-on-error-container"
          ));
        }
      }

      container.appendChild(card);
    });
  }

  // Показывает траты, остаток или перерасход и долю использованного бюджета.
  function renderBudget(total) {
    const budget = budgets[month()];

    if (!Number.isSafeInteger(budget) || budget <= 0) {
      $("budget-result").hidden = true;
      return;
    }

    $("budget-result").hidden = false;

    const remaining = budget - total;
    const percentage = total / budget * 100;
    const over = remaining < 0;

    $("budget-total").textContent = displayMoney(budget);
    $("budget-spent").textContent = displayMoney(total);
    $("remaining-label").textContent =
      over ? "Превышение бюджета" : "Осталось";
    $("budget-remaining").textContent =
      displayMoney(Math.abs(remaining));
    $("budget-remaining").classList.toggle("over-budget", over);
    $("progress-fill").classList.toggle("over-budget", over);
    $("progress-fill").style.width =
      Math.min(100, percentage) + "%";
    $("budget-progress").setAttribute(
      "aria-valuenow",
      String(Math.min(100, Math.round(percentage)))
    );
    $("budget-percent").textContent =
      Math.round(percentage) + "% бюджета использовано";
  }

  // ДЗ 4 — Шаг 1: аналитика расходов.
  // ДЗ 4 — Шаг 2: круговая диаграмма.
  // Строит круговую диаграмму расходов по категориям и добавляет легенду.
  function renderAnalyticsChart(selectedExpenses, total) {
    const chart = $("analytics-chart");
    const legend = $("analytics-chart-legend");

    legend.replaceChildren();

    $("analytics-chart-content").hidden = total === 0;
    $("analytics-chart-empty").hidden = total > 0;

    if (total === 0) {
      chart.style.backgroundImage = "";
      $("analytics-chart-total").textContent = displayMoney(0);
      return;
    }

    const colors = [
      "var(--color-chart-food)", "var(--color-chart-groceries)",
      "var(--color-chart-cafes)", "var(--color-chart-transport)",
      "var(--color-chart-home)", "var(--color-chart-clothes)",
      "var(--color-chart-health)", "var(--color-chart-loans)",
      "var(--color-chart-installments)", "var(--color-chart-other)"
    ];

    const totals = Object.fromEntries(
      // Задаёт нулевую сумму для каждой категории.
      categories.map(category => [category, 0])
    );

    // Прибавляет расход к сумме его категории.
    selectedExpenses.forEach(expense => {
      totals[expense.category] += expense.amount;
    });

    const entries = Object.entries(totals)
      // Оставляет категории с положительной суммой расходов.
      .filter(([category, amount]) => amount > 0)
      // Сравнивает суммы для сортировки категорий от большей к меньшей.
      .sort((a, b) => b[1] - a[1]);

    let start = 0;
    const segments = [];

    // Добавляет сектор диаграммы и строку легенды для категории.
    entries.forEach(([category, amount], index) => {
      const percentage = amount / total * 100;
      const color = colors[categories.indexOf(category)];
      const end = index === entries.length - 1
        ? 100 : start + percentage;

      segments.push(
        color + " " + start + "% " + end + "%"
      );

      start = end;

      const row = document.createElement("div");
      row.className = "chart-legend-row flex items-center gap-2 border-0 border-b border-solid border-secondary-container py-2 text-body";

      const dot = document.createElement("span");
      dot.className = "chart-color size-4 shrink-0 rounded-md3-extra-small";
      dot.style.backgroundColor = color;

      const name = text("span", category, "chart-name min-w-0 flex-1 wrap-anywhere");

      const value = text(
        "strong",
        displayMoney(amount) + " · " +
        percentage.toFixed(1).replace(".", ",") + "%",
        "max-w-[60%] text-right text-label wrap-anywhere"
      );

      row.appendChild(dot);
      row.appendChild(name);
      row.appendChild(value);
      legend.appendChild(row);
    });

    chart.style.backgroundImage =
      "conic-gradient(" + segments.join(", ") + ")";

    $("analytics-chart-total").textContent = displayMoney(total);
  }

  // ДЗ 4 — Шаг 3: топ-3 и сравнение месяцев.

  // Возвращает русское название месяца и год для подписи.
  function analyticsMonthLabel(value) {
    const parts = value.split("-");
    const names = [
      "Январь", "Февраль", "Март",
      "Апрель", "Май", "Июнь",
      "Июль", "Август", "Сентябрь",
      "Октябрь", "Ноябрь", "Декабрь"
    ];

    return names[Number(parts[1]) - 1]
      + " " + parts[0];
  }

  // Возвращает предыдущий месяц в формате ГГГГ-ММ.
  function analyticsPreviousMonth(value) {
    const parts = value.split("-");
    let year = Number(parts[0]);
    let selected = Number(parts[1]) - 1;

    if (selected === 0) {
      selected = 12;
      year -= 1;
    }

    return String(year).padStart(4, "0")
      + "-" + String(selected).padStart(2, "0");
  }

  // Выбирает три категории с наибольшими расходами.
  function analyticsTopCategories(selectedExpenses) {
    const totals = Object.fromEntries(
      // Задаёт нулевую сумму для каждой категории.
      categories.map(category => [category, 0])
    );

    // Прибавляет расход к сумме его категории.
    selectedExpenses.forEach(expense => {
      totals[expense.category] += expense.amount;
    });

    return Object.entries(totals)
      // Оставляет категории с положительной суммой расходов.
      .filter(([category, amount]) => amount > 0)
      // Сравнивает суммы для сортировки категорий от большей к меньшей.
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }

  // Показывает три крупнейшие категории и их доли от всех расходов месяца.
  function renderAnalyticsTop(selectedExpenses, total) {
    const container = $("analytics-top-list");
    container.replaceChildren();

    const top = analyticsTopCategories(selectedExpenses);

    $("analytics-top-empty").hidden = top.length > 0;

    // Добавляет позицию категории с суммой и долей расходов.
    top.forEach(([category, amount], index) => {
      const percentage = total > 0
        ? amount / total * 100 : 0;

      const item = document.createElement("div");
      item.className = "analytics-top-item rounded-md3-medium bg-surface-container p-4";

      const row = document.createElement("div");
      row.className = "comparison-row mb-2 flex flex-wrap items-center justify-between gap-2 text-body wrap-anywhere";

      row.appendChild(text(
        "span", (index + 1) + ". " + category
      ));

      row.appendChild(text("strong", displayMoney(amount)));
      item.appendChild(row);

      const track = document.createElement("div");
      track.className = "comparison-track h-3 w-full overflow-hidden rounded-md3-medium bg-secondary-container";

      const fill = document.createElement("div");
      fill.className = "analytics-top-fill h-full rounded-md3-medium bg-primary transition-[width] duration-200 ease-in-out";
      fill.style.width = percentage + "%";

      track.appendChild(fill);
      item.appendChild(track);

      item.appendChild(text(
        "small",
        percentage.toFixed(1).replace(".", ",")
          + "% всех расходов",
        "analytics-top-caption mt-2 block text-label text-on-surface-variant"
      ));

      container.appendChild(item);
    });
  }

  // Показывает разницу между расходами выбранного и предыдущего месяцев.
  function renderAnalyticsComparison(selectedMonth, total) {
    const previousMonth =
      analyticsPreviousMonth(selectedMonth);

    const previousTotal = expenses
      // Оставляет расходы за предыдущий месяц.
      .filter(expense =>
        expense.date.slice(0, 7) === previousMonth
      )
      // Прибавляет очередной расход к итогу за предыдущий месяц.
      .reduce((sum, expense) =>
        sum + expense.amount, 0
      );

    $("comparison-previous-label").textContent =
      analyticsMonthLabel(previousMonth);

    $("comparison-current-label").textContent =
      analyticsMonthLabel(selectedMonth);

    $("comparison-previous-total").textContent =
      displayMoney(previousTotal);

    $("comparison-current-total").textContent =
      displayMoney(total);

    const maximum = Math.max(previousTotal, total, 1);

    $("comparison-previous-bar").style.width =
      previousTotal / maximum * 100 + "%";

    $("comparison-current-bar").style.width =
      total / maximum * 100 + "%";

    const difference = total - previousTotal;
    const result = $("comparison-result");

    result.classList.remove("comparison-increase", "comparison-decrease");

    if (difference === 0) {
      result.textContent = total === 0
        ? "В обоих месяцах нет расходов."
        : "Расходы не изменились.";
      return;
    }

    const percentage = previousTotal > 0
      ? " (" + (
          Math.abs(difference) / previousTotal * 100
        ).toFixed(1).replace(".", ",") + "%)"
      : "";

    if (difference > 0) {
      result.textContent =
        "Расходы увеличились на "
        + displayMoney(difference) + percentage;

      result.classList.add("comparison-increase");
    } else {
      result.textContent =
        "Расходы уменьшились на "
        + displayMoney(Math.abs(difference)) + percentage;

      result.classList.add("comparison-decrease");
    }
  }

  // ДЗ 4 — Шаг 4: копирование отчёта.

  // Готовит текст отчёта по расходам за выбранный месяц.
  function renderAnalyticsReport(
    selectedMonth, selectedExpenses, total
  ) {
    const top = analyticsTopCategories(selectedExpenses);

    const previousMonth =
      analyticsPreviousMonth(selectedMonth);

    const previousTotal = expenses
      // Оставляет расходы за предыдущий месяц.
      .filter(expense =>
        expense.date.slice(0, 7) === previousMonth
      )
      // Прибавляет очередной расход к итогу за предыдущий месяц.
      .reduce((sum, expense) =>
        sum + expense.amount, 0
      );

    const lines = [
      "Мои финансы — отчёт за " +
        analyticsMonthLabel(selectedMonth),
      "",
      "Всего расходов: " + money(total),
      "",
      "Топ-3 категории:"
    ];

    if (top.length === 0) {
      lines.push("Нет расходов за этот месяц.");
    } else {
      // Добавляет в отчёт строку с местом, названием и суммой категории.
      top.forEach(([category, amount], index) => {
        lines.push(
          (index + 1) + ". " + category +
          " — " + money(amount)
        );
      });
    }

    lines.push(
      "",
      "Предыдущий месяц: " + money(previousTotal),
      $("comparison-result").textContent
    );

    $("analytics-report").textContent = lines.join("\n");
    $("analytics-copy-status").textContent = "";
  }

  // Сворачивает или разворачивает финансовый отчёт.
  function toggleAnalyticsReport() {
    const button = $("analytics-report-toggle");
    const content = $("analytics-report-content");

    if (content.hidden) {
      content.hidden = false;
      button.textContent = "Свернуть";
      button.setAttribute("aria-expanded", "true");
    } else {
      content.hidden = true;
      button.textContent = "Развернуть";
      button.setAttribute("aria-expanded", "false");
    }
  }

  // Копирует текст отчёта в буфер обмена и показывает результат.
  async function copyAnalyticsReport() {
    const report = $("analytics-report").textContent;
    const status = $("analytics-copy-status");

    try {
      if (navigator.clipboard &&
          navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(report);
        status.textContent = "Отчёт скопирован!";
        return;
      }
    } catch (error) {
      // Пробуем альтернативный способ.
    }

    const field = document.createElement("textarea");
    field.value = report;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";

    document.body.appendChild(field);

    field.select();
    field.setSelectionRange(0, field.value.length);

    let copied = false;

    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    } finally {
      field.remove();
    }

    if (copied) {
      status.textContent = "Отчёт скопирован!";
    } else {
      status.textContent =
        "Не удалось скопировать автоматически. " +
        "Выделите текст отчёта и скопируйте вручную.";
    }
  }

  // Добавляет год в список выбора, соблюдая порядок и пропуская дубликаты.
  function addAnalyticsYear(year) {
    if (!Number.isInteger(year) || year < 1 || year > 9999) return;

    const select = $("analytics-year");
    let before = null;

    for (const option of select.options) {
      const optionYear = Number(option.value);
      if (optionYear === year) return;
      if (optionYear < year) {
        before = option;
        break;
      }
    }

    const option = document.createElement("option");
    option.value = String(year).padStart(4, "0");
    option.textContent = String(year);
    select.insertBefore(option, before);
  }

  // Обновляет аналитику для выбранных месяца и года.
  function renderAnalytics() {
    const selectedMonth = $("analytics-year").value + "-" + $("analytics-month").value;

    const selectedExpenses = expenses.filter(
      // Оставляет расходы за выбранный месяц.
      (expense) => expense.date.slice(0, 7) === selectedMonth
    );

    const total = selectedExpenses.reduce(
      // Прибавляет очередной расход к итогу за выбранный месяц.
      (sum, expense) => sum + expense.amount, 0
    );

    $("analytics-total").textContent = displayMoney(total);
    $("analytics-empty").hidden = selectedExpenses.length > 0;
    renderAnalyticsChart(selectedExpenses, total);
    renderAnalyticsTop(selectedExpenses, total);
    renderAnalyticsComparison(selectedMonth, total);
    renderAnalyticsReport(selectedMonth, selectedExpenses, total);
  }

  // Обновляет список расходов, итоги текущего месяца, бюджет и аналитику.
  function render() {
    const totals = Object.fromEntries(
      // Задаёт нулевую сумму для каждой категории.
      categories.map((category) => [category, 0])
    );

    let total = 0;
    const list = $("expense-list");
    list.replaceChildren();

    // Добавляет расход в список и учитывает его в итогах текущего месяца.
    expenses.forEach((expense) => {
      if (expense.date.slice(0, 7) === month()) {
        totals[expense.category] += expense.amount;
        total += expense.amount;
      }

      const row = document.createElement("div");
      row.className = "flex items-center justify-between gap-2 rounded-md3-medium bg-surface-container px-4 py-2 [@media(max-width:375px)]:flex-wrap";

      const info = document.createElement("div");
      info.className = "flex min-w-0 flex-col gap-2 wrap-anywhere text-body";
      info.appendChild(text("strong", expense.category));

      const details = [
        expense.date,
        expense.bank || "",
        expense.comment || ""
      ].filter(Boolean).join(" · ");

      info.appendChild(text("small", details, "text-label text-on-surface-variant"));

      const right = document.createElement("div");
      right.className = "flex min-w-0 flex-wrap items-center justify-end gap-2 [@media(max-width:375px)]:w-full [@media(max-width:375px)]:justify-between";
      right.appendChild(
        text("span", displayMoney(expense.amount), "text-body font-bold wrap-anywhere")
      );

      const button = document.createElement("button");
      button.type = "button";
      button.className = "min-h-11 min-w-11 cursor-pointer rounded-md3-small border-0 bg-error-container px-4 py-2 font-app text-body text-on-error-container hover:bg-error hover:text-on-error focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-error";
      button.textContent = "Удалить";

      // Удаляет расход после подтверждения и обновляет данные на экране.
      button.addEventListener("click", () => {
        if (!confirm("Удалить эту трату?")) return;

        const next = expenses.filter(
          // Оставляет расходы с идентификатором, отличным от удаляемого.
          (item) => item.id !== expense.id
        );

        if (!saveJSON(STORAGE_KEY, next)) {
          $("error").textContent = "Ошибка сохранения";
          return;
        }

        expenses = next;
        render();
      });

      right.appendChild(button);
      row.appendChild(info);
      row.appendChild(right);
      list.appendChild(row);
    });

    $("monthly-total").textContent = displayMoney(total);
    $("empty-message").hidden = expenses.length > 0;

    const totalsBox = $("category-totals");
    totalsBox.replaceChildren();

    // Добавляет строку с итоговой суммой категории за текущий месяц.
    categories.forEach((category) => {
      const row = document.createElement("p");
      row.className = "m-0 flex justify-between gap-2 rounded-md3-medium bg-surface-container px-4 py-2 text-body";
      row.appendChild(text("span", category));
      row.appendChild(text("strong", displayMoney(totals[category]), "text-right text-primary wrap-anywhere"));
      totalsBox.appendChild(row);
    });

    renderBudget(total);
    renderCategoryDetails(totals);
    renderAnalytics();
  }

  // Показывает число введённых символов и лимит поля «Комментарий».
  function updateCommentCounter() {
    $("comment-counter").textContent = expenseComment.value.length + " / " + expenseComment.maxLength;
  }

  const expenseAmount = $("amount");
  const expenseAmountError = $("amount-error");
  const expenseCategory = $("category");
  const expenseCategoryError = $("category-error");
  const expenseBankField = $("bank-field");
  const expenseBank = $("bank");
  const expenseBankError = $("bank-error");
  const expenseCustomBankField = $("custom-bank-field");
  const expenseCustomBank = $("custom-bank");
  const expenseCustomBankError = $("custom-bank-error");
  const expenseDate = $("date");
  const expenseDateError = $("date-error");
  const expenseComment = $("comment");
  const expenseCommentError = $("comment-error");

  // Обновляет счётчик и уже показанную ошибку комментария по мере ввода.
  expenseComment.addEventListener("input", () => {
    updateCommentCounter();
    if (expenseCommentError.textContent === "") return;
    showExpenseFieldError(
      expenseComment, expenseCommentError,
      checkExpenseComment(expenseComment.value, expenseComment.maxLength)
    );
  });
  updateCommentCounter();

  // Обновляет уже показанную ошибку по мере исправления названия банка.
  expenseCustomBank.addEventListener("input", () => {
    if (expenseCustomBankError.textContent === "") return;
    showExpenseFieldError(
      expenseCustomBank, expenseCustomBankError, checkExpenseCustomBank(expenseCustomBank.value)
    );
  });

  // Обновляет уже показанную ошибку по мере исправления суммы.
  expenseAmount.addEventListener("input", () => {
    if (expenseAmountError.textContent === "") return;

    const amount = checkExpenseAmount(expenseAmount.value);
    showExpenseFieldError(
      expenseAmount, expenseAmountError, typeof amount === "string" ? amount : ""
    );
  });

  // Обновляет уже показанную ошибку при изменении даты.
  expenseDate.addEventListener("input", () => {
    if (expenseDateError.textContent === "") return;
    showExpenseFieldError(expenseDate, expenseDateError, checkExpenseDate(expenseDate));
  });

  // Проверяет данные формы и сохраняет новый расход.
  $("expense-form").addEventListener("submit", (event) => {
    event.preventDefault();

    updateBankField();
    updateCommentCounter();

    const amount = checkExpenseAmount(expenseAmount.value);
    const category = expenseCategory.value;
    const bank = expenseBankField.hidden ? "" : expenseBank.value;
    const customBank = expenseCustomBankField.hidden ? "" : expenseCustomBank.value;
    const fields = [
      [expenseAmount, expenseAmountError, typeof amount === "string" ? amount : ""],
      [expenseCategory, expenseCategoryError, checkExpenseCategory(category)],
      [expenseBank, expenseBankError, expenseBankField.hidden ? "" : checkExpenseBank(bank)],
      [expenseCustomBank, expenseCustomBankError,
        expenseCustomBankField.hidden ? "" : checkExpenseCustomBank(customBank)],
      [expenseDate, expenseDateError, checkExpenseDate(expenseDate)],
      [expenseComment, expenseCommentError, checkExpenseComment(expenseComment.value, expenseComment.maxLength)]
    ];

    $("error").textContent = "";
    let firstInvalidField = null;
    for (const [field, errorElement, message] of fields) {
      showExpenseFieldError(field, errorElement, message);
      if (message !== "" && firstInvalidField === null) {
        firstInvalidField = field;
      }
    }

    if (firstInvalidField !== null) {
      firstInvalidField.focus();
      return;
    }

    const next = [{
      id: Date.now() + "-" + Math.random(),
      amount,
      category,
      date: expenseDate.value,
      comment: expenseComment.value.trim(),
      bank: bank === otherBank ? customBank.trim() : bank
    }, ...expenses];

    if (!saveJSON(STORAGE_KEY, next)) {
      $("error").textContent = "Не удалось сохранить расход";
      return;
    }

    expenses = next;
    addAnalyticsYear(Number(expenseDate.value.slice(0, 4)));
    expenseAmount.value = "";
    expenseComment.value = "";
    updateCommentCounter();
    render();
  });

  // Проверяет сумму и сохраняет бюджет текущего месяца.
  $("budget-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const amount = parseAmount($("budget-input").value);

    if (amount === null) {
      $("budget-error").textContent =
        "Введите положительный бюджет";
      return;
    }

    const next = { ...budgets, [month()]: amount };

    if (!saveJSON(BUDGET_KEY, next)) {
      $("budget-error").textContent = "Ошибка сохранения";
      return;
    }

    budgets = next;
    $("budget-input").value = String(amount);
    $("budget-error").textContent = "";
    render();
  });

  // Проверяет и сохраняет введённые лимиты текущего месяца.
  $("category-limit-form").addEventListener("submit", (event) => {
    event.preventDefault();

    const current = limits[month()] || {};
    const nextMonth = { ...current };

    for (const input of document.querySelectorAll(
      "#category-limit-fields input"
    )) {
      const raw = input.value.trim();

      if (!raw) continue;

      const amount = parseAmount(raw);
      if (amount === null) {
        $("category-limit-error").textContent =
          "Лимит должен быть положительным целым числом";
        return;
      }

      nextMonth[input.dataset.category] = amount;
    }

    const next = { ...limits, [month()]: nextMonth };

    if (!saveJSON(LIMIT_KEY, next)) {
      $("category-limit-error").textContent =
        "Ошибка сохранения лимитов";
      return;
    }

    limits = next;
    $("category-limit-error").textContent = "";
    renderLimitFields();
    render();
  });

  // Обновляет видимость банковских полей и уже показанную ошибку категории.
  expenseCategory.addEventListener("change", () => {
    updateBankField();
    if (expenseCategoryError.textContent === "") return;
    showExpenseFieldError(
      expenseCategory, expenseCategoryError, checkExpenseCategory(expenseCategory.value)
    );
  });
  // Обновляет видимость названия банка и уже показанную ошибку выбора банка.
  expenseBank.addEventListener("change", () => {
    updateBankField();
    if (expenseBankError.textContent === "") return;
    showExpenseFieldError(expenseBank, expenseBankError, checkExpenseBank(expenseBank.value));
  });

  const loadedExpenses = readJSON(STORAGE_KEY, []);
  expenses = Array.isArray(loadedExpenses)
    // Оставляет сохранённые записи с корректной суммой, строкой даты и известной категорией.
    ? loadedExpenses.filter((item) =>
        item &&
        Number.isSafeInteger(item.amount) &&
        item.amount > 0 &&
        typeof item.date === "string" &&
        categories.includes(item.category)
      )
    : [];

  const loadedBudgets = readJSON(BUDGET_KEY, {});
  budgets = loadedBudgets && typeof loadedBudgets === "object"
    && !Array.isArray(loadedBudgets)
    ? loadedBudgets : {};
  const savedBudget = budgets[month()];
  if (Number.isSafeInteger(savedBudget) && savedBudget > 0) {
    $("budget-input").value = String(savedBudget);
  }

  const loadedLimits = readJSON(LIMIT_KEY, {});
  limits = loadedLimits && typeof loadedLimits === "object"
    && !Array.isArray(loadedLimits)
    ? loadedLimits : {};

  const currentYear = new Date().getFullYear();

  const savedYears = expenses
    // Извлекает год из даты сохранённого расхода.
    .map(expense => Number(expense.date.slice(0, 4)));

  const years = new Set(savedYears);

  for (let year = currentYear - 10;
       year <= currentYear + 5; year++) {
    years.add(year);
  }

  // Сравнивает годы для сортировки от раннего к позднему.
  [...years].sort((a, b) => a - b).forEach(addAnalyticsYear);

  $("analytics-year").value = String(currentYear);
  $("analytics-month").value = today().slice(5, 7);

  $("analytics-year").addEventListener(
    "change", renderAnalytics
  );
  $("analytics-month").addEventListener("change", renderAnalytics);
  $("analytics-report-toggle").addEventListener("click", toggleAnalyticsReport);
  $("analytics-copy-button").addEventListener(
    "click", copyAnalyticsReport
  );
  $("next-tip-button").addEventListener("click", showNextTip);

  $("date").value = today();
  updateBankField();
  renderLimitFields();
  render();
  showGreeting();
})();
