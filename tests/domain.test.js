import test from "node:test";
import assert from "node:assert/strict";
import {isValidTransaction, isValidBudget, monthOfDate, calculateBudgetStatus} from "../src/domain.js";

const tx = (overrides = {}) => ({id:"t1",description:"Riz",amount:12000,type:"expense",category:"Alimentation",date:"2026-12-05",...overrides});
const budget = (overrides = {}) => ({id:"2026-12|Alimentation",month:"2026-12",category:"Alimentation",limit:50000,...overrides});

test("valide une transaction correcte", () => assert.equal(isValidTransaction(tx()), true));
test("rejette les montants nuls ou décimaux", () => {
  assert.equal(isValidTransaction(tx({amount:0})), false);
  assert.equal(isValidTransaction(tx({amount:12.5})), false);
});
test("valide un plafond correct", () => assert.equal(isValidBudget(budget()), true));
test("rejette un mois invalide et un plafond négatif", () => {
  assert.equal(isValidBudget(budget({month:"2026-13"})), false);
  assert.equal(isValidBudget(budget({limit:-1})), false);
});
test("extrait le mois d'une date ISO", () => {
  assert.equal(monthOfDate("2026-12-31"), "2026-12");
  assert.equal(monthOfDate("date-invalide"), null);
});
test("ne compte que les dépenses de la catégorie et du mois concernés", () => {
  const data = [tx(),tx({id:"t2",amount:8000,date:"2026-12-20"}),tx({id:"t3",amount:7000,category:"Transport"}),tx({id:"t4",amount:9000,date:"2027-01-02"}),tx({id:"t5",amount:100000,type:"income"})];
  assert.deepEqual(calculateBudgetStatus(budget(),data),{spent:20000,remaining:30000,percentage:40,exceeded:false});
});
test("détecte un dépassement de plafond", () => {
  const result = calculateBudgetStatus(budget({limit:10000}),[tx({amount:12500})]);
  assert.equal(result.spent,12500); assert.equal(result.remaining,-2500); assert.equal(result.exceeded,true);
});
