// Card catalogue for Cinder, Tide & Thorn: elements, names, gifts and deck building.
"use strict";

const ELEMENTS = {
  cinder: { label: "CINDER", beats: "thorn", gift: "🔥 Burn +2 damage", giftKind: "burn" },
  tide:   { label: "TIDE",   beats: "cinder", gift: "💧 Heal 2 ♥",      giftKind: "heal" },
  thorn:  { label: "THORN",  beats: "tide",   gift: "🌿 Shield +3 🛡",  giftKind: "shield" },
};

// One evocative name per element and power tier (index 0 = power 1 … 9 = power 10).
const CARD_NAMES = {
  cinder: ["Spark Imp", "Coal Sprite", "Ember Fox", "Ash Dancer", "Flame Herald",
           "Cinder Knight", "Pyre Witch", "Magma Golem", "Phoenix Queen", "Sun Tyrant"],
  tide:   ["Puddle Sprite", "Mist Minnow", "Rain Caller", "Tide Dancer", "Wave Herald",
           "Current Knight", "Storm Witch", "Deep Leviathan", "Moon Siren", "Ocean Sovereign"],
  thorn:  ["Seed Sprite", "Moss Mouse", "Briar Fox", "Vine Dancer", "Leaf Herald",
           "Thorn Knight", "Root Witch", "Ancient Treant", "Bloom Queen", "Forest Sovereign"],
};

// Inline SVG emblems, drawn per element so cards need no image files.
function emblemSvg(element) {
  if (element === "cinder") {
    return '<svg class="card-emblem" viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="M50 4 C58 26 80 34 80 60 A30 30 0 1 1 20 60 C20 42 34 34 40 20 C44 30 48 34 52 36 C50 24 48 14 50 4 Z" fill="#7a2405"/>' +
      '<path d="M50 34 C56 46 66 50 66 64 A16 16 0 1 1 34 64 C34 52 44 46 50 34 Z" fill="#ffb347"/>' +
      '<circle cx="50" cy="68" r="7" fill="#ffe9a8"/></svg>';
  }
  if (element === "tide") {
    return '<svg class="card-emblem" viewBox="0 0 100 100" aria-hidden="true">' +
      '<path d="M50 4 C50 4 16 46 16 64 A34 30 0 0 0 84 64 C84 46 50 4 50 4 Z" fill="#0d4a7a"/>' +
      '<path d="M50 22 C50 22 28 50 28 64 A22 19 0 0 0 72 64 C72 50 50 22 50 22 Z" fill="#2fb9ff"/>' +
      '<ellipse cx="40" cy="62" rx="7" ry="12" fill="#c9f0ff" transform="rotate(-18 40 62)"/></svg>';
  }
  return '<svg class="card-emblem" viewBox="0 0 100 100" aria-hidden="true">' +
    '<path d="M50 96 C50 60 50 34 50 8" stroke="#14532d" stroke-width="7" fill="none" stroke-linecap="round"/>' +
    '<path d="M50 58 C30 58 14 44 12 20 C36 22 50 36 50 58 Z" fill="#1e7a3c"/>' +
    '<path d="M50 44 C70 44 86 30 88 6 C64 8 50 22 50 44 Z" fill="#58d977"/>' +
    '<path d="M50 78 C36 78 24 68 22 52 C38 54 50 64 50 78 Z" fill="#2f9e4f"/></svg>';
}

function rarityMark(power) {
  if (power >= 9) return "★★★";
  if (power >= 7) return "★★";
  if (power >= 5) return "★";
  return "◆";
}

// A card is { element, power, name }. Decks hold 30 cards: every element,
// powers weighted toward the middle so hands stay interesting.
function makeCard(element, power) {
  return { element, power, name: CARD_NAMES[element][power - 1] };
}

function buildDeck(rng) {
  const powers = [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 8, 9];
  const deck = [];
  for (const element of Object.keys(ELEMENTS)) {
    for (const power of powers.slice(0, 10)) deck.push(makeCard(element, power));
  }
  deck.push(makeCard("cinder", 10), makeCard("tide", 10), makeCard("thorn", 10));
  return shuffle(deck, rng);
}

function shuffle(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Deterministic RNG (mulberry32) so screenshot states and replays are stable.
function seededRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Effective clash power: printed power plus the +3 triad advantage.
function effectivePower(card, opposing) {
  const advantage = ELEMENTS[card.element].beats === opposing.element ? 3 : 0;
  return { total: card.power + advantage, advantage };
}

function cardHtml(card, keyHint) {
  const meta = ELEMENTS[card.element];
  return '<div class="card ' + card.element + '" data-element="' + card.element + '">' +
    '<div class="card-power">' + card.power + "<small>POWER</small></div>" +
    (keyHint ? '<div class="card-key">' + keyHint + "</div>" : "") +
    '<div class="card-rarity">' + rarityMark(card.power) + "</div>" +
    emblemSvg(card.element) +
    '<div class="card-element">' + meta.label + "</div>" +
    '<div class="card-name">' + card.name + "</div>" +
    '<div class="card-gift">' + meta.gift + "</div></div>";
}

function cardBackHtml() {
  return '<div class="card card-back"><div class="back-sigil">✦</div>' +
    '<div class="back-word">TRIAD</div></div>';
}
