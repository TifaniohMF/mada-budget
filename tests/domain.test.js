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


import { summarizeMonth, summarizeExpensesByCategory, compareMonths } from "../src/domain.js";
test("résume les revenus, dépenses et solde mensuels",()=>{const data=[tx({id:"a",type:"income",amount:100000}),tx({id:"b",amount:25000}),tx({id:"c",amount:5000,category:"Transport"}),tx({id:"d",date:"2027-01-01",amount:9000})];assert.deepEqual(summarizeMonth("2026-12",data),{income:100000,expenses:30000,balance:70000,count:3});});
test("classe les catégories par montant décroissant",()=>{const data=[tx({id:"a",amount:12000}),tx({id:"b",amount:7000,category:"Transport"}),tx({id:"c",amount:3000}),tx({id:"d",type:"income",amount:90000})];assert.deepEqual(summarizeExpensesByCategory("2026-12",data),[{category:"Alimentation",amount:15000},{category:"Transport",amount:7000}]);});
test("compare les dépenses avec le mois précédent",()=>{const data=[tx({id:"a",date:"2026-11-02",amount:20000}),tx({id:"b",date:"2026-12-02",amount:25000})];assert.equal(compareMonths("2026-12","2026-11",data).expenseChange,25);});
test("gère un mois précédent sans dépense",()=>{assert.equal(compareMonths("2026-12","2026-11",[tx({amount:1000})]).expenseChange,null);});

import { validateBackup, parseCSV } from "../src/domain.js";
test("valide une sauvegarde complète", () => {
  const result = validateBackup({schemaVersion:1,transactions:[tx()],budgets:[budget()]});
  assert.equal(result.valid,true); assert.equal(result.transactions.length,1); assert.equal(result.budgets.length,1);
});
test("refuse une sauvegarde incomplète ou contenant des doublons", () => {
  assert.equal(validateBackup({schemaVersion:2,transactions:[],budgets:[]}).valid,false);
  assert.equal(validateBackup({schemaVersion:1,transactions:[tx(),tx()],budgets:[]}).valid,false);
});
test("importe un CSV exporté par MadaBudget", () => {
  const csv='\uFEFF"date";"description";"type";"categorie";"montant_Ar"\r\n"2026-12-01";"Repas; marché";"expense";"Alimentation";"12000"';
  assert.deepEqual(parseCSV(csv),[{date:"2026-12-01",description:"Repas; marché",type:"expense",category:"Alimentation",amount:12000}]);
});
test("refuse les lignes CSV invalides et les guillemets non fermés", () => {
  assert.throws(()=>parseCSV('date;description;type;categorie;montant_Ar\n2026-12-01;Riz;expense;Alimentation;0'),/Ligne 2/);
  assert.throws(()=>parseCSV('date;description;type;categorie;montant_Ar\n2026-12-01;"Riz;expense;Alimentation;10'),/guillemet/);
});
