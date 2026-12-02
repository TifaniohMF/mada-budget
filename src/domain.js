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
