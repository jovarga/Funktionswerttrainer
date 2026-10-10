import { formatNumber } from "./answers";

export const ECONOMICS_TOPICS = ["costs", "unit-costs", "revenue", "profit", "price", "cournot"] as const;
export type EconomicsTopic = (typeof ECONOMICS_TOPICS)[number];

export const ECONOMICS_TOPIC_NAMES: Record<EconomicsTopic, string> = {
  costs: "Kosten",
  "unit-costs": "Stückkosten",
  revenue: "Erlös",
  profit: "Gewinn",
  price: "Preis",
  cournot: "Cournotscher Punkt"
};

export type EconomicsQuestionTemplate = {
  id: number;
  topic: EconomicsTopic;
  formulations: readonly string[];
};

export const ECONOMICS_QUESTION_TEMPLATES: readonly EconomicsQuestionTemplate[] = [
  { id: 1, topic: "costs", formulations: [
    "Welche Gesamtkosten entstehen bei der Herstellung von [x] ME?",
    "Bestimmen Sie die Kosten für die Produktion von [x] ME."
  ] },
  { id: 2, topic: "costs", formulations: [
    "Wie viele <ME> können mit einem Budget von [x] GE höchstens produziert werden?",
    "Bestimmen Sie die größte Produktionsmenge, deren Gesamtkosten [x] GE nicht überschreiten."
  ] },
  { id: 3, topic: "costs", formulations: [
    "Welche variablen Kosten entstehen bei der Produktion von [x] ME?",
    "Berechnen Sie die variablen Kosten für [x] ME."
  ] },
  { id: 4, topic: "costs", formulations: [
    "Für welche Produktionsmengen entstehen variable Kosten von [x] GE?",
    "Bestimmen Sie die Produktionsmengen, bei denen die variablen Kosten [x] GE betragen."
  ] },
  { id: 5, topic: "costs", formulations: [
    "Welche Grenzkosten entstehen bei einer Produktionsmenge von [x] ME?",
    "Berechnen Sie die Grenzkosten bei der Herstellung von [x] ME."
  ] },
  { id: 6, topic: "costs", formulations: [
    "Für welche Produktionsmengen betragen die Grenzkosten [x] GE / ME?",
    "Bestimmen Sie die Produktionsmengen mit Grenzkosten von [x] GE / ME."
  ] },
  { id: 7, topic: "unit-costs", formulations: [
    "Wie hoch sind die Stückkosten bei einer Produktion von [x] ME?",
    "Berechnen Sie die Stückkosten bei einer Produktionsmenge von [x] ME."
  ] },
  { id: 8, topic: "unit-costs", formulations: [
    "Für welche Produktionsmengen betragen die Stückkosten [x] GE / ME?",
    "Bestimmen Sie die Produktionsmengen mit Stückkosten von [x] GE / ME."
  ] },
  { id: 9, topic: "unit-costs", formulations: [
    "Wie hoch sind die variablen Stückkosten bei einer Produktion von [x] ME?",
    "Berechnen Sie die variablen Stückkosten bei einer Produktionsmenge von [x] ME."
  ] },
  { id: 10, topic: "unit-costs", formulations: [
    "Für welche Produktionsmengen betragen die variablen Stückkosten [x] GE / ME?",
    "Bestimmen Sie die Produktionsmengen mit variablen Stückkosten von [x] GE / ME."
  ] },
  { id: 11, topic: "unit-costs", formulations: [
    "Bei welchen Produktionsmengen sind die Stückkosten am niedrigsten?",
    "Bestimmen Sie das Betriebsoptimum der Produktion."
  ] },
  { id: 12, topic: "unit-costs", formulations: [
    "Wie hoch sind die niedrigsten erreichbaren Stückkosten?",
    "Berechnen Sie die langfristige Preisuntergrenze."
  ] },
  { id: 13, topic: "unit-costs", formulations: [
    "Bei welchen Produktionsmengen sind die variablen Stückkosten am niedrigsten?",
    "Bestimmen Sie das Betriebsminimum."
  ] },
  { id: 14, topic: "unit-costs", formulations: [
    "Wie hoch sind die niedrigsten erreichbaren variablen Stückkosten?",
    "Berechnen Sie die kurzfristige Preisuntergrenze der Produktion."
  ] },
  { id: 15, topic: "price", formulations: [
    "Welcher Preis ermöglicht den Verkauf von [x] ME?",
    "Bestimmen Sie den Verkaufspreis bei [x] verkauften <ME>."
  ] },
  { id: 16, topic: "price", formulations: [
    "Wie viele <ME> lassen sich zu einem Preis von [x] GE / ME verkaufen?",
    "Bestimmen Sie die Anzahl der verkauften <ME> bei einem Verkaufspreis von [x] GE / ME."
  ] },
  { id: 17, topic: "price", formulations: [
    "Wie hoch ist der Höchstpreis des Produkts?",
    "Bestimmen Sie den Preis, bei dem die Nachfrage auf 0 fällt."
  ] },
  { id: 18, topic: "price", formulations: [
    "Wie viele <ME> werden bei einem Preis von 0 GE / ME verkauft?",
    "Bestimmen Sie die Sättigungsmenge der Produktion."
  ] },
  { id: 19, topic: "revenue", formulations: [
    "Welche Einnahmen entstehen beim Verkauf von [x] ME?",
    "Berechnen Sie den Erlös bei [x] verkauften <ME>."
  ] },
  { id: 20, topic: "revenue", formulations: [
    "Welcher Grenzerlös ergibt sich bei [x] verkauften <ME>?",
    "Berechnen Sie den Grenzerlös beim Verkauf von [x] ME."
  ] },
  { id: 21, topic: "revenue", formulations: [
    "Bei wie vielen verkauften <ME> beträgt der Grenzerlös [x] GE / ME?",
    "Bestimmen Sie die Anzahl der verkauften <ME>, bei der der Grenzerlös [x] GE / ME beträgt."
  ] },
  { id: 22, topic: "profit", formulations: [
    "Welcher Gewinn entsteht beim Verkauf von [x] ME?",
    "Berechnen Sie den Gewinn bei [x] verkauften <ME>."
  ] },
  { id: 23, topic: "profit", formulations: [
    "Bei wie vielen verkauften <ME> beträgt der Gewinn [x] GE?",
    "Bestimmen Sie die Anzahl der verkauften <ME>, mit der ein Gewinn von [x] GE erzielt wird."
  ] },
  { id: 24, topic: "profit", formulations: [
    "Welcher Grenzgewinn ergibt sich bei [x] verkauften <ME>?",
    "Berechnen Sie den Grenzgewinn beim Verkauf von [x] ME."
  ] },
  { id: 25, topic: "profit", formulations: [
    "Bei wie vielen verkauften <ME> beträgt der Grenzgewinn [x] GE / ME?",
    "Bestimmen Sie die Anzahl der verkauften <ME>, bei der der Grenzgewinn [x] GE / ME beträgt."
  ] },
  { id: 26, topic: "profit", formulations: [
    "Bei wie vielen verkauften <ME> ist der Gewinn am höchsten?",
    "Bestimmen Sie die Anzahl der verkauften <ME>, bei der der Gewinn maximal ist."
  ] },
  { id: 27, topic: "revenue", formulations: [
    "Bei wie vielen verkauften <ME> ist der Erlös am höchsten?",
    "Bestimmen Sie die Anzahl der verkauften <ME>, bei der der Erlös maximal ist."
  ] },
  { id: 28, topic: "profit", formulations: [
    "Bei wie vielen verkauften <ME> liegt die obere Grenze des Gewinnbereichs?",
    "Bestimmen Sie die Gewinngrenze."
  ] },
  { id: 29, topic: "cournot", formulations: [
    "Bestimmen Sie den Cournotschen Punkt. Geben Sie ihn in der Form (x,y) an."
  ] },
  { id: 30, topic: "profit", formulations: [
    "Bestimmen Sie die Gewinnschwelle.",
    "Bestimmen Sie den Break-Even Point."
  ] }
];

export type EconomicsUnits = {
  quantity: { singular: string; plural: string; abbreviation: string };
  money: { singular: string; plural: string; abbreviation: string };
};

export const DEFAULT_ECONOMICS_UNITS: EconomicsUnits = {
  quantity: { singular: "Mengeneinheit", plural: "Mengeneinheiten", abbreviation: "ME" },
  money: { singular: "Geldeinheit", plural: "Geldeinheiten", abbreviation: "GE" }
};

export function renderEconomicsPrompt(
  formulation: string,
  value: number,
  units: EconomicsUnits = DEFAULT_ECONOMICS_UNITS
): string {
  return formulation
    .replaceAll("[x] verkauften <ME>", `[x] verkauften ${units.quantity.plural}`)
    .replaceAll("[x]", formatNumber(value))
    .replaceAll("je <ME>", `je ${units.quantity.singular}`)
    .replaceAll("<ME>", units.quantity.plural)
    .replace(/\bGE\b/g, units.money.abbreviation)
    .replace(/\bME\b/g, units.quantity.abbreviation);
}
