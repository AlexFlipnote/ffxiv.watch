import {
  alarmFor, chip, detailTimer, doneButton, etWindows, expansionOptions, facts, gameName, gameText, howOften,
  html, listRow, listRows, locationFacts, mapFigure, pager, readData,
  readExpansions, slug
} from "./html.js"
import { ogIcon } from "./og.js"
import { coordinates } from "../js/utils/map.js"
import { gameIcon } from "../js/utils/images.js"

export const vistaUrl = (vista) => `/sightseeing/${slug(vista.name)}/`

export const vistaNumber = (vista) => `#${String(vista.number).padStart(3, "0")}`

/**
 * The numbers start over each expansion, so the done checks keep them as this instead.
 * @param {number} expansion Its place in sightseeing.json
 * @param {{ number: number }} vista
 * @returns {number} 112 for Heavensward's #012
 */
const vistaId = (expansion, vista) => expansion * 100 + vista.number

/**
 * @param {{ quest: string, after: string[], vistas?: number }} unlock
 * @returns {string} "Sights of the First, which needs A and B first"
 */
function unlockText(unlock) {
  const needs = [...unlock.after, unlock.vistas && `vistas #001 to ${vistaNumber({ number: unlock.vistas })}`].filter(Boolean)
  return `${unlock.quest}${needs.length ? `, which needs ${needs.join(" and ")} first` : ""}`
}

/**
 * unlockText for the page, the quests' names left untranslated.
 * @param {{ quest: string, after: string[], vistas?: number }} unlock
 * @returns {import("./html.js").Html}
 */
function unlockHtml(unlock) {
  const needs = [...unlock.after.map(gameName), unlock.vistas && `vistas #001 to ${vistaNumber({ number: unlock.vistas })}`].filter(Boolean)
  return html`${gameName(unlock.quest)}${needs.length > 0 && html`, which needs ${needs.map((n, i) => html`${i > 0 && " and "}${n}`)} first`}`
}

/**
 * @param {string} emote "Lookout"
 * @param {{ emoteCommand?: string }} text Its entry in sightseeing-text.json
 * @returns {import("./html.js").Html} "Lookout /lookout", the command dimmed
 */
const emoteFact = (emote, text) => html`${gameName(emote)}${text.emoteCommand && html` <span class="emote-command" translate="no">${text.emoteCommand}</span>`}`

/**
 * @param {object} vista
 * @returns {import("./html.js").Html[]}
 */
const vistaTags = (vista) => [
  chip(gameName(vista.emote)),
  ...(vista.weather ?? []).map((w) => chip(w, "chip-accent")),
  vista.level && chip(`Lv.${vista.level}`),
  vista.unlock && chip("Quest", "chip-warning", `Unlocked by the quest ${unlockText(vista.unlock)}`)
]

/**
 * @param {object} vista
 * @returns {string} When it can be logged: "08:00 - 12:00 ET, in Fair Skies"
 */
function vistaWhen(vista) {
  const weather = vista.weather && `in ${vista.weather.join(" or ")}`
  if (vista.times) return [etWindows(vista.times), weather].filter(Boolean).join(", ")
  return weather ? `Any time, ${weather}` : "Any time, any weather"
}

/**
 * @param {number} id From vistaId
 * @param {string} key See listRow
 * @param {object} vista
 * @param {number} [icon] Its emote's, for the alarm list
 * @returns {import("./html.js").Html}
 */
const vistaRow = (id, key, vista, icon) => listRow(key, vista, html`
    <div class="vista-name">${doneButton(id)}<span class="vista-number">${vistaNumber(vista)}</span><strong><a href="${vistaUrl(vista)}" translate="no">${vista.name}</a></strong></div>
    <div class="tags">${vistaTags(vista)}</div>`, (vista.times || vista.weather) && icon)

/**
 * @returns {object} Every vista's row and link for /sightseeing/, see listRows, and the expansion a first visit shows, its
 * data is preloaded
 */
export function vistaList() {
  const expansions = readExpansions("sightseeing")
  const index = new Map(expansions.map((e, i) => [e.file, i]))
  const text = readData("sightseeing-text.json")
  const row = (key, vista) => vistaRow(vistaId(index.get(key.split(":")[0]), vista), key, vista, text[vista.name].emoteIcon)
  // A Realm Reborn's are the only ones with times and weather
  const defaultExpansion = expansions[0].file
  return {
    ...listRows("sightseeing", expansions, defaultExpansion, (vista) => vista.number, row, (vista) => [{ url: vistaUrl(vista), name: vista.name }]),
    defaultExpansion,
    expansionOptions: expansionOptions(expansions, defaultExpansion),
    sources: ["js/data/sightseeing.json", "js/data/sightseeing"]
  }
}

/**
 * @param {{ vista: object, expansion: { name: string } } | undefined} entry
 * @param {{ name: string }} current The page's expansion
 * @returns {{ url: string, text: string } | null} Where the pager links to, the expansion's name when it's another one's
 */
const pagerTo = (entry, current) => entry && {
  url: vistaUrl(entry.vista),
  text: `${entry.expansion === current ? "" : `${entry.expansion.name} `}${vistaNumber(entry.vista)} ${entry.vista.name}`
}

/** @returns {object[]} A page per vista, see [vista].data.js */
export function vistaPages() {
  const text = readData("sightseeing-text.json")

  // One list, so the pager carries on into the next expansion
  const all = readExpansions("sightseeing").flatMap((expansion, e) => expansion.entries.map((vista) => ({ vista, expansion, id: vistaId(e, vista) })))

  return all.map(({ vista, expansion, id }, i) => {
    const { name } = vista
    const timed = vista.times || vista.weather
    const when = vistaWhen(vista)

    return {
      slug: slug(name),
      name,
      ...ogIcon(text[name].emoteIcon, `${vista.emote} emote`),
      title: `${name}: FFXIV Sightseeing Log ${vistaNumber(vista)}`,
      description: `FFXIV ${expansion.name} sightseeing log ${vistaNumber(vista)}, ${name}: use the ${vista.emote} emote in ${vista.zone}${vista.map ? ` at ${coordinates(vista.map)}` : ""}${timed ? `, ${when}` : ""}.`,
      content: html`
<section class="detail-card vista-card${vista.map ? " has-map" : ""}">
  <div class="detail-top">
    <header class="detail-header">
      <div class="item-heading">
        ${text[vista.name].emoteIcon && html`<img class="item-icon" src="${gameIcon(text[vista.name].emoteIcon)}" alt="${vista.emote} emote" width="44" height="44">`}
        <div>
          <p class="detail-kicker">${gameName(expansion.name)} sightseeing log ${vistaNumber(vista)}</p>
          <div class="detail-title-row"><h1 class="detail-title" translate="no">${name}</h1>${doneButton(id, name)}</div>
        </div>
      </div>
      <blockquote class="detail-quote">${gameText(text[vista.name].impression)}</blockquote>
      <div class="detail-text">${gameText(text[vista.name].description)}</div>
    </header>
    <div class="tags">${vistaTags(vista)}</div>
  </div>
  ${vista.map && mapFigure(vista, `${name}: use the ${vista.emote} emote here`)}
  ${detailTimer(timed ? JSON.stringify({ zone: vista.zone, times: vista.times, weather: vista.weather }) : null, when, timed && howOften(vista, "Up"), alarmFor(`vista:${id}`, name, vista, text[vista.name].emoteIcon))}
  ${facts([["Emote", vista.emote && emoteFact(vista.emote, text[vista.name])], ...locationFacts(vista), ["Level", vista.level], ["Unlocked by", vista.unlock && unlockHtml(vista.unlock)]])}
</section>
${pager(pagerTo(all[i - 1], expansion), pagerTo(all[i + 1], expansion), "Previous and next vista")}`,
      sources: ["js/data/sightseeing-text.json", ...new Set([all[i - 1], all[i], all[i + 1]].filter(Boolean).map((e) => `js/data/sightseeing/${e.expansion.file}.json`))]
    }
  })
}
