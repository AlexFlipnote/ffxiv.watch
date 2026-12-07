import { formatCountdown, setText, setTime } from "./time.js"

export const MAINTENANCE_AHEAD = 7 * 24 * 60 * 60 * 1000

// The codes the region pickers use
const REGIONS = { "japan": "JP", "north america": "NA", "europe": "EU", "oceania": "OCE" }

/**
 * @param {string} where "Japan, North America, and Europe Data Centres"
 * @returns {string} "JP, NA, EU", or as it is when it names something else
 */
export function shortWhere(where) {
  const names = where.replace(/\s*data cent(?:re|er)s?$/i, "").split(/\s*,\s*(?:and\s+)?|\s+and\s+/)
  const codes = names.map((name) => REGIONS[name.toLowerCase()])
  return codes.every(Boolean) ? codes.join(", ") : where
}

/**
 * @param {{ patch?: string, where?: string }} maintenance One of lodestone.json's maintenance
 * @returns {string} Like "Patch 7.5 · OCE"
 */
export const maintenanceDetail = ({ patch, where }) => [patch && `Patch ${patch}`, where && shortWhere(where)].filter(Boolean).join(" · ")

/**
 * @returns {(now: number) => void} Updates the bars of partials/maintenance.html, removing each once it's over
 */
export function maintenanceBars() {
  let bars = [...document.querySelectorAll(".maintenance")].map((el) => {
    const [startTime, endTime] = el.querySelectorAll(".maintenance-when time")
    return {
      el,
      start: +el.dataset.start,
      end: +el.dataset.end,
      startTime,
      endTime,
      state: el.querySelector(".maintenance-countdown .detail-state"),
      countdown: el.querySelector(".maintenance-countdown strong")
    }
  })

  return (now) => {
    const date = new Date(now)
    bars = bars.filter((bar) => {
      if (bar.end <= now) {
        bar.el.remove()
        return false
      }
      const started = bar.start <= now
      bar.el.hidden = !started && bar.start - now >= MAINTENANCE_AHEAD
      if (bar.el.hidden) return true
      bar.el.classList.toggle("on", started)
      setTime(bar.startTime, new Date(bar.start), date)
      setTime(bar.endTime, new Date(bar.end), date, { from: new Date(bar.start) })
      setText(bar.state, started ? "Back in" : "Starts in")
      setText(bar.countdown, formatCountdown((started ? bar.end : bar.start) - now))
      return true
    })
  }
}
