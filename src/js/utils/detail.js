import "./navbar.js"
import { alarmBell } from "./alarmBells.js"
import { doneChecks } from "./done.js"
import { festivalOn } from "./forecast.js"
import { openMap } from "./mapModal.js"
import { everyTick, setCountdown, setText, setTime } from "./time.js"

/**
 * @typedef {object} WindowSource What a timer on a detail page works its windows out with
 * @property {(now: number) => import("./listing.js").Window} current Called every tick, so keep it cheap
 * @property {(from: number) => import("./listing.js").Window} after The next window ending after `from`, called
 * only when the list needs redrawing
 */

/**
 * Wires up the .detail-timer elements from src/render/html.js: a countdown to the next window, and the next few in the
 * visitor's time.
 * @param {(data: object) => WindowSource} windowsOf Gets the element's data-window, parsed
 * @returns {(now: number) => void} Redraws them, call it every tick
 */
function detailTimers(windowsOf) {
  const timers = [...document.querySelectorAll(".detail-timer[data-window]")].map((el) => ({
    el,
    ...windowsOf(JSON.parse(el.dataset.window)),
    state: el.querySelector(".detail-state"),
    countdown: el.querySelector(".detail-countdown"),
    list: el.querySelector(".detail-upcoming"),
    // As many as the build's empty rows
    size: el.querySelector(".detail-upcoming").children.length,
    listed: []
  }))

  /**
   * @param {object} timer
   * @param {import("./listing.js").Window} first The window up now or next, the list starts with it
   */
  function relist(timer, first) {
    timer.listed = [first]
    while (timer.listed.length < timer.size) {
      const next = timer.after(timer.listed.at(-1).end)
      if (!next) break
      timer.listed.push(next)
    }

    timer.list.replaceChildren(...timer.listed.map(() => {
      const li = document.createElement("li")
      li.append(document.createElement("time"), " - ", document.createElement("time"))
      return li
    }))
  }

  return (now) => {
    const date = new Date(now)
    for (const timer of timers) {
      const w = timer.current(now)
      if (!w) {
        timer.el.classList.remove("detail-open")
        setText(timer.state, "Nothing in the next 30 days")
        setText(timer.countdown, "")
        if (timer.listed.length) {
          timer.listed = []
          timer.list.replaceChildren()
        }
        continue
      }

      timer.el.classList.toggle("detail-open", w.open)
      setText(timer.state, w.open ? "Up now, ends in" : "Up in")
      setCountdown(timer.countdown, (w.open ? w.end : w.start) - now)

      if (timer.listed[0]?.start !== w.start) relist(timer, w)
      timer.listed.forEach((listed, i) => {
        const [from, to] = timer.list.children[i].querySelectorAll("time")
        const start = new Date(listed.start)
        setTime(from, start, date)
        setTime(to, new Date(listed.end), date, { from: start })
      })
    }
    for (const timer of timers) timer.el.classList.remove("detail-pending")
  }
}

/**
 * Fills the .window-hint elements, "(up in 1:23:45)" after something with windows of its own, like a fish needed for
 * intuition.
 * @param {(data: object) => WindowSource} windowsOf Gets the element's data-window, parsed
 * @returns {(now: number) => void} Redraws them, call it every tick
 */
function windowHints(windowsOf) {
  const hints = [...document.querySelectorAll(".window-hint[data-window]")].map((el) => ({
    el,
    ...windowsOf(JSON.parse(el.dataset.window))
  }))

  return (now) => {
    for (const hint of hints) {
      const w = hint.current(now)
      hint.el.classList.toggle("window-hint-open", Boolean(w?.open))
      if (!w) setText(hint.el, "(nothing in the next 30 days)")
      else setCountdown(hint.el, (w.open ? w.end : w.start) - now, { before: w.open ? "(up now, ends in " : "(up in ", after: ")" })
    }
  }
}

/**
 * Hooks up the bells by the timers' countdowns.
 * @param {(data: object) => object} timingOf What an alarm keeps of a timer's data
 */
function alarmBells(timingOf) {
  for (const bell of document.querySelectorAll(".detail-timer[data-window] .alarm-bell[data-alarm]")) {
    const data = JSON.parse(bell.closest(".detail-timer").dataset.window)
    alarmBell(bell, { ...JSON.parse(bell.dataset.alarm), url: location.pathname, ...timingOf(data) })
  }
}

/**
 * The link back to the list. Coming from the list, it goes back in history instead, which brings the list back as it
 * was left: the filters, the search and how far down it was scrolled.
 */
function backlink() {
  const link = document.querySelector(".backlink")
  link?.addEventListener("click", (e) => {
    let from
    try {
      from = new URL(document.referrer)
    } catch {
      return
    }

    if (from.origin === location.origin && from.pathname === link.pathname && history.length > 1) {
      e.preventDefault()
      history.back()
    }
  })
}

/** The map on the page opens the map dialog with its spot, from the data-map the build put on it */
function mapZoom() {
  for (const link of document.querySelectorAll(".map-zoom[data-map]")) {
    link.addEventListener("click", (e) => {
      e.preventDefault()
      openMap(JSON.parse(link.dataset.map))
    })
  }
}

/**
 * The notes on a festival's weather keeping one from coming up, shown while the festival is on, see festivalNote in
 * render/html.js.
 * @returns {(now: number) => void}
 */
function festivalNotes() {
  const notes = [...document.querySelectorAll(".detail-festival")]
  return (now) => {
    const festival = notes.length && festivalOn(now)
    for (const note of notes) {
      note.hidden = !festival
      if (festival) setText(note.querySelector(".detail-festival-name"), festival.name)
    }
  }
}

/**
 * Starts an item's, fish's or vista's own page: its done check, its timers and the links on it.
 * @param {string} doneKey See doneChecks
 * @param {(data: object) => WindowSource} windowsOf See detailTimers
 * @param {(data: object) => object} [timingOf] See alarmBells
 */
export function detailPage(doneKey, windowsOf, timingOf = (data) => data) {
  backlink()
  mapZoom()
  doneChecks(doneKey)
  alarmBells(timingOf)
  const timers = detailTimers(windowsOf)
  const hints = windowHints(windowsOf)
  const notes = festivalNotes()
  everyTick((now) => {
    timers(now)
    hints(now)
    notes(now)
  })
}
