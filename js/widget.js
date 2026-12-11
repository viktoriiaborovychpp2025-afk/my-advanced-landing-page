(() => {
  const form = document.querySelector("#pause-planner form");
  const minutesInput = document.getElementById("pause-minutes");
  const focusSelect = document.getElementById("pause-focus");
  const breathingCheckbox = document.getElementById("pause-breathing");
  const audioCheckbox = document.getElementById("pause-audio");
  const reflectionCheckbox = document.getElementById("pause-reflection");
  const totalOutput = document.getElementById("pause-total");
  const summary = document.querySelector("#pause-summary p:last-child");
  const errors = document.getElementById("pause-errors");
  const saveButton = document.getElementById("pause-save-json");

  if (
    !(form instanceof HTMLFormElement)
    || !(minutesInput instanceof HTMLInputElement)
    || !(focusSelect instanceof HTMLSelectElement)
    || !(breathingCheckbox instanceof HTMLInputElement)
    || !(audioCheckbox instanceof HTMLInputElement)
    || !(reflectionCheckbox instanceof HTMLInputElement)
    || !(totalOutput instanceof HTMLOutputElement)
    || !(summary instanceof HTMLElement)
    || !(errors instanceof HTMLElement)
    || !(saveButton instanceof HTMLButtonElement)
  ) {
    console.error("Не вдалося ініціалізувати планувальник паузи: перевірте розмітку.");
    return;
  }

  const baseTime = 0;
  const minAvailableTime = 1;
  const maxAvailableTime = 1440;
  const focusHints = {
    anxiety: "Підказка: спробуйте сповільнити дихання та зосередитися на теперішньому моменті.",
    stress: "Підказка: дозвольте собі коротку паузу без необхідності щось вирішувати.",
    fatigue: "Підказка: оберіть м’який темп і дайте собі час на відпочинок.",
    sadness: "Підказка: поставтеся до себе з добротою та оберіть комфортну практику.",
  };
  let hasEditedMinutes = false;
  let hasAttemptedSubmit = false;

  function getAvailableTimeError(value) {
    if (minutesInput.validity.badInput || !Number.isFinite(value)) {
      return "Введіть коректне число хвилин.";
    }
    if (!Number.isInteger(value)) {
      return "Введіть ціле число хвилин.";
    }
    if (value < minAvailableTime) {
      return `Мінімальний доступний час — ${minAvailableTime} хв.`;
    }
    if (value > maxAvailableTime) {
      return `Максимальний доступний час — ${maxAvailableTime} хв.`;
    }
    return "";
  }

  function updatePlanner() {
    const total = baseTime
      + (breathingCheckbox.checked ? 4 : 0)
      + (audioCheckbox.checked ? 10 : 0)
      + (reflectionCheckbox.checked ? 3 : 0);

    totalOutput.textContent = String(total);

    const minutesText = minutesInput.value.trim();
    const availableTime = minutesInput.valueAsNumber;
    const isEmpty = minutesText === "" && !minutesInput.validity.badInput;
    const timeError = isEmpty
      ? (hasEditedMinutes || hasAttemptedSubmit ? "Вкажіть доступний час у хвилинах." : "")
      : getAvailableTimeError(availableTime);
    const focusError = hasAttemptedSubmit && !focusSelect.value
      ? "Оберіть емоційний фокус."
      : "";

    if (timeError) {
      minutesInput.setAttribute("aria-invalid", "true");
    } else if (isEmpty) {
      minutesInput.removeAttribute("aria-invalid");
    } else {
      minutesInput.setAttribute("aria-invalid", "false");
    }

    if (focusError) {
      focusSelect.setAttribute("aria-invalid", "true");
    } else if (focusSelect.value) {
      focusSelect.setAttribute("aria-invalid", "false");
    } else {
      focusSelect.removeAttribute("aria-invalid");
    }

    errors.textContent = [timeError, focusError].filter(Boolean).join(" ");

    const focusHint = focusHints[focusSelect.value] || "";
    let balanceMessage = "Вкажіть доступний час, щоб побачити баланс паузи.";

    if (!isEmpty && !timeError) {
      const balance = availableTime - total;
      if (balance > 0) {
        balanceMessage = `Залишилося ${balance} хв.`;
      } else if (balance === 0) {
        balanceMessage = "Пауза точно вкладається в доступний час.";
      } else {
        balanceMessage = `Пауза перевищує доступний час на ${Math.abs(balance)} хв.`;
      }
    } else if (timeError && !isEmpty) {
      balanceMessage = "Виправте доступний час, щоб побачити баланс паузи.";
    }

    summary.textContent = [balanceMessage, focusHint].filter(Boolean).join(" ");
  }

  function handleFormChange(event) {
    if (event.target === minutesInput) {
      hasEditedMinutes = true;
    }
    updatePlanner();
  }

  form.addEventListener("input", handleFormChange);
  form.addEventListener("change", handleFormChange);
  form.addEventListener("invalid", () => {
    hasAttemptedSubmit = true;
    updatePlanner();
  }, true);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    hasAttemptedSubmit = true;
    updatePlanner();
  });

  saveButton.addEventListener("click", () => {
    hasAttemptedSubmit = true;
    updatePlanner();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const data = {
      availableMinutes: minutesInput.valueAsNumber,
      focus: focusSelect.value,
      practices: [breathingCheckbox, audioCheckbox, reflectionCheckbox]
        .filter((checkbox) => checkbox.checked)
        .map((checkbox) => checkbox.value),
      totalMinutes: Number(totalOutput.value),
      balance: summary.textContent.trim(),
      createdAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const downloadLink = document.createElement("a");

    downloadLink.href = url;
    downloadLink.download = "pause-plan.json";
    document.body.append(downloadLink);

    try {
      downloadLink.click();
    } finally {
      downloadLink.remove();
      URL.revokeObjectURL(url);
    }
  });

  updatePlanner();
})();
