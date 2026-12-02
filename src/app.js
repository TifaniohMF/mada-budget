const STORAGE_KEY = "madabudget.transactions.v1";
const form = document.querySelector("#transaction-form");
const list = document.querySelector("#transaction-list");
const filter = document.querySelector("#filter-type");
const message = document.querySelector("#form-message");
const dateInput = document.querySelector("#date");

dateInput.value = new Date().toISOString().slice(0, 10);

function loadTransactions() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter(isValidTransaction) : [];
  } catch {
    return [];
  }
}
function isValidTransaction(item) {
  return item && typeof item.id === "string" &&
    typeof item.description === "string" &&
    Number.isSafeInteger(item.amount) && item.amount > 0 &&
    ["income", "expense"].includes(item.type) &&
    typeof item.category === "string" && typeof item.date === "string";
}
let transactions = loadTransactions();

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}
function formatMoney(amount) {
  return new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 0}).format(amount) + " Ar";
}
function render() {
  const income = transactions.filter(t => t.type === "income").reduce((s,t) => s+t.amount, 0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((s,t) => s+t.amount, 0);
  document.querySelector("#income").textContent = formatMoney(income);
  document.querySelector("#expenses").textContent = formatMoney(expenses);
  document.querySelector("#balance").textContent = formatMoney(income-expenses);
  const visible = transactions.filter(t => filter.value === "all" || t.type === filter.value)
    .sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  list.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Aucune transaction pour ce filtre.";
    list.append(empty);
    return;
  }
  for (const t of visible) {
    const li = document.createElement("li");
    li.className = "transaction";
    const info = document.createElement("div");
    const title = document.createElement("div");
    title.className = "transaction-title";
    title.textContent = t.description;
    const meta = document.createElement("div");
    meta.className = "transaction-meta";
    meta.textContent = `${t.category} · ${t.date}`;
    info.append(title, meta);
    const amount = document.createElement("span");
    amount.className = `amount ${t.type}`;
    amount.textContent = `${t.type === "income" ? "+" : "−"} ${formatMoney(t.amount)}`;
    li.append(info, amount);
    list.append(li);
  }
}
form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const amount = Number(data.get("amount"));
  const description = String(data.get("description")).trim();
  if (!description || !Number.isSafeInteger(amount) || amount <= 0) {
    message.textContent = "Vérifie la description et saisis un montant entier positif.";
    return;
  }
  transactions.push({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    description, amount, type: String(data.get("type")),
    category: String(data.get("category")), date: String(data.get("date"))
  });
  save(); render(); form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  message.textContent = "Transaction enregistrée sur cet appareil.";
});
filter.addEventListener("change", render);
document.querySelector("#export").addEventListener("click", () => {
  const rows = [["date","description","type","categorie","montant_Ar"],
    ...transactions.map(t => [t.date,t.description,t.type,t.category,t.amount])];
  const csv = "\uFEFF" + rows.map(row => row.map(v => `"${String(v).replaceAll('"','""')}"`).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8"}));
  const a = document.createElement("a"); a.href = url; a.download = "madabudget-transactions.csv"; a.click();
  URL.revokeObjectURL(url);
});
document.querySelector("#clear").addEventListener("click", () => {
  if (!confirm("Effacer définitivement toutes les transactions de cet appareil ?")) return;
  transactions = []; save(); render(); message.textContent = "Toutes les données ont été effacées.";
});
render();
