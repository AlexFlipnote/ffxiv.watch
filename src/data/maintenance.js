import { maintenanceDetail } from "../js/utils/maintenance.js"
import { formatCountdown, formatIn } from "../js/utils/time.js"
import { readData } from "../render/html.js"

export const sources = ["js/data/lodestone.json"]

/**
 * @param {number} ms
 * @returns {string} "Tue 13 Oct, 08:00", in UTC, the script swaps it for the visitor's own time
 */
const utc = (ms) => new Date(ms).toLocaleString("en-GB", {
  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"
})

/**
 * @param {string} name "All Worlds Maintenance (Oct. 12-13)"
 * @returns {string} Without the dates, the bar and the card give them
 */
const shortName = (name) => name.replace(/\s*\([^)]*\)$/, "")

/**
 * @param {number} ms
 * @returns {string} "24h", "1h 20m" or "40m"
 */
function duration(ms) {
  const m = Math.round(ms / 60_000)
  const h = Math.floor(m / 60)
  if (!h) return `${m}m`
  return m % 60 ? `${h}h ${m % 60}m` : `${h}h`
}

/**
 * A maintenance as the maintenance page's cards show it, see partials/event-card.html. js/maintenance.js keeps it up
 * to date.
 * @param {object} m One of lodestone.json's maintenance
 * @param {number} now
 * @returns {object}
 */
function card(m, now) {
  const [state, countdown] = m.end <= now ? ["Ended", `${formatIn(now - m.end)} ago`]
    : m.start <= now ? ["Back in", formatCountdown(m.end - now)]
      : ["Starts in", formatCountdown(m.start - now)]
  return {
    ...m,
    name: shortName(m.name),
    endData: m.end,
    untilData: "",
    startIso: new Date(m.start).toISOString(),
    startText: utc(m.start),
    endIso: new Date(m.end).toISOString(),
    endText: utc(m.end),
    lead: [maintenanceDetail(m), `${duration(m.end - m.start)} long`].filter(Boolean).join(" · "),
    state,
    countdown
  }
}

/**
 * A bar for each maintenance that hasn't ended as of the build, see partials/maintenance.html, and the maintenance
 * page's cards: those same ones and the last that has ended.
 */
export default () => {
  const now = Date.now()
  const data = readData("lodestone.json")
  const upcoming = data.maintenance.filter((m) => m.end > now)
  const last = data.lastMaintenance
  const bars = upcoming.map((m) => {
    const started = m.start <= now
    return {
      class: started ? "maintenance on" : "maintenance",
      url: m.url,
      start: m.start,
      end: m.end,
      name: shortName(m.name),
      detail: maintenanceDetail(m),
      where: m.where ?? "",
      startIso: new Date(m.start).toISOString(),
      startText: utc(m.start),
      endIso: new Date(m.end).toISOString(),
      endText: `${utc(m.end)} UTC`,
      state: started ? "Back in" : "Starts in",
      countdown: formatCountdown((started ? m.end : m.start) - now)
    }
  })
  return {
    bars,
    upcoming: upcoming.map((m) => card(m, now)),
    anyUpcoming: upcoming.length > 0,
    last: last.map((m) => card(m, now)),
    anyLast: last.length > 0
  }
}
