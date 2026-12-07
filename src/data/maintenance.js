import { maintenanceDetail } from "../js/utils/maintenance.js"
import { formatCountdown } from "../js/utils/time.js"
import { readData } from "../render/html.js"

export const sources = ["js/data/lodestone.json"]

/**
 * @param {number} ms
 * @returns {string} "Tue 13 Oct, 08:00", in UTC, the script swaps it for the visitor's own time
 */
const utc = (ms) => new Date(ms).toLocaleString("en-GB", {
  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"
})

/** A bar for each maintenance that hasn't ended as of the build, see partials/maintenance.html */
export default () => {
  const now = Date.now()
  const bars = readData("lodestone.json").maintenance.filter((m) => m.end > now).map((m) => {
    const started = m.start <= now
    return {
      class: started ? "maintenance on" : "maintenance",
      url: m.url,
      start: m.start,
      end: m.end,
      // "All Worlds Maintenance (Oct. 12-13)", the bar gives the dates
      name: m.name.replace(/\s*\([^)]*\)$/, ""),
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
  return { bars }
}
