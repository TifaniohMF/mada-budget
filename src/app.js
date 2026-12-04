import { isValidTransaction, isValidBudget, calculateBudgetStatus, summarizeMonth, summarizeExpensesByCategory, compareMonths, validateBackup, parseCSV } from "./domain.js";

const TRANSACTION_KEY = "madabudget.transactions.v1";
const BUDGET_KEY = "madabudget.budgets.v1";
const transactionForm = document.querySelector("#transaction-form");
const budgetForm = document.querySelector("#budget-form");
const transactionList = document.querySelector("#transaction-list");
const budgetList = document.querySelector("#budget-list");
const filter = document.querySelector("#filter-type");
const transactionMessage = document.querySelector("#form-message");
const budgetMessage = document.querySelector("#budget-message");
const dateInput = document.querySelector("#date");
const budgetMonthInput = document.querySelector("#budget-month");
const analysisMonthInput = document.querySelector("#analysis-month");

function localDateString(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function localMonthString() { return localDateString().slice(0, 7); }
dateInput.value = localDateString();
budgetMonthInput.value = localMonthString();
analysisMonthInput.value = localMonthString();

function loadArray(key, validator) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value) ? value.filter(validator) : [];
  } catch { return []; }
}
let transactions = loadArray(TRANSACTION_KEY, isValidTransaction);
let budgets = loadArray(BUDGET_KEY, isValidBudget);

function persist() {
  const oldTransactions = localStorage.getItem(TRANSACTION_KEY);
  const oldBudgets = localStorage.getItem(BUDGET_KEY);
  try {
    localStorage.setItem(TRANSACTION_KEY, JSON.stringify(transactions));
    localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
    return true;
  } catch {
    // Tente de restaurer les deux anciennes valeurs si une écriture échoue.
    try {
      if (oldTransactions === null) localStorage.removeItem(TRANSACTION_KEY);
      else localStorage.setItem(TRANSACTION_KEY, oldTransactions);
      if (oldBudgets === null) localStorage.removeItem(BUDGET_KEY);
      else localStorage.setItem(BUDGET_KEY, oldBudgets);
    } catch { /* Le navigateur peut refuser toute écriture, même la restauration. */ }
    transactionMessage.textContent = "Stockage impossible : exporte tes données et vérifie l'espace disponible.";
    budgetMessage.textContent = "Stockage impossible : vérifie l'espace disponible du navigateur.";
    return false;
  }
}
function makeId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function formatMoney(amount) {
  return new Intl.NumberFormat("fr-FR", {maximumFractionDigits: 0}).format(amount) + " Ar";
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function renderSummary() {
  const income = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const expenses = transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  document.querySelector("#income").textContent = formatMoney(income);
  document.querySelector("#expenses").textContent = formatMoney(expenses);
  document.querySelector("#balance").textContent = formatMoney(income - expenses);
}
function renderTransactions() {
  const visible = transactions.filter(t => filter.value === "all" || t.type === filter.value)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  transactionList.replaceChildren();
  if (!visible.length) {
    transactionList.append(el("li", "empty", "Aucune transaction pour ce filtre."));
    return;
  }
  for (const t of visible) {
    const item = el("li", "transaction");
    const info = el("div");
    info.append(el("div", "transaction-title", t.description),
      el("div", "transaction-meta", `${t.category} · ${t.date}`));
    item.append(info, el("span", `amount ${t.type}`, `${t.type === "income" ? "+" : "−"} ${formatMoney(t.amount)}`));
    transactionList.append(item);
  }
}
function renderBudgets() {
  const month = budgetMonthInput.value;
  const visible = budgets.filter(b => b.month === month).sort((a, b) => a.category.localeCompare(b.category, "fr"));
  budgetList.replaceChildren();
  if (!visible.length) {
    budgetList.append(el("li", "empty", "Aucun plafond défini pour ce mois."));
    return;
  }
  for (const budget of visible) {
    const status = calculateBudgetStatus(budget, transactions);
    const item = el("li", "budget-item");
    const top = el("div", "budget-top");
    const details = el("div", "budget-details");
    details.append(el("strong", "budget-category", budget.category),
      el("span", "budget-meta", `${formatMoney(status.spent)} dépensés sur ${formatMoney(budget.limit)}`));
    const remove = el("button", "tiny-danger", "Supprimer");
    remove.type = "button";
    remove.setAttribute("aria-label", `Supprimer le plafond ${budget.category} pour ${budget.month}`);
    remove.addEventListener("click", () => {
      budgets = budgets.filter(b => b.id !== budget.id);
      persist();
      renderBudgets();
    });
    top.append(details, remove);
    const progress = document.createElement("progress");
    progress.max = 100;
    progress.value = Math.min(status.percentage, 100);
    progress.setAttribute("aria-label", `${status.percentage}% du plafond utilisé pour ${budget.category}`);
    const note = el("div", status.exceeded ? "budget-note over" : "budget-note",
      status.exceeded
        ? `Dépassement de ${formatMoney(Math.abs(status.remaining))} · ${status.percentage}% utilisé`
        : `${formatMoney(status.remaining)} restants · ${status.percentage}% utilisé`);
    item.append(top, progress, note);
    budgetList.append(item);
  }
}
function previousMonth(month) { const [y,m]=month.split("-").map(Number); const d=new Date(y,m-2,1); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function renderAnalysis() {
 const month=analysisMonthInput.value||localMonthString(), previous=previousMonth(month);
 const summary=summarizeMonth(month,transactions), comparison=compareMonths(month,previous,transactions);
 document.querySelector("#month-income").textContent=formatMoney(summary.income);
 document.querySelector("#month-expenses").textContent=formatMoney(summary.expenses);
 document.querySelector("#month-balance").textContent=formatMoney(summary.balance);
 const note=document.querySelector("#month-comparison");
 if(comparison.previous.expenses===0 && comparison.current.expenses===0) note.textContent=`Aucune dépense enregistrée en ${previous} ou ${month}.`;
 else if(comparison.expenseChange===null) note.textContent=`Dépenses du mois précédent : 0 Ar. Dépenses actuelles : ${formatMoney(comparison.current.expenses)}.`;
 else { const delta=comparison.expenseChange, direction=delta>0?"en hausse":delta<0?"en baisse":"stables"; note.textContent=`Dépenses ${direction} de ${Math.abs(delta)} % par rapport à ${previous} (${formatMoney(comparison.previous.expenses)}).`; }
 const list=document.querySelector("#category-analysis"), categories=summarizeExpensesByCategory(month,transactions); list.replaceChildren();
 if(!categories.length){list.append(el("li","empty","Aucune dépense pour ce mois."));return;}
 const max=categories[0].amount; for(const item of categories){const li=el("li","category-row"),top=el("div","category-row-top"); top.append(el("strong","budget-category",item.category),el("span","category-amount",formatMoney(item.amount))); const track=el("div","category-track"),fill=el("div","category-fill"); fill.style.width=`${max?item.amount/max*100:0}%`;track.append(fill);li.append(top,track);list.append(li);}
}
function render() { renderSummary(); renderTransactions(); renderBudgets(); renderAnalysis(); }

transactionForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(transactionForm);
  const transaction = {
    id: makeId(), description: String(data.get("description")).trim(),
    amount: Number(data.get("amount")), type: String(data.get("type")),
    category: String(data.get("category")), date: String(data.get("date"))
  };
  if (!isValidTransaction(transaction)) {
    transactionMessage.textContent = "Vérifie la description, la date et saisis un montant entier positif.";
    return;
  }
  transactions.push(transaction);
  if (persist()) {
    render();
    transactionForm.reset();
    dateInput.value = localDateString();
    transactionMessage.textContent = "Transaction enregistrée sur cet appareil.";
  }
});

budgetForm.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(budgetForm);
  const month = String(data.get("month"));
  const category = String(data.get("category"));
  const limit = Number(data.get("limit"));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !Number.isSafeInteger(limit) || limit <= 0) {
    budgetMessage.textContent = "Choisis un mois valide et un plafond entier strictement positif.";
    return;
  }
  const id = `${month}|${category}`;
  const budget = {id, month, category, limit};
  if (!isValidBudget(budget)) {
    budgetMessage.textContent = "Les informations du plafond sont invalides.";
    return;
  }
  const index = budgets.findIndex(b => b.id === id);
  if (index >= 0) budgets[index] = budget;
  else budgets.push(budget);
  if (persist()) {
    renderBudgets();
    budgetForm.reset();
    budgetMonthInput.value = month;
    budgetMessage.textContent = "Plafond enregistré. Un plafond existant pour cette catégorie et ce mois a été remplacé.";
  }
});

budgetMonthInput.addEventListener("change", renderBudgets);
analysisMonthInput.addEventListener("change", renderAnalysis);
filter.addEventListener("change", renderTransactions);

document.querySelector("#export").addEventListener("click", () => {
  const rows = [["date", "description", "type", "categorie", "montant_Ar"],
    ...transactions.map(t => [t.date, t.description, t.type, t.category, t.amount])];
  const csv = "\uFEFF" + rows.map(row => row.map(v => `"${String(v).replaceAll('"', '""')}"`).join(";")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url; link.download = "madabudget-transactions.csv"; link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#clear").addEventListener("click", () => {
  if (!confirm("Effacer définitivement les transactions et les plafonds de cet appareil ?")) return;
  transactions = []; budgets = []; persist(); render();
  transactionMessage.textContent = "Toutes les données ont été effacées.";
  budgetMessage.textContent = "";
});

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a"); link.href = url; link.download = filename;
  document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
}

document.querySelector("#backup-json").addEventListener("click", () => {
  const backup = { schemaVersion: 1, exportedAt: new Date().toISOString(), transactions, budgets };
  downloadFile("madabudget-sauvegarde.json", JSON.stringify(backup, null, 2), "application/json;charset=utf-8");
  transactionMessage.textContent = "Sauvegarde JSON téléchargée : transactions et plafonds inclus.";
});

document.querySelector("#restore-json").addEventListener("change", async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    const result = validateBackup(backup);
    if (!result.valid) throw new Error(result.error);
    const description = `${result.transactions.length} transaction(s) et ${result.budgets.length} plafond(s)`;
    if (!confirm(`Remplacer les données actuelles par la sauvegarde (${description}) ? Fais une sauvegarde avant si nécessaire.`)) return;
    const oldTransactions = transactions, oldBudgets = budgets;
    transactions = result.transactions; budgets = result.budgets;
    if (!persist()) { transactions = oldTransactions; budgets = oldBudgets; throw new Error("Écriture impossible : les données en mémoire ont été conservées, vérifie le stockage."); }
    render(); transactionMessage.textContent = `Restauration réussie : ${description}.`;
    budgetMessage.textContent = "Les plafonds ont été restaurés.";
  } catch (error) { transactionMessage.textContent = `Restauration refusée : ${error.message}`; }
  finally { event.target.value = ""; }
});

document.querySelector("#import-csv").addEventListener("change", async event => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const imported = parseCSV(await file.text());
    if (!confirm(`Importer ${imported.length} transaction(s) depuis ce CSV ? Les données existantes seront conservées.`)) return;
    const known = new Set(transactions.map(t => `${t.date}|${t.description}|${t.type}|${t.category}|${t.amount}`));
    const fresh = [];
    for (const item of imported) {
      const key = `${item.date}|${item.description}|${item.type}|${item.category}|${item.amount}`;
      if (!known.has(key)) { known.add(key); fresh.push({ ...item, id: makeId() }); }
    }
    const previous = transactions; transactions = [...transactions, ...fresh];
    if (!persist()) { transactions = previous; throw new Error("Stockage impossible : libère de l'espace ou exporte tes données."); }
    render(); transactionMessage.textContent = `${fresh.length} transaction(s) importée(s), ${imported.length - fresh.length} doublon(s) ignoré(s).`;
  } catch (error) { transactionMessage.textContent = `Import CSV refusé : ${error.message}`; }
  finally { event.target.value = ""; }
});
render();
