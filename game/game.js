// Cinder, Tide & Thorn — duel flow, rival AI, rendering and screenshot states.
"use strict";

const MAX_HP = 24;
const HAND_SIZE = 5;
const DIFFICULTY = {
  squire:  { label: "SQUIRE",  hp: 20, skill: 0.25 },
  knight:  { label: "KNIGHT",  hp: 24, skill: 0.6 },
  warlord: { label: "WARLORD", hp: 28, skill: 0.92 },
};

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let difficulty = "knight";
let state = null;
let busy = false;
let focusIndex = 2;

function freshDuelist(hp) {
  return { hp, maxHp: hp, shield: 0, hand: [], deck: [], discard: 0, wins: 0 };
}

function newGame(seed) {
  const rng = seededRng(seed || Math.floor(Math.random() * 1e9));
  const cfg = DIFFICULTY[difficulty];
  state = {
    rng, round: 1, streak: 0, damageDealt: 0, over: false,
    player: freshDuelist(MAX_HP),
    rival: freshDuelist(cfg.hp),
  };
  state.player.deck = buildDeck(rng);
  state.rival.deck = buildDeck(rng);
  drawUp(state.player); drawUp(state.rival);
  busy = false;
  $("rival-diff").textContent = cfg.label;
  setBanner("Round 1 — choose a card to clash",
    "Cinder burns Thorn · Thorn drinks Tide · Tide quenches Cinder · winning element +3");
  clearArena();
  renderAll();
}

function drawUp(duelist) {
  while (duelist.hand.length < HAND_SIZE) {
    if (duelist.deck.length === 0) {
      duelist.deck = buildDeck(state.rng);
      duelist.discard = 0;
    }
    duelist.hand.push(duelist.deck.pop());
  }
}

function showScreen(name) {
  for (const id of ["screen-title", "screen-table", "screen-end"]) {
    $(id).classList.toggle("active", id === "screen-" + name);
  }
}

function setBanner(main, detail) {
  $("clash-banner").textContent = main;
  $("clash-detail").textContent = detail || "";
}

function clearArena() {
  $("slot-rival").innerHTML = '<div class="slot-ghost">RIVAL<br>CARD</div>';
  $("slot-player").innerHTML = '<div class="slot-ghost">YOUR<br>CARD</div>';
  $("combo-tag").hidden = true;
}

function renderDuelist(prefix, d) {
  const pct = Math.max(0, Math.min(100, (d.hp / d.maxHp) * 100));
  $(prefix + "-hp-fill").style.width = pct + "%";
  $(prefix + "-hp-text").textContent = Math.max(0, d.hp) + " / " + d.maxHp;
  const shield = $(prefix + "-shield");
  shield.hidden = d.shield <= 0;
  shield.textContent = "🛡 " + d.shield;
  $(prefix + "-deck").textContent = "Deck " + d.deck.length + " · Discard " + d.discard;
  $(prefix + "-wins").textContent = "Clashes won " + d.wins;
}

function renderAll() {
  renderDuelist("player", state.player);
  renderDuelist("rival", state.rival);
  $("player-score").textContent = "Damage dealt " + state.damageDealt;
  $("round-num").textContent = state.round;
  $("rival-hand").innerHTML = state.rival.hand.map(cardBackHtml).join("");
  const hand = $("player-hand");
  hand.innerHTML = state.player.hand.map((card, i) => cardHtml(card, String(i + 1))).join("");
  [...hand.children].forEach((el, i) => {
    el.classList.toggle("focused", i === focusIndex && !busy);
    el.addEventListener("click", () => playCard(i));
    el.addEventListener("mouseenter", () => { focusIndex = i; markFocus(); });
  });
  hand.classList.toggle("locked", busy || state.over);
}

function markFocus() {
  [...$("player-hand").children].forEach((el, i) =>
    el.classList.toggle("focused", i === focusIndex && !busy));
}

// --- Rival AI ---------------------------------------------------------------
// Scores each of its cards by expected clash margin against the player's
// likely plays. Squire mostly guesses; Warlord reads the player's real hand.
function rivalChoose() {
  const skill = DIFFICULTY[difficulty].skill;
  const hand = state.rival.hand;
  if (state.rng() > skill) return Math.floor(state.rng() * hand.length);
  const playerPool = difficulty === "warlord" ? state.player.hand
    : ["cinder", "tide", "thorn"].flatMap((e) => [4, 6, 8].map((p) => makeCard(e, p)));
  let best = 0, bestScore = -Infinity;
  hand.forEach((card, i) => {
    let score = 0;
    for (const foe of playerPool) {
      const mine = effectivePower(card, foe).total;
      const theirs = effectivePower(foe, card).total;
      score += Math.sign(mine - theirs) * 3 + (mine - theirs) * 0.35;
      if (mine > theirs) score += 1.2; // gift value
    }
    score += state.rng() * (1 - skill) * 6; // human wobble
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

// --- Clash resolution -------------------------------------------------------
function applyDamage(target, amount) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const through = amount - absorbed;
  target.hp -= through;
  return { absorbed, through };
}

function floatText(text, x, y, cls) {
  const el = document.createElement("div");
  el.className = "float-num " + (cls || "");
  el.textContent = text;
  el.style.left = x + "px"; el.style.top = y + "px";
  $("fx-layer").appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

function sparks(x, y, color) {
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("div");
    s.className = "spark";
    s.style.background = color;
    s.style.left = x + "px"; s.style.top = y + "px";
    const angle = (i / 16) * Math.PI * 2;
    s.style.setProperty("--dx", Math.cos(angle) * 90 + "px");
    s.style.setProperty("--dy", Math.sin(angle) * 70 + "px");
    $("fx-layer").appendChild(s);
    setTimeout(() => s.remove(), 850);
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function playCard(index) {
  if (busy || !state || state.over || index >= state.player.hand.length) return;
  busy = true;
  Sound.unlock(); Sound.flip();
  const mine = state.player.hand.splice(index, 1)[0];
  const rivalIndex = rivalChoose();
  const theirs = state.rival.hand.splice(rivalIndex, 1)[0];
  state.player.discard++; state.rival.discard++;
  renderAll();

  $("slot-player").innerHTML = cardHtml(mine);
  $("slot-rival").innerHTML = cardBackHtml();
  $("slot-player").firstChild.classList.add("flip-in");
  setBanner("The Thornwarden answers…", "Both cards flip — triad advantage decides the margin.");
  await wait(650);

  $("slot-rival").innerHTML = cardHtml(theirs);
  $("slot-rival").firstChild.classList.add("flip-in");
  Sound.flip();
  await wait(600);
  resolveClash(mine, theirs);
}

function resolveClash(mine, theirs) {
  const myEff = effectivePower(mine, theirs);
  const rivalEff = effectivePower(theirs, mine);
  const myEl = $("slot-player").firstChild;
  const rivalEl = $("slot-rival").firstChild;
  const margin = myEff.total - rivalEff.total;
  const advText = (eff, card) => eff.advantage ? " (" + card.power + "+3 triad)" : "";
  const detail = "You " + myEff.total + advText(myEff, mine) + " vs Rival " +
    rivalEff.total + advText(rivalEff, theirs) + " — " +
    ELEMENTS[mine.element].label + " vs " + ELEMENTS[theirs.element].label + ".";

  if (margin > 0) {
    state.streak++;
    const combo = Math.min(3, Math.max(0, state.streak - 1));
    const dmg = margin + combo;
    const hit = applyDamage(state.rival, dmg);
    state.damageDealt += hit.through;
    state.player.wins++;
    myEl.classList.add("clash-win"); rivalEl.classList.add("clash-lose", "shake");
    setBanner("⚔ You win the clash! " + dmg + " damage", detail +
      (hit.absorbed ? " Shield absorbed " + hit.absorbed + "." : ""));
    floatText("-" + dmg + " ♥", 300, 40, "");
    sparks(360, 120, "#f2d98c");
    Sound.clashWin();
    applyGift(state.player, state.rival, mine, true);
    $("combo-tag").hidden = combo === 0;
    if (combo > 0) $("combo-tag").textContent = "🔥 COMBO ×" + state.streak + " — +" + combo + " bonus damage!";
  } else if (margin < 0) {
    state.streak = 0;
    const dmg = -margin;
    const hit = applyDamage(state.player, dmg);
    state.rival.wins++;
    rivalEl.classList.add("clash-win"); myEl.classList.add("clash-lose", "shake");
    setBanner("💥 The Thornwarden wins! " + dmg + " damage to you", detail +
      (hit.absorbed ? " Your shield absorbed " + hit.absorbed + "." : ""));
    floatText("-" + dmg + " ♥", 880, 40, "");
    sparks(920, 120, "#ff4d5e");
    Sound.clashLose();
    applyGift(state.rival, state.player, theirs, false);
    $("combo-tag").hidden = true;
  } else {
    state.streak = 0;
    applyDamage(state.player, 1); applyDamage(state.rival, 1);
    myEl.classList.add("shake"); rivalEl.classList.add("shake");
    setBanner("🤝 Dead tie — both take 1 damage", detail);
    floatText("-1 ♥", 300, 40, ""); floatText("-1 ♥", 880, 40, "");
    Sound.tie();
    $("combo-tag").hidden = true;
  }
  renderAll();
  setTimeout(afterClash, shot ? 0 : 1500);
}

function applyGift(owner, foe, card, isPlayer) {
  const kind = ELEMENTS[card.element].giftKind;
  if (kind === "burn") {
    const hit = applyDamage(foe, 2);
    if (isPlayer) state.damageDealt += hit.through;
    floatText("🔥 -2", isPlayer ? 300 : 880, 96, "burn");
    Sound.burn();
  } else if (kind === "heal") {
    owner.hp = Math.min(owner.maxHp, owner.hp + 2);
    floatText("+2 ♥", isPlayer ? 880 : 300, 96, "heal");
    Sound.heal();
  } else {
    owner.shield = Math.min(9, owner.shield + 3);
    floatText("🛡 +3", isPlayer ? 880 : 300, 96, "shield");
    Sound.shield();
  }
}

function afterClash() {
  if (state.rival.hp <= 0 || state.player.hp <= 0) return endGame();
  state.round++;
  drawUp(state.player); drawUp(state.rival);
  busy = false;
  clearArena();
  setBanner("Round " + state.round + " — choose a card to clash",
    "Your streak: " + state.streak + " · Rival guard " + Math.max(0, state.rival.hp) +
    " ♥ · Your guard " + Math.max(0, state.player.hp) + " ♥");
  renderAll();
}

function hearts(hp, maxHp) {
  const filled = Math.round((Math.max(0, hp) / maxHp) * 5);
  return "♥".repeat(filled) + "♡".repeat(5 - filled);
}

function endGame() {
  state.over = true; busy = false;
  const won = state.rival.hp <= 0 && state.player.hp > 0;
  $("end-you-verdict").textContent = won ? "VICTORY" : "DEFEATED";
  $("end-rival-verdict").textContent = won ? "DEFEATED" : "VICTORY";
  $("end-you-line").textContent = won
    ? "The Thornwarden's guard is broken by your triad."
    : "Your guard falls — the triad turns against you.";
  $("end-rival-line").textContent = won
    ? "Thorn, tide and cinder bow to the new duelist."
    : "The Thornwarden keeps the grove… this time.";
  $("end-you-hearts").textContent = hearts(state.player.hp, state.player.maxHp);
  $("end-rival-hearts").textContent = hearts(state.rival.hp, state.rival.maxHp);
  $("end-you").classList.toggle("loser-side", !won);
  $("end-rival").classList.toggle("loser-side", won);
  $("end-you").classList.toggle("winner-side", won);
  $("end-rival").classList.toggle("winner-side", !won);
  $("end-stats").innerHTML =
    statBox("ROUNDS", state.round) + statBox("CLASHES WON", state.player.wins) +
    statBox("DAMAGE DEALT", state.damageDealt) +
    statBox("DIFFICULTY", DIFFICULTY[difficulty].label) +
    statBox("YOUR GUARD LEFT", Math.max(0, state.player.hp) + " ♥");
  showScreen("end");
  if (won) Sound.victory(); else Sound.defeat();
}

function statBox(label, value) {
  return '<div class="stat-box"><small>' + label + "</small><b>" + value + "</b></div>";
}

// --- Wiring -----------------------------------------------------------------
function startDuel() {
  Sound.unlock(); Sound.select();
  showScreen("table");
  newGame();
}

document.querySelectorAll(".diff-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    difficulty = btn.dataset.diff;
    document.querySelectorAll(".diff-btn").forEach((b) =>
      b.classList.toggle("selected", b === btn));
    Sound.unlock(); Sound.select();
  });
});
$("btn-start").addEventListener("click", startDuel);
$("btn-again").addEventListener("click", startDuel);
$("btn-menu").addEventListener("click", () => showScreen("title"));
$("btn-restart").addEventListener("click", () => { if (!busy) newGame(); });
$("btn-help").addEventListener("click", () => { $("help-overlay").hidden = false; });
$("btn-help-close").addEventListener("click", () => { $("help-overlay").hidden = true; });
$("btn-sound").addEventListener("click", toggleSound);

function toggleSound() {
  const muted = Sound.toggle();
  $("btn-sound").textContent = muted ? "♪ SOUND OFF" : "♪ SOUND ON";
}

document.addEventListener("keydown", (e) => {
  const onTitle = $("screen-title").classList.contains("active");
  const onEnd = $("screen-end").classList.contains("active");
  if (e.key === "h" || e.key === "H") { $("help-overlay").hidden = !$("help-overlay").hidden; return; }
  if (e.key === "m" || e.key === "M") { toggleSound(); return; }
  if ((onTitle || onEnd) && e.key === "Enter") { startDuel(); return; }
  if (onTitle || onEnd) return;
  if (e.key >= "1" && e.key <= "5") playCard(Number(e.key) - 1);
  else if (e.key === "ArrowRight") { focusIndex = Math.min(4, focusIndex + 1); markFocus(); }
  else if (e.key === "ArrowLeft") { focusIndex = Math.max(0, focusIndex - 1); markFocus(); }
  else if (e.key === "Enter") playCard(focusIndex);
  else if ((e.key === "r" || e.key === "R") && !busy) newGame();
});

// Title fan: four showcase cards, one per element plus the Sun Tyrant.
$("title-fan").innerHTML = [
  makeCard("thorn", 8), makeCard("cinder", 10), makeCard("tide", 9), makeCard("thorn", 10),
].map((c) => cardHtml(c)).join("");

// --- Screenshot states (?shot=title|table|clash|victory|defeat) -------------
// Real renders of the game's own screens with a fixed, readable position.
function presetHands() {
  state.player.hand = [makeCard("cinder", 9), makeCard("tide", 7), makeCard("thorn", 10),
                       makeCard("cinder", 5), makeCard("tide", 8)];
  state.rival.hand = [makeCard("thorn", 6), makeCard("cinder", 8), makeCard("tide", 5),
                      makeCard("thorn", 9), makeCard("cinder", 4)];
}

if (shot === "table" || shot === "clash" || shot === "victory" || shot === "defeat") {
  difficulty = "knight";
  showScreen("table");
  newGame(20261218);
  presetHands();
  state.round = 6; state.player.hp = 17; state.player.shield = 3;
  state.rival.hp = 11; state.rival.shield = 0;
  state.player.wins = 4; state.rival.wins = 2; state.damageDealt = 19; state.streak = 2;
  state.player.deck = state.player.deck.slice(0, 23); state.player.discard = 5;
  state.rival.deck = state.rival.deck.slice(0, 23); state.rival.discard = 5;
  setBanner("Round 6 — choose a card to clash",
    "You lead the duel · streak ×2 · Cinder burns Thorn, Thorn drinks Tide, Tide quenches Cinder");
  renderAll();
  if (shot === "clash") {
    const mine = makeCard("cinder", 9), theirs = makeCard("thorn", 7);
    state.player.hand = state.player.hand.slice(1);
    state.rival.hand = state.rival.hand.slice(1);
    $("slot-player").innerHTML = cardHtml(mine);
    $("slot-rival").innerHTML = cardHtml(theirs);
    $("slot-player").firstChild.classList.add("clash-win");
    $("slot-rival").firstChild.classList.add("clash-lose");
    setBanner("⚔ You win the clash! 6 damage",
      "You 12 (9+3 triad) vs Rival 7 — CINDER burns THORN, combo +1. Burn gift: +2 more damage!");
    $("combo-tag").hidden = false;
    $("combo-tag").textContent = "🔥 COMBO ×2 — bonus damage!";
    renderAll();
    $("slot-player").innerHTML = cardHtml(mine);
    $("slot-rival").innerHTML = cardHtml(theirs);
    $("slot-player").firstChild.classList.add("clash-win");
    $("slot-rival").firstChild.classList.add("clash-lose");
  }
  if (shot === "victory" || shot === "defeat") {
    if (shot === "victory") { state.rival.hp = 0; state.player.hp = 14; }
    else { state.player.hp = 0; state.rival.hp = 9; }
    state.round = 9; state.player.wins = 7; state.damageDealt = 31;
    endGame();
  }
} else {
  showScreen("title");
}

// Scale the fixed 1280x800 stage to fit any desktop window.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800, 1);
  document.getElementById("stage").style.transform = "scale(" + scale + ")";
}
window.addEventListener("resize", fitStage);
fitStage();
