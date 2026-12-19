/* NEXUS AI - calculadora.js
 * Calculadora de tokens y costos para presupuestar llamadas a modelos.
 */

const $ = (id) => document.getElementById(id);
const MILLION = 1_000_000;
const BUDGET = 25;
const INPUT_LIMIT = 272_000;
const OUTPUT_LIMIT = 128_000;
const LANGUAGE_FACTOR = { es: 1.15, neutral: 1, en: 1 };

// Catálogo compartido con el chat (data/models.js): fuente única de modelos,
// tarifas de referencia, ventanas y rendimiento.
function getCatalog() {
  const catalog = window.NEXUS_CATALOG;
  return catalog && typeof catalog === "object" && catalog.providers ? catalog.providers : {};
}

function findModel(providerId, modelId) {
  const provider = getCatalog()[providerId];
  if (!Array.isArray(provider?.models)) return null;
  return provider.models.find((model) => model.id === modelId) || null;
}

const tokenFormat = new Intl.NumberFormat("es-CO");
const decimalFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const rateFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });
const callMoneyFormat = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 8,
});
const scenarioMoneyFormat = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 5,
});
const dailyMoneyFormat = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 10,
});

function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = value;
}

function setWidth(id, percentage) {
  const element = $(id);
  if (element) element.style.width = `${Math.max(0, Math.min(100, percentage))}%`;
}

function setError(field, message) {
  const error = $(`${field.id}-error`);
  field.setAttribute("aria-invalid", String(Boolean(message)));
  if (error) {
    error.textContent = message;
    error.classList.toggle("hidden", !message);
  }
}

function readNumber(field, { min = 0, max = Number.MAX_SAFE_INTEGER, integer = false } = {}) {
  const text = field.value.trim();
  const value = text === "" ? NaN : Number(text);
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    return null;
  }
  return value;
}

function estimateTokens(text) {
  const base = Math.ceil(String(text || "").length / 4);
  const factor = LANGUAGE_FACTOR[$("sel-language").value] || 1;
  return Math.ceil(base * factor);
}

function formatTokens(value) {
  return tokenFormat.format(Math.round(value));
}

function formatMoney(value, formatter = callMoneyFormat) {
  return `USD ${formatter.format(value)}`;
}

function readTokenCounts() {
  let input;
  let output;
  let inputParts = null;
  const textMode = $("sel-count-mode").value === "text";
  $("manual-count").classList.toggle("hidden", textMode);
  $("text-count").classList.toggle("hidden", !textMode);
  $("manual-breakdown").classList.toggle("hidden", textMode);
  $("text-breakdown").classList.toggle("hidden", !textMode);
  $("legend-manual").classList.toggle("hidden", textMode);
  $("legend-text").classList.toggle("hidden", !textMode);

  if (textMode) {
    inputParts = {
      system: estimateTokens($("txt-system").value),
      history: estimateTokens($("txt-history").value),
      docs: estimateTokens($("txt-docs").value),
      question: estimateTokens($("txt-question").value),
    };
    input = inputParts.system + inputParts.history + inputParts.docs + inputParts.question;
    output = readNumber($("num-output"), { max: OUTPUT_LIMIT, integer: true });
    setText("out-system", formatTokens(inputParts.system));
    setText("out-history", formatTokens(inputParts.history));
    setText("out-docs", formatTokens(inputParts.docs));
    setText("out-question", formatTokens(inputParts.question));
    setText("out-input", formatTokens(input));
    setText("out-output", output === null ? "—" : formatTokens(output));
    setText("out-total", output === null ? "—" : formatTokens(input + output));
    setError($("num-output"), output === null ? `Ingresa un número entero entre 0 y ${formatTokens(OUTPUT_LIMIT)}.` : "");
  } else {
    setError($("num-output"), "");
    input = readNumber($("num-input-tokens"), { max: INPUT_LIMIT, integer: true });
    output = readNumber($("num-output-tokens"), { max: OUTPUT_LIMIT, integer: true });
    setText("out-input-manual", input === null ? "—" : formatTokens(input));
    setText("out-output-manual", output === null ? "—" : formatTokens(output));
    setText("out-total-manual", input === null || output === null ? "—" : formatTokens(input + output));

    const errors = [];
    if (input === null) {
      errors.push(`Entrada: ingresa un entero entre 0 y ${formatTokens(INPUT_LIMIT)}.`);
    }
    if (output === null) {
      errors.push(`Salida: ingresa un entero entre 0 y ${formatTokens(OUTPUT_LIMIT)}.`);
    }
    const countError = $("count-error");
    countError.textContent = errors.join(" ");
    countError.classList.toggle("hidden", errors.length === 0);
    $("num-input-tokens").setAttribute("aria-invalid", String(input === null));
    $("num-output-tokens").setAttribute("aria-invalid", String(output === null));
  }

  const textInputIds = ["txt-system", "txt-history", "txt-docs", "txt-question"];
  const inputTooLong = textMode && input > INPUT_LIMIT;
  textInputIds.forEach((id) => $(id).setAttribute("aria-invalid", String(inputTooLong)));
  const valid = input !== null && output !== null && input <= INPUT_LIMIT;
  if (inputTooLong) {
    const countError = $("count-error");
    countError.textContent = `La entrada estimada supera el máximo de ${formatTokens(INPUT_LIMIT)} tokens. Reduce el texto.`;
    countError.classList.remove("hidden");
  } else if (textMode) {
    $("count-error").textContent = "";
    $("count-error").classList.add("hidden");
  } else {
    textInputIds.forEach((id) => $(id).setAttribute("aria-invalid", "false"));
  }

  return { input, output, inputParts, valid: valid && (!textMode || input <= INPUT_LIMIT) };
}

function fillSelect(select, entries) {
  select.replaceChildren(...entries.map((entry) => {
    const option = document.createElement("option");
    option.value = entry.value;
    option.textContent = entry.label;
    return option;
  }));
}

function renderProviderOptions() {
  const select = $("sel-provider");
  const catalog = getCatalog();
  const ids = Object.keys(catalog);
  if (!ids.length) {
    fillSelect(select, [{ value: "", label: "Catálogo no disponible (falta data/models.js)" }]);
    fillSelect($("sel-model"), [{ value: "", label: "—" }]);
    return;
  }
  fillSelect(select, ids.map((id) => ({ value: id, label: catalog[id].name })));
}

function renderModelOptions(providerId = $("sel-provider").value) {
  const provider = getCatalog()[providerId];
  const entries = (Array.isArray(provider?.models) ? provider.models : [])
    .map((model) => ({ value: model.id, label: `${model.label} — ${model.note}` }));
  entries.push({ value: "__custom__", label: "Personalizado — tarifas a mano" });
  fillSelect($("sel-model"), entries);
  const preferred = provider?.defaultModel || entries[0].value;
  $("sel-model").value = entries.some((entry) => entry.value === preferred) ? preferred : entries[0].value;
}

// Ajusta ventana, techo de salida y rendimiento a los valores del modelo elegido.
function applyModelDefaults() {
  const model = findModel($("sel-provider").value, $("sel-model").value);
  if (!model) return;
  $("num-context").value = String(model.context);
  $("num-max-output").value = String(model.maxOutput);
  $("num-tps").value = String(model.tps);
}

// Actualiza el enlace de referencia al proveedor seleccionado.
function updateProviderDocs(providerId = $("sel-provider").value) {
  const docs = getCatalog()[providerId]?.docs;
  if (docs) $("provider-docs-link").href = docs;
}

function readModel() {
  const providerId = $("sel-provider").value;
  const modelId = $("sel-model").value;
  const custom = modelId === "__custom__";
  $("custom-prices").classList.toggle("hidden", !custom);

  if (!custom) {
    setError($("num-price-in"), "");
    setError($("num-price-out"), "");
    const provider = getCatalog()[providerId];
    const model = findModel(providerId, modelId);
    if (!model) return { name: "Sin modelo", providerName: "", input: null, output: null, key: "custom" };
    return { name: model.label, providerName: provider.name, input: model.input, output: model.output, key: model.id };
  }

  const input = readNumber($("num-price-in"), { max: 1000 });
  const output = readNumber($("num-price-out"), { max: 1000 });
  setError($("num-price-in"), input === null ? "Ingresa una tarifa entre 0 y 1.000 USD por millón." : "");
  setError($("num-price-out"), output === null ? "Ingresa una tarifa entre 0 y 1.000 USD por millón." : "");
  return { name: "Personalizado", providerName: "Tarifas a mano", input, output, key: "custom" };
}

function renderWindow(input, output, inputParts) {
  const contextValue = readNumber($("num-context"), { min: 1, max: 100_000_000, integer: true });
  const maxOutputValue = readNumber($("num-max-output"), { max: 100_000_000, integer: true });
  setError($("num-context"), contextValue === null ? "Ingresa un entero entre 1 y 100.000.000." : "");
  setError($("num-max-output"), maxOutputValue === null ? "Ingresa un entero entre 0 y 100.000.000." : "");
  const context = contextValue ?? 1;
  const maxOutput = maxOutputValue ?? 0;
  const total = input + output;
  const worst = input + maxOutput;
  const scale = Math.min(1, context / Math.max(total, 1));
  const width = (tokens) => (tokens / context) * scale * 100;
  const badge = $("fit-badge");
  const detail = $("fit-detail");
  const isOver = total > context;
  const isTight = !isOver && worst > context;

  setText("out-context-label", `${formatTokens(total)} / ${formatTokens(context)}`);
  setWidth("bar-system", inputParts ? width(inputParts.system) : 0);
  setWidth("bar-history", inputParts ? width(inputParts.history) : 0);
  setWidth("bar-docs", inputParts ? width(inputParts.docs) : 0);
  setWidth("bar-question", inputParts ? width(inputParts.question) : 0);
  setWidth("bar-output", width(output));
  setWidth("bar-free", Math.max(0, 100 - width(total)));

  badge.className = `badge${isOver ? " bad" : isTight ? " warn" : ""}`;
  badge.textContent = isOver ? "NO CABE" : isTight ? "CABE JUSTO" : "CABE CON RESERVA";
  detail.className = `fit-detail${isOver ? " bad" : isTight ? " warn" : ""}`;
  if (isOver) {
    detail.textContent = `La llamada ocupa ${formatTokens(total)} tokens y supera la ventana de ${formatTokens(context)}. Reduce la entrada o la respuesta.`;
  } else if (isTight) {
    detail.textContent = `La llamada cabe (${formatTokens(total)} de ${formatTokens(context)}), pero con el máximo de salida el peor caso sería ${formatTokens(worst)}.`;
  } else {
    detail.textContent = `Quedan ${formatTokens(context - total)} tokens libres; incluso reservando ${formatTokens(maxOutput)} para la respuesta.`;
  }
  return { total, context, maxOutput, worst, isOver, isTight };
}

function renderDaily(input, output, costPerCall) {
  const users = readNumber($("num-users"), { max: 100_000_000, integer: true });
  const average = readNumber($("num-queries-user"), { max: 1_000_000 });
  setError($("num-users"), users === null ? "Ingresa un entero entre 0 y 100.000.000." : "");
  setError($("num-queries-user"), average === null ? "Ingresa un promedio entre 0 y 1.000.000." : "");

  const valid = users !== null && average !== null;
  if (!valid) {
    setText("daily-calls", "Completa los datos de uso diario para ver esta proyección.");
    setText("daily-input", "—");
    setText("daily-output", "—");
    setText("daily-cost", "—");
    return;
  }

  const calls = users * average;
  setText("daily-calls", `${formatTokens(users)} usuarios × ${decimalFormat.format(average)} consultas = ${decimalFormat.format(calls)} llamadas al día`);
  setText("daily-input", decimalFormat.format(input * calls));
  setText("daily-output", decimalFormat.format(output * calls));
  setText("daily-cost", formatMoney(costPerCall * calls, dailyMoneyFormat));
}

function renderScenarios(costPerCall) {
  [100, 1000, 10000].forEach((volume) => {
    const cost = costPerCall * volume;
    setText(`scenario-${volume}`, scenarioMoneyFormat.format(cost));
    const status = $(`status-${volume}`);
    const within = cost <= BUDGET;
    status.textContent = within ? "Dentro del tope" : "Supera el tope";
    status.className = `budget-state${within ? " within" : " over"}`;
  });
}

function temperatureLabel(value) {
  if (value < 0.4) return "casi determinista";
  if (value < 1) return "respuestas parecidas";
  if (value < 1.5) return "variedad moderada";
  return "mucha variedad";
}

function buildAdvice({ input, output, total, context, maxOutput, temperature, history, streaming, modelKey, free }) {
  const advice = [];
  if (total > context) {
    advice.push({ text: "La llamada supera la ventana de contexto. Recorta el historial, resume lo antiguo y envía solo el fragmento relevante.", good: false });
  } else if (input + maxOutput > context) {
    advice.push({ text: "El máximo de salida podría superar la ventana. Baja el techo o reduce la entrada.", good: false });
  } else {
    advice.push({ text: `La llamada cabe en la ventana con ${formatTokens(context - total)} tokens disponibles.`, good: true });
  }
  if (output > maxOutput) {
    advice.push({ text: "La salida estimada supera el máximo configurado y podría quedar cortada.", good: false });
  }
  if (input > 0 && history / input > 0.35) {
    advice.push({ text: "El historial ocupa más del 35% de la entrada y crece en cada turno. Conserva solo los mensajes recientes.", good: false });
  }
  if (maxOutput / context > 0.25) {
    advice.push({ text: "El techo de salida reserva una parte grande de la ventana; bájalo si no necesitas respuestas largas.", good: false });
  }
  if (temperature >= 1.2) {
    advice.push({ text: "La temperatura alta aumenta la variedad, pero no cambia el precio por token.", good: false });
  }
  if (free) {
    advice.push({ text: "Modelo gratuito: el costo estimado es USD 0, pero aplican los límites de uso y la disponibilidad del proveedor.", good: true });
  } else if (modelKey === "custom") {
    advice.push({ text: "Usas tarifas escritas a mano: confírmalas en el panel del proveedor antes de comparar con otros modelos.", good: false });
  }
  if (!streaming) {
    advice.push({ text: "El streaming no cambia el costo ni el total, pero permite empezar a leer antes de que termine la respuesta.", good: false });
  }
  if ($("txt-system").value.trim() === "" && $("sel-count-mode").value === "text") {
    advice.push({ text: "Las instrucciones del sistema también cuentan como tokens; inclúyelas en el texto estimado.", good: false });
  }
  return advice.slice(0, 8);
}

function render() {
  const counts = readTokenCounts();
  const model = readModel();
  setText("result-model", model.providerName ? `${model.providerName} · ${model.name}` : model.name);

  if (!counts.valid || model.input === null || model.output === null) {
    setText("cost-per", "—");
    setText("input-cost", "Entrada USD —");
    setText("output-cost", "Salida USD —");
    setText("calculation", "Corrige los conteos o las tarifas para calcular.");
    setWidth("input-bar", 0);
    setWidth("output-bar", 0);
    setText("daily-calls", "Completa los conteos y las tarifas para ver esta proyección.");
    setText("daily-input", "—");
    setText("daily-output", "—");
    setText("daily-cost", "—");
    [100, 1000, 10000].forEach((volume) => {
      setText(`scenario-${volume}`, "—");
      const status = $(`status-${volume}`);
      status.textContent = "Sin datos";
      status.className = "budget-state";
    });
    return;
  }

  const input = counts.input;
  const output = counts.output;
  const inputCost = (input * model.input) / MILLION;
  const outputCost = (output * model.output) / MILLION;
  const costPerCall = inputCost + outputCost;
  const inputShare = costPerCall > 0 ? (inputCost / costPerCall) * 100 : 0;
  setText("cost-per", formatMoney(costPerCall, callMoneyFormat));
  setText("input-cost", `Entrada ${formatMoney(inputCost, callMoneyFormat)}`);
  setText("output-cost", `Salida ${formatMoney(outputCost, callMoneyFormat)}`);
  setText(
    "calculation",
    `(${formatTokens(input)} × ${rateFormat.format(model.input)} + ${formatTokens(output)} × ${rateFormat.format(model.output)}) ÷ 1.000.000`,
  );
  setWidth("input-bar", inputShare);
  setWidth("output-bar", costPerCall > 0 ? 100 - inputShare : 0);

  const window = renderWindow(input, output, counts.inputParts);
  renderDaily(input, output, costPerCall);
  renderScenarios(costPerCall);

  const tpsValue = readNumber($("num-tps"), { min: 1, max: 100_000, integer: true });
  const firstValue = readNumber($("num-first-token"), { max: 600 });
  setError($("num-tps"), tpsValue === null ? "Ingresa un entero entre 1 y 100.000." : "");
  setError($("num-first-token"), firstValue === null ? "Ingresa un valor entre 0 y 600 segundos." : "");
  const tps = tpsValue ?? 1;
  const first = firstValue ?? 0;
  const totalLatency = first + output / tps;
  const streaming = $("chk-streaming").checked;
  setText("lat-first", `${first.toFixed(1)} s`);
  setText("lat-total", `${totalLatency.toFixed(1)} s`);
  setText("lat-stream", streaming
    ? `Empiezas a leer en ${first.toFixed(1)} s (total ${totalLatency.toFixed(1)} s)`
    : `Podrías empezar a leer en ${first.toFixed(1)} s (streaming desactivado)`);
  setText("lat-nostream", `Esperas ${totalLatency.toFixed(1)} s antes de ver nada`);
  setText("lat-note", `Rendimiento: ${formatTokens(tps)} tokens/s. La latencia crece con los tokens de salida; el streaming no cambia el total ni el costo.`);

  const temperature = readNumber($("rng-temperature"), { max: 2 }) ?? 0;
  setText("out-temperature", `${decimalFormat.format(temperature)} — ${temperatureLabel(temperature)}`);
  $("advice-list").replaceChildren(...buildAdvice({
    input,
    output,
    total: window.total,
    context: window.context,
    maxOutput: window.maxOutput,
    temperature,
    history: counts.inputParts?.history ?? 0,
    streaming,
    modelKey: model.key,
    free: model.input === 0 && model.output === 0,
  }).map((item) => {
    const element = document.createElement("li");
    element.className = item.good ? "good" : "";
    element.textContent = item.text;
    return element;
  }));
}

function loadExample() {
  $("sel-count-mode").value = "manual";
  $("num-input-tokens").value = "800";
  $("num-output-tokens").value = "300";
  render();
}

function resetCalculator() {
  document.querySelectorAll(".calc-main input, .calc-main select, .calc-main textarea").forEach((field) => {
    if (field.type === "radio" || field.type === "checkbox") {
      field.checked = field.defaultChecked;
    } else if (field.tagName === "SELECT") {
      field.value = [...field.options].find((option) => option.defaultSelected)?.value ?? field.options[0]?.value;
    } else {
      field.value = field.defaultValue;
    }
  });
  renderProviderOptions();
  renderModelOptions();
  applyModelDefaults();
  updateProviderDocs();
  render();
}

// Los cambios de proveedor/modelo se aplican antes del render genérico:
// así la ventana, el techo de salida y el rendimiento quedan listos al recalcular.
$("sel-provider").addEventListener("change", () => {
  renderModelOptions();
  applyModelDefaults();
  updateProviderDocs();
});
$("sel-model").addEventListener("change", applyModelDefaults);

document.querySelectorAll(".calc-main input, .calc-main textarea, .calc-main select").forEach((field) => {
  field.addEventListener("input", render);
  field.addEventListener("change", render);
});
$("btn-estimate").addEventListener("click", () => {
  $("num-output").value = String(estimateTokens($("txt-answer").value));
  render();
});
$("btn-example").addEventListener("click", loadExample);
$("btn-reset").addEventListener("click", resetCalculator);
renderProviderOptions();
renderModelOptions();
applyModelDefaults();
updateProviderDocs();
render();
