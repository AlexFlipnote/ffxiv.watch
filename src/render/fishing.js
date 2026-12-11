import {
  alarmFor, chip, collectableChip, detailTimer, doneButton,
  etWindows, expansionOptions, facts,
  gameName, gameText, howOften, html, listRow, listRows,
  locationFacts, mapFigure, pager, readData, readExpansions,
  scripCard, slug, spanText, xivIcon
} from "./html.js"
import { ogIcon } from "./og.js"
import { coordinates } from "../js/utils/map.js"
import { CYCLE, nextVoyageTo } from "../js/utils/voyages.js"
import { gameIcon } from "../js/utils/images.js"

const DATA_SOURCES = ["js/data/fishing.json", "js/data/fishing"]

/**
 * @param {{ name: string }} fish
 * @returns {string} "/fishing/cinder-surprise/"
 */
export const fishUrl = (fish) => `/fishing/${slug(fish.name)}/`

/**
 * @param {number} id
 * @param {object} info fishing-items.json
 * @returns {import("./html.js").Html} Its icon, small, for the bait
 */
const baitIcon = (id, info) => html`<img class="bait-icon" src="${gameIcon(info[id].icon)}" alt="" width="24" height="24">`

// The icons of what the facts name, saved next to the item icons: Action.Icon of the fishing actions, and Item.Icon of
// the folklore tomes, which all share one
export const FACT_ICONS = {
  "Powerful Hookset": 1115,
  "Precision Hookset": 1116,
  "Fish Eyes": 1112,
  "Snagging": 1109,
  "Ambitious Lure": 1146,
  "Modest Lure": 1147,
  "Folklore": 26164
}

/**
 * @param {string} name A key of FACT_ICONS
 * @param {any} text What the fact says next to it
 * @returns {import("./html.js").Html}
 */
const withIcon = (name, text) => html`<span class="bait-step"><img class="bait-icon" src="${gameIcon(FACT_ICONS[name])}" alt="" width="24" height="24">${text}</span>`

/**
 * @param {"light" | "medium" | "heavy"} tug
 * @returns {import("./html.js").Html} The game's ! to !!! over the character's head, then the word
 */
export const tugMarks = (tug) => html`<span class="bait-step"><span class="tug" aria-hidden="true">${Array.from({ length: { light: 1, medium: 2, heavy: 3 }[tug] }, () => html`<i></i>`)}</span>${tug[0].toUpperCase() + tug.slice(1)}</span>`

/** @returns {boolean} Bites only at some times or in some weather */
const isTimed = (fish) => Boolean(fish.times || fish.weather || fish.previousWeather)

/** @returns {string} "Rain or Showers" */
const either = (list) => list.join(" or ")

/**
 * @param {object} fish
 * @returns {string | null} "Fog", "Fog after Clouds" when it needs a weather before, null when any weather works
 */
function weatherText(fish) {
  if (!fish.weather && !fish.previousWeather) return null
  if (!fish.previousWeather) return either(fish.weather)
  return `${fish.weather ? either(fish.weather) : "Any weather"} after ${either(fish.previousWeather)}`
}

/**
 * @param {object} fish
 * @returns {string} When it bites, after "Bites": "08:00 - 10:00 ET, in Fog after Clouds", "any time"
 */
function whenText(fish) {
  const weather = fish.weather && `in ${either(fish.weather)}`
  const previous = fish.previousWeather && `after ${either(fish.previousWeather)}`
  const conditions = [weather, previous].filter(Boolean).join(" ")
  if (fish.times) return [etWindows(fish.times), conditions].filter(Boolean).join(", ")
  return conditions ? `any time, ${conditions}` : "any time"
}

/**
 * @param {number} patch
 * @returns {string} "Patch 5.0", "Patch 6.55"
 */
const patchText = (patch) => `Patch ${Number.isInteger(patch) ? patch.toFixed(1) : patch}`

/** @returns {string} "Glowworm > Wahoo", a step that can be one of several as "A/B" */
const baitText = (fish) => fish.bait.map((step) => step.map((b) => b.name).join("/")).join(" > ")

/** @returns {string} "3x Little Thalaos and 2x Wahoo" */
const predatorText = (fish) => fish.predators.map((p) => `${p.count}x ${p.name}`).join(" and ")

/**
 * @param {number} seconds
 * @returns {string} "5 minutes 50 seconds"
 */
function duration(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return [m && `${m} minute${m === 1 ? "" : "s"}`, s && `${s} second${s === 1 ? "" : "s"}`].filter(Boolean).join(" ")
}

/**
 * @param {object} fish
 * @returns {string | null} JSON for js/utils/windows.js to work its windows out from, null when it bites any time
 */
const windowData = (fish) => isTimed(fish)
  ? JSON.stringify({ zone: fish.zone, times: fish.times, weather: fish.weather, previousWeather: fish.previousWeather })
  : null

/**
 * @param {object} fish
 * @returns {import("./html.js").Html[]}
 */
const fishTags = (fish) => [
  fish.big && chip("Big fish", "chip-gold"),
  // An ocean fish's level is the boat's 1, its stop says more
  fish.ocean
    ? [fish.ocean.blue && chip(fish.ocean.time ? `Blue fish, ${fish.ocean.time}` : "Blue fish", "chip-gold"), chip("Ocean fishing", "chip-accent")]
    : chip(`${fish.method === "Spearfishing" ? "Spearfishing" : "Fisher"} Lv.${fish.level}`),
  weatherText(fish) && chip(weatherText(fish), "chip-accent", `Bites ${whenText(fish)}`),
  fish.predators && chip("Intuition", "chip-warning", `Catch ${predatorText(fish)} first`),
  fish.folklore && chip(gameName(fish.folklore))
]

/**
 * @param {string} key See listRow
 * @param {object} fish
 * @param {object} info fishing-items.json
 * @returns {import("./html.js").Html}
 */
const fishRow = (key, fish, info) => listRow(key, fish, html`
    <div class="gathering-items"><span class="done-entry">${doneButton(fish.id)}<a class="gathering-item" href="${fishUrl(fish)}"><strong translate="no">${fish.name}</strong>${collectableChip(fish)}</a></span></div>
    <div class="tags">${fishTags(fish)}</div>`, (isTimed(fish) || fish.ocean) && info[fish.id].icon)

/**
 * @returns {object} Every fish's row and link for /fishing/, see listRows, and the expansion a first visit shows, its
 * data is preloaded
 */
export function fishList() {
  const expansions = readExpansions("fishing")
  const defaultExpansion = expansions.at(-1).file
  const info = readData("fishing-items.json")
  return {
    ...listRows("fishing", expansions, defaultExpansion, (fish) => fish.id, (key, fish) => fishRow(key, fish, info), (fish) => [{ url: fishUrl(fish), name: fish.name }]),
    defaultExpansion,
    expansionOptions: expansionOptions(expansions, defaultExpansion),
    sources: DATA_SOURCES
  }
}

/**
 * @param {object} fish
 * @returns {{ title: string, description: string }}
 */
function fishSeo(fish) {
  const timed = isTimed(fish)
  // An ocean fish's zone is the boat, its stop and the time of day there say where
  const where = fish.ocean
    ? `FFXIV ocean fishing: ${fish.spot}, at ${fish.ocean.stop}${fish.ocean.time ? ` at ${fish.ocean.time.toLowerCase()}` : ""}`
    : `FFXIV: ${fish.spot ? `${fish.spot}, ` : ""}${fish.zone}${fish.map ? ` (${coordinates(fish.map)})` : ""}`
  const extras = [
    fish.bait ? `, with ${baitText(fish)}` : "",
    timed ? `, bites ${whenText(fish)}` : "",
    fish.hookset && fish.tug ? `, ${fish.hookset} Hookset on a ${fish.tug} tug` : "",
    // Fill out what's left for fish with no bait or window, so Google doesn't write its own snippet for them
    !timed && !fish.ocean ? ", bites any time" : "",
    fish.ocean && !fish.ocean.time ? ", bites on every voyage that stops there, at any time of day" : "",
    fish.ocean ? "" : `, ${fish.method === "Spearfishing" ? "Spearfishing" : "Fisher"} Lv.${fish.level}`,
    fish.aetheryte ? `, nearest aetheryte ${fish.aetheryte.name}` : "",
    fish.gig ? `, ${fish.gig} gig` : ""
  ]
  const text = extras.reduce((out, extra) => (out + extra).length < 159 ? out + extra : out, `Where to catch ${fish.name} in ${where}`)
  return {
    // An ocean fish's times are its voyages'
    title: `${fish.name}: FFXIV ${fish.big ? "Big Fish" : "Fish"} Location${timed || fish.ocean ? " & Times" : ""}`,
    description: `${text}.`
  }
}

/**
 * @param {object} fish
 * @param {Map<number, object>} paged Fish with a page of their own, by id
 * @param {object} info fishing-items.json
 * @returns {import("./html.js").Html} The catch path, each step with its icon, a fish with a page linked
 */
const baitPath = (fish, paged, info) => html`<span class="bait-path">${fish.bait.map((step, i) => html`${i > 0 && html`<span class="bait-arrow" role="img" aria-label="then">›</span>`}${step.map((b, j) => html`${j > 0 && " or "}<span class="bait-step">${baitIcon(b.id, info)}${paged.has(b.id) ? html`<a href="${fishUrl(b)}" translate="no">${b.name}</a>` : gameName(b.name)}</span>`)}`)}</span>`

/**
 * @param {object} [fish] A fish needed for intuition
 * @returns {import("./html.js").Html | undefined} When it's next up, filled in by js/utils/detail.js, as it often has
 * its own window to catch it in before the big one's
 */
const predatorWindow = (fish) => fish && isTimed(fish) && html`<span class="window-hint" data-window="${windowData(fish)}"></span>`

/**
 * @param {object} fish
 * @param {Map<number, object>} paged
 * @param {object} info
 * @param {string} expansion
 * @returns {import("./html.js").Html} The header, with how to catch it next to it
 */
function fishIntro(fish, paged, info, expansion) {
  const howTo = [
    ["Bait", fish.bait && baitPath(fish, paged, info)],
    ["Gig", fish.gig],
    ["Hookset", fish.hookset && withIcon(`${fish.hookset} Hookset`, gameName(fish.hookset))],
    ["Tug", fish.tug && tugMarks(fish.tug)],
    ["Lure", fish.lure && withIcon(`${fish.lure} Lure`, gameName(fish.lure))],
    ["Fish Eyes", fish.fishEyes && withIcon("Fish Eyes", "Lets it bite outside its times")],
    ["Snagging", fish.snagging && withIcon("Snagging", "Needed")],
    ["Folklore", fish.folklore && withIcon("Folklore", gameName(fish.folklore))]
  ]

  return html`
<div class="item-intro">
  <header class="detail-header">
    <div class="item-heading">
      <img class="item-icon" src="${gameIcon(info[fish.id].icon)}" alt="${fish.name} icon" width="44" height="44">
      <div>
        <p class="detail-kicker">${[
    fish.big ? "Big fish" : fish.method === "Spearfishing" ? "Spearfishing" : "Fish",
    info[fish.id].category,
    `Item level ${info[fish.id].level}`,
    fish.patch && patchText(fish.patch)
  ].filter(Boolean).join(" · ")}</p>
        <div class="detail-title-row"><h1 class="detail-title" translate="no">${fish.name}</h1>${doneButton(fish.id, fish.name)}</div>
      </div>
    </div>
    <div class="detail-text">${gameText(info[fish.id].description ?? "")}</div>
    <div class="tags">${fishTags(fish)}${fish.collectable && chip(html`${xivIcon("collectable")} Collectable`, "chip-accent")}${chip(gameName(expansion))}</div>${scripCard(info[fish.id].scrips)}
  </header>
  ${howTo.some(([, value]) => value) && html`<section class="item-about">
    <h2 class="detail-subtitle">How to catch it</h2>
    ${facts(howTo)}
  </section>`}
</div>`
}

/**
 * @param {object[]} list
 * @param {object} info fishing-items.json
 * @returns {import("./html.js").Html}
 */
const fishLinks = (list, info) => html`<span class="detail-list">${list.map((f) => html`<span class="bait-step">${baitIcon(f.id, info)}<a href="${fishUrl(f)}" translate="no">${f.name}</a></span>`)}</span>`

/**
 * Where it bites: its timer and spot, next to the map.
 * @param {object} fish
 * @param {object} info fishing-items.json
 * @param {object[]} others The other fish at its spot
 * @param {Map<number, object>} paged
 * @returns {import("./html.js").Html}
 */
function spotCard(fish, info, others, paged) {
  // Split by tug so no fish is listed twice, with no tug to go by they all stay in "Also here"
  const shared = fish.tug ? others.filter((f) => f.tug === fish.tug) : []
  const rest = others.filter((f) => !shared.includes(f))
  return html`
<section class="detail-card gathering-node${fish.map ? " has-map" : ""}">
  ${fish.map && mapFigure(fish, fish.name)}
  ${fish.ocean ? oceanTimer(fish, info) : detailTimer(windowData(fish), isTimed(fish) ? `Bites ${whenText(fish)}` : "Bites any time", isTimed(fish) && howOften(fish, "Bites"), alarmFor(`fish:${fish.id}`, fish.name, fish, info[fish.id].icon))}
  ${facts([
    ...oceanFacts(fish),
    // Next to the timer, as it's caught before the window
    ["Intuition", fish.predators && html`<span class="bait-path">Catch ${fish.predators.map((p, i) => html`${i > 0 && " and "}${p.count}x <span class="bait-step">${baitIcon(p.id, info)}${paged.has(p.id) ? html`<a href="${fishUrl(p)}" translate="no">${p.name}</a>` : gameName(p.name)}</span> ${predatorWindow(paged.get(p.id))}`)} first${fish.intuition && `, it lasts ${duration(fish.intuition)}`}</span>`],
    ...locationFacts(fish),
    ["Also bites at", info[fish.id].alsoAt && html`<span class="detail-list">${info[fish.id].alsoAt.map((s) => html`<span translate="no">${s}</span>`)}</span>`],
    ["Also same tug", fish.tug && (shared.length ? fishLinks(shared, info) : `None, every ${fish.tug} tug here is this fish`)],
    ["Also here", rest.length && fishLinks(rest, info)]
  ])}
</section>`
}

/**
 * How often a voyage gets to its stop, over the schedule's 12 days, which then repeat.
 * @param {import("../js/utils/voyages.js").OceanStop} ocean
 * @returns {string} "6 voyages in every 12 days get there at night: one every 2 days on average, ..."
 */
function voyagesOften(ocean) {
  const starts = []
  for (let w = nextVoyageTo(ocean, 0); w && w.start < CYCLE; w = nextVoyageTo(ocean, w.end)) starts.push(w.start)
  // Round the end into the start of the next 12 days
  const waits = starts.map((start, i) => (starts[i + 1] ?? starts[0] + CYCLE) - start)
  const average = waits.every((w) => w === waits[0]) ? "" : " on average"
  const longest = average && `, the longest wait is ${spanText(Math.max(...waits))}`
  return `${starts.length} voyages in every 12 days get there${ocean.time ? ` at ${ocean.time.toLowerCase()}` : ""}: one every ${spanText(CYCLE / starts.length)}${average}${longest}. The times are when boarding opens, for 15 minutes.`
}

/**
 * An ocean fish bites on the voyages that get to its stop, at the time of day it needs there, which the schedule says.
 * The spectral current and the weather on board are down to luck.
 * @param {object} fish
 * @param {object} info fishing-items.json
 * @returns {import("./html.js").Html}
 */
const oceanTimer = (fish, info) => detailTimer(
  JSON.stringify({ ocean: { stop: fish.ocean.stop, time: fish.ocean.time } }),
  fish.ocean.time
    ? html`Bites on voyages that reach ${gameName(fish.ocean.stop)} at ${fish.ocean.time.toLowerCase()}`
    : html`Bites on every voyage that stops at ${gameName(fish.ocean.stop)}`,
  voyagesOften(fish.ocean),
  alarmFor(`fish:${fish.id}`, fish.name, fish, info[fish.id].icon)
)

/**
 * @param {object} fish
 * @returns {[string, any][]} Where on the voyage it bites, for an ocean fish
 */
const oceanFacts = (fish) => fish.ocean ? [
  ["Stop", html`<a href="/ocean-fishing/#${slug(fish.ocean.stop)}" translate="no">${fish.ocean.stop}</a>`],
  ["Bites", fish.ocean.spectral ? "In the spectral current" : "Outside the spectral current"],
  ["Voyages", html`<a href="/ocean-fishing/">The next voyages and the time of day at each stop</a>`]
] : []

/** @returns {object[]} A page per fish, see [fish].data.js */
export function fishPages() {
  const info = readData("fishing-items.json")
  const expansions = readExpansions("fishing")
  const paged = new Map(expansions.flatMap((e) => e.entries.map((f) => [f.id, f])))
  // In the list's order, by zone, so the pager goes to the fish nearby
  const all = expansions.flatMap((expansion) => expansion.entries.map((fish) => ({ fish, expansion })))
  const atSpot = Map.groupBy(all, (e) => `${e.fish.zone}|${e.fish.spot ?? ""}`)
  const pagerTo = (entry) => entry && { url: fishUrl(entry.fish), text: entry.fish.name }
  // The list groups fish by zone, a fish added to an older zone later is from the expansion of its patch: 6.3 is Endwalker
  const releasedIn = (fish, expansion) => (fish.patch && expansions[Math.floor(fish.patch) - 2]?.name) || expansion.name

  return all.map(({ fish, expansion }, i) => ({
    slug: slug(fish.name),
    name: fish.name,
    ...fishSeo(fish),
    ...ogIcon(info[fish.id].icon, fish.name),
    content: html`${fishIntro(fish, paged, info, releasedIn(fish, expansion))}${spotCard(fish, info, atSpot.get(`${fish.zone}|${fish.spot ?? ""}`).map((e) => e.fish).filter((f) => f !== fish), paged)}
${pager(pagerTo(all[i - 1]), pagerTo(all[i + 1]), "Previous and next fish")}`,
    sources: ["js/data/fishing-items.json", ...new Set([all[i - 1], all[i], all[i + 1]].filter(Boolean).map((e) => `js/data/fishing/${e.expansion.file}.json`))]
  }))
}
