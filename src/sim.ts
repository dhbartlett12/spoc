import { CIV_BY } from "./game/data";
import { hostOf } from "./game/host";
import { citiesOf } from "./game/model";
import { installSuccessor } from "./game/regime";
import { SAVE_VERSION } from "./game/types";
import { companyOf, culturalDistance, TRIBE_BY } from "./game/peoples";
import { SLOT_COUNT, deleteSlot, importLegacy, listSlots, memoryStore, migrateGame, readSlot, writeSlot } from "./game/saves";
import { autoplay, newGame } from "./game/turn";
import { FOLK_THRESHOLD } from "./game/faithpath";
import { unitOrders } from "./game/orders";
import { membersOf } from "./game/worldchurch";

let failed = 0;
let faithMoves = 0;
const orderCheck = newGame("ledger", "norse");
const settler = orderCheck.units.find((u) => u.ownerId === orderCheck.humanId && u.kind === "settler");
const settlerActs = settler ? unitOrders(orderCheck, settler).map((o) => o.act) : [];
if (!settler || settlerActs.includes("raid") || settlerActs.includes("fortify") || settlerActs.includes("pillage") || settlerActs.includes("wake")) {
  failed += 1;
  console.error("settler was offered an action it cannot take", settlerActs.join(","));
} else {
  console.log("settler orders", settlerActs.join(","));
}
const seeds = ["ledger", "river", "ash", "quill"];
for (const seed of seeds) {
  const g = newGame(seed, "hindustan", "small");
  if (!g.players.every((p) => p.stateFaith.startsWith("folk") || p.stateFaith === "judaism" || p.stateFaith === "samaritan")) {
    failed += 1;
    console.error("a realm did not start in folk", g.players.map((p) => p.stateFaith).join(","));
  }
  const land = g.tiles.filter((t) => !["ocean", "coast", "lake"].includes(t.terrain)).length;
  const coast = g.tiles.filter((t) => t.terrain === "coast").length;
  console.log(`seed ${seed} land ${land} coast ${coast} starts ${g.units.filter((u) => u.kind === "settler").length} camps ${g.camps.length}`);
  try {
    autoplay(g, 55);
  } catch (err) {
    failed += 1;
    console.error("CRASH", seed, err);
    continue;
  }
  console.log(`  turn ${g.turn} victory ${g.victory?.kind ?? "-"} ${g.victory?.text ?? ""}`);
  for (const p of g.players) {
    const cities = citiesOf(g, p.id);
    const pop = cities.reduce((s, c) => s + c.pop, 0);
    console.log(
      `  ${p.stateName || CIV_BY[p.civId]?.name} cities ${cities.length} pop ${pop} tech ${p.techs.length} gold ${Math.round(p.gold)} inf ${p.inflation.toFixed(1)} true ${Math.round(p.order.legitimacy)} seen ${Math.round(p.order.consent)} unr ${p.order.unrest} regime ${p.regime?.id ?? "-"} gen ${p.regime?.generation ?? 1} host ${hostOf(g, p).label} ${hostOf(g, p).fielded}/${hostOf(g, p).cap} met ${p.met.length} war ${p.warWith.length} feudal ${p.order.feudal} dead ${p.eliminated}`,
    );
  }
  const latin = g.churches.find((c) => c.id === "latin");
  const latinMembers = membersOf(g, "latin").map((p) => p.stateName).join(", ") || "-";
  console.log(`  latin rot ${Math.round(latin?.rot ?? 0)} wealth ${Math.round(latin?.wealth ?? 0)} members ${latinMembers}`);
  const moved = g.players.filter((p) => !p.stateFaith.startsWith("folk"));
  console.log(`  folk decay: ${g.players.map((p) => `${p.stateName} ${p.stateFaith} ${Math.round(p.folk?.corruption ?? 0)}/${FOLK_THRESHOLD}`).join("; ")}`);
  if (moved.length) {
    faithMoves += moved.length;
    console.log(`  faith moved: ${moved.map((p) => `${p.stateName} ${p.stateFaith} decay ${Math.round(p.folk?.corruption ?? 0)}`).join("; ")}`);
    for (const p of moved) {
      if ((p.folk?.corruption ?? 0) < FOLK_THRESHOLD) {
        failed += 1;
        console.error("left a folk rite before it decayed", p.stateName, p.folk?.corruption);
      }
    }
  }
  if (!Number.isFinite(g.players[0].gold)) {
    failed += 1;
    console.error("NaN gold");
  }
}
{
  const probe = newGame("host", "zhongyuan");
  autoplay(probe, 2);
  const you = probe.players[0];
  const young = hostOf(probe, you);
  you.order.feudal = true;
  you.order.muster = "elite";
  const fallen = hostOf(probe, you);
  you.order.feudal = false;
  you.order.muster = "mass";
  you.policies.push("command");
  for (const c of citiesOf(probe, you.id)) c.pop = 8;
  const imperial = hostOf(probe, you);
  console.log(`host young ${young.mode} ${young.cap} feudal ${fallen.mode} ${fallen.cap} imperial-ish ${imperial.mode} ${imperial.cap}`);
  if (fallen.cap > 10000) {
    failed += 1;
    console.error("feudal cap exceeded 10k");
  }
  if (imperial.cap < young.cap) {
    failed += 1;
    console.error("central host did not outgrow the young levy");
  }
}
{
  const g = newGame("succession", "francia");
  autoplay(g, 8);
  const you = g.players[0];
  const before = you.policies.slice();
  const text = installSuccessor(g, you, "commons");
  if (you.regime?.id !== "revolution") {
    failed += 1;
    console.error("commons did not install a revolution", you.regime?.id);
  }
  if (you.policies.includes("tradition") || you.policies.includes("command")) {
    failed += 1;
    console.error("successor kept a locked creed", you.policies);
  }
  if (!you.policies.includes("liberty")) {
    failed += 1;
    console.error("revolution did not open Liberty");
  }
  const citiesBefore = citiesOf(g, you.id).length;
  try {
    autoplay(g, 12);
  } catch (err) {
    failed += 1;
    console.error("CRASH after succession", err);
  }
  console.log(`succession ${text}`);
  console.log(`  was policies ${before.join(",") || "-"} now ${you.policies.join(",")} cities ${citiesBefore}->${citiesOf(g, you.id).length} gen ${you.regime?.generation} dead ${you.eliminated} victory ${g.victory?.kind ?? "-"}`);
  if (g.victory?.kind === "defeat" && citiesOf(g, you.id).length > 0) {
    failed += 1;
    console.error("succession was treated as defeat");
  }
}
{
  const fresh = newGame("archive", "hindustan");
  const old = structuredClone(fresh) as typeof fresh & { version: number };
  old.version = 1;
  const you = old.players[0];
  const leg = you.order.legitimacy;
  delete (you.order as { consent?: number }).consent;
  delete (you as { regime?: unknown }).regime;
  delete (you as { nation?: unknown }).nation;
  delete (you as { communities?: unknown }).communities;
  you.order.institutions = [];
  const legacyRaw = JSON.stringify(old);
  const back = migrateGame(old);
  if (!back || back.version !== SAVE_VERSION) {
    failed += 1;
    console.error("migration did not reach the current save version");
  } else if (back.players[0].order.consent !== leg) {
    failed += 1;
    console.error("migration did not keep consent beside the old legitimacy");
  } else if (!back.players[0].regime || !back.players[0].nation || back.players[0].communities.length === 0) {
    failed += 1;
    console.error("migration left a player without regime, nation, or faith");
  } else if (!back.players[0].order.institutions.some((i) => i.id === "university")) {
    failed += 1;
    console.error("migration did not restore institutions");
  } else if (back.cities.length !== fresh.cities.length || back.tiles.length !== fresh.tiles.length) {
    failed += 1;
    console.error("migration dropped map data");
  }
  const box = memoryStore();
  box.setItem("spoc-save-v1", legacyRaw);
  if (!importLegacy(box) || !box.getItem("spoc-save-v1") || !box.getItem("spoc-save-autosave")) {
    failed += 1;
    console.error("legacy save was not copied, or the original key was removed");
  }
  const err = writeSlot(fresh, 1, box);
  const err2 = writeSlot(fresh, 2, box);
  if (err || err2) {
    failed += 1;
    console.error(err || err2);
  }
  deleteSlot(1, box);
  const slots = listSlots(box);
  if (slots.length !== SLOT_COUNT || slots[0].summary || !slots[1].summary || !readSlot(2, box)) {
    failed += 1;
    console.error("slot delete touched another slot", slots.map((s) => s.summary?.name ?? "-").join(","));
  }
  console.log(`saves format ${SAVE_VERSION} slots ${SLOT_COUNT} legacy kept`);
  const norse = TRIBE_BY.norse;
  const saxon = TRIBE_BY.saxon;
  const iberian = TRIBE_BY.iberian;
  const muscovite = TRIBE_BY.muscovite;
  const dClose = culturalDistance(norse, saxon);
  const dMid = culturalDistance(norse, iberian);
  const dFar = culturalDistance(norse, muscovite);
  if (!(dClose < dMid && dMid < dFar)) {
    failed += 1;
    console.error("cultural distance order", dClose, dMid, dFar);
  }
  for (const t of Object.values(TRIBE_BY)) {
    if (!t.faith.startsWith("folk")) {
      failed += 1;
      console.error("tribe does not start folk", t.id, t.faith);
    }
  }
  const kin = companyOf("lombard");
  if (!kin.includes("lombard") || !kin.includes("frankish") || kin.length !== 4) {
    failed += 1;
    console.error("lombard company", kin.join(","));
  }
  const mali = newGame("sahel", "mali");
  if (!mali.players[0].stateFaith.startsWith("folk") || mali.players.length !== 4) {
    failed += 1;
    console.error("mali start", mali.players.map((p) => p.tribeId).join(","));
  }
  try {
    autoplay(mali, 55);
  } catch (err) {
    failed += 1;
    console.error("CRASH mali", err);
  }
  console.log(`distance norse-saxon ${dClose} norse-iberian ${dMid} norse-muscovite ${dFar} mali turn ${mali.turn} mali faith ${mali.players.map((p) => p.stateFaith).join(",")}`);
  const maliMoved = mali.players.filter((p) => !p.stateFaith.startsWith("folk"));
  console.log(`  sahel folk decay: ${mali.players.map((p) => `${p.stateName} ${p.stateFaith} ${Math.round(p.folk?.corruption ?? 0)}/${FOLK_THRESHOLD}`).join("; ")}`);
  faithMoves += maliMoved.length;
  if (maliMoved.length) console.log(`  sahel faith moved: ${maliMoved.map((p) => `${p.stateName} ${p.stateFaith} decay ${Math.round(p.folk?.corruption ?? 0)}`).join("; ")}`);
  for (const p of maliMoved) {
    if ((p.folk?.corruption ?? 0) < FOLK_THRESHOLD) {
      failed += 1;
      console.error("sahel left folk before decay", p.stateName, p.folk?.corruption);
    }
  }
}
{
  const g = newGame("reform", "frankish");
  try {
    autoplay(g, 25);
    const early = g.churches.find((c) => c.id === "latin");
    console.log(`  turn 25 latin rot ${Math.round(early?.rot ?? 0)} members ${membersOf(g, "latin").map((p) => p.stateName).join(", ") || "-"}`);
    console.log(`  turn 25 folk decay: ${g.players.map((p) => `${p.stateName} ${p.stateFaith} ${Math.round(p.folk?.corruption ?? 0)}/${FOLK_THRESHOLD}`).join("; ")}`);
    autoplay(g, 25);
    const mid = g.churches.find((c) => c.id === "latin");
    console.log(`  turn 50 latin rot ${Math.round(mid?.rot ?? 0)} wave ${mid?.wave ?? false} members ${membersOf(g, "latin").map((p) => p.stateName).join(", ") || "-"}`);
    autoplay(g, 50);
  } catch (err) {
    failed += 1;
    console.error("CRASH reform run", err);
  }
  const latin = g.churches.find((c) => c.id === "latin");
  const touched = g.players.filter((p) => p.stateFaith === "protestant" || p.faithCrisis === "settled" || p.communities.some((c) => c.id === "protestant" && c.share > 0));
  console.log(`reform run turn ${g.turn} latin rot ${Math.round(latin?.rot ?? 0)} wave ${latin?.wave ?? false} members ${membersOf(g, "latin").map((p) => p.stateName).join(", ") || "-"}`);
  for (const p of g.players) console.log(`  ${p.stateName} ${p.stateFaith} crisis ${p.faithCrisis || "-"}`);
  if (g.players.some((p) => !p.stateFaith.startsWith("folk"))) faithMoves += 1;
  if (touched.length < 2) {
    failed += 1;
    console.error("expected a multi-realm Reformation", touched.map((p) => p.stateName).join(","));
  } else {
    console.log(`  reformation across ${touched.map((p) => p.stateName).join(", ")}`);
  }
}
if (!faithMoves) {
  failed += 1;
  console.error("no AI faith progression in the 55-turn runs");
}
if (failed) {
  throw new Error(`${failed} failures`);
}
console.log("sim ok");
