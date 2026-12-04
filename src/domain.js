// Fonctions métier pures : utilisables dans le navigateur et testables avec Node.js.
export function isValidTransaction(item) {
  return Boolean(item &&
    typeof item.id === "string" && item.id.length > 0 &&
    typeof item.description === "string" && item.description.trim().length > 0 &&
    Number.isSafeInteger(item.amount) && item.amount > 0 &&
    ["income", "expense"].includes(item.type) &&
    typeof item.category === "string" && item.category.length > 0 &&
    typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date));
}
export function isValidBudget(item) {
  return Boolean(item &&
    typeof item.id === "string" && item.id.length > 0 &&
    typeof item.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(item.month) &&
    typeof item.category === "string" && item.category.length > 0 &&
    Number.isSafeInteger(item.limit) && item.limit > 0);
}
export function monthOfDate(date) {
  return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.slice(0, 7) : null;
}
export function calculateBudgetStatus(budget, transactions) {
  const spent = transactions
    .filter(t => t.type === "expense" && t.category === budget.category && monthOfDate(t.date) === budget.month)
    .reduce((total, t) => total + t.amount, 0);
  return {
    spent,
    remaining: budget.limit - spent,
    percentage: Math.round((spent / budget.limit) * 100),
    exceeded: spent > budget.limit
  };
}


export function summarizeMonth(month, transactions) {
 const selected=transactions.filter(t=>monthOfDate(t.date)===month);
 const income=selected.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
 const expenses=selected.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
 return {income,expenses,balance:income-expenses,count:selected.length};
}
export function summarizeExpensesByCategory(month, transactions) {
 const totals=new Map();
 for(const t of transactions) if(t.type==="expense" && monthOfDate(t.date)===month) totals.set(t.category,(totals.get(t.category)||0)+t.amount);
 return [...totals.entries()].map(([category,amount])=>({category,amount})).sort((a,b)=>b.amount-a.amount||a.category.localeCompare(b.category,"fr"));
}
export function compareMonths(currentMonth, previousMonth, transactions) {
 const current=summarizeMonth(currentMonth,transactions), previous=summarizeMonth(previousMonth,transactions);
 const expenseChange=previous.expenses===0?(current.expenses===0?0:null):Math.round((current.expenses-previous.expenses)/previous.expenses*100);
 return {current,previous,expenseChange};
}


// Valide intégralement une sauvegarde avant toute restauration.
export function validateBackup(data) {
  if (!data || typeof data !== "object" || data.schemaVersion !== 1 ||
      !Array.isArray(data.transactions) || !Array.isArray(data.budgets)) {
    return { valid: false, error: "Format de sauvegarde non reconnu." };
  }
  if (!data.transactions.every(isValidTransaction) || !data.budgets.every(isValidBudget)) {
    return { valid: false, error: "La sauvegarde contient des données invalides." };
  }
  const transactionIds = data.transactions.map(item => item.id);
  const budgetIds = data.budgets.map(item => item.id);
  if (new Set(transactionIds).size !== transactionIds.length || new Set(budgetIds).size !== budgetIds.length) {
    return { valid: false, error: "La sauvegarde contient des identifiants en double." };
  }
  return { valid: true, transactions: data.transactions, budgets: data.budgets };
}

// Parseur CSV minimal conforme aux champs entre guillemets et séparateurs ; ou ,.
export function parseCSV(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("Le fichier CSV est vide.");
  const source = text.replace(/^\uFEFF/, "");
  const delimiter = (source.split(/\r?\n/, 1)[0].match(/;/g) || []).length >=
    (source.split(/\r?\n/, 1)[0].match(/,/g) || []).length ? ";" : ",";
  const rows = []; let row = [], field = "", quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === delimiter) { row.push(field); field = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some(value => value.trim() !== "")) rows.push(row);
      row = [];
    } else field += char;
  }
  if (quoted) throw new Error("Le CSV contient un guillemet non fermé.");
  row.push(field); if (row.some(value => value.trim() !== "")) rows.push(row);
  if (rows.length < 2) throw new Error("Le CSV doit contenir un en-tête et au moins une ligne.");
  const headers = rows.shift().map(value => value.trim().toLowerCase());
  const required = ["date", "description", "type", "categorie", "montant_ar"];
  if (!required.every(header => headers.includes(header))) {
    throw new Error("Colonnes attendues : date, description, type, categorie, montant_Ar.");
  }
  const index = Object.fromEntries(required.map(header => [header, headers.indexOf(header)]));
  return rows.map((values, i) => {
    const amountText = (values[index.montant_ar] || "").trim().replace(/\s/g, "");
    const item = {
      date: (values[index.date] || "").trim(),
      description: (values[index.description] || "").trim(),
      type: (values[index.type] || "").trim(),
      category: (values[index.categorie] || "").trim(),
      amount: Number(amountText)
    };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date) || !item.description ||
        !["income", "expense"].includes(item.type) || !item.category ||
        !Number.isSafeInteger(item.amount) || item.amount <= 0) {
      throw new Error(`Ligne ${i + 2} invalide : vérifie la date, le type et le montant.`);
    }
    return item;
  });
}
