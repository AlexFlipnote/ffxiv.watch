import "./utils/navbar.js"
import { everyTick, formatIn, setCountdown, setText, setTime } from "./utils/time.js"

const upcoming = document.querySelector("#maintenance-upcoming .events-grid")
const none = document.getElementById("maintenance-none")
const last = document.querySelector("#maintenance-last .events-grid")
const lastNone = document.getElementById("maintenance-last-none")

/**
 * @param {HTMLElement} el One of partials/event-card.html's cards
 * @returns {{ el: HTMLElement, start: number, end: number, startTime: HTMLTimeElement, endTime: HTMLTimeElement,
 *   state: HTMLElement, countdown: HTMLElement }}
 */
function cardOf(el) {
  const [startTime, endTime] = el.querySelectorAll(".event-when time")
  return {
    el,
    start: +el.dataset.start,
    end: +el.dataset.end,
    startTime,
    endTime,
    state: el.querySelector(".event-countdown .detail-state"),
    countdown: el.querySelector(".event-countdown strong")
  }
}

const cards = [...document.querySelectorAll(".event-card")].map(cardOf)
// Whether one has ended while the page is open, the build's last are cleared for the first
let ended = false

everyTick((ms) => {
  const date = new Date(ms)
  for (const card of cards) {
    if (card.end <= ms && card.el.parentElement === upcoming) {
      if (!ended) last.replaceChildren()
      ended = true
      last.append(card.el)
    }

    setTime(card.startTime, new Date(card.start), date)
    setTime(card.endTime, new Date(card.end), date)
    if (card.end <= ms) {
      setText(card.state, "Ended")
      setText(card.countdown, `${formatIn(ms - card.end)} ago`)
    } else {
      const started = card.start <= ms
      setText(card.state, started ? "Back in" : "Starts in")
      setCountdown(card.countdown, (started ? card.end : card.start) - ms)
    }
  }
  none.hidden = upcoming.children.length > 0
  lastNone.hidden = last.children.length > 0
  // The build's countdowns are replaced, see src/partials/event-card.html
  document.querySelector(".events-pending")?.classList.remove("events-pending")
})
