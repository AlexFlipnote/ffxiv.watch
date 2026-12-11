import "./utils/navbar.js"
import { closable } from "./utils/dialog.js"
import { maintenanceBars } from "./utils/maintenance.js"
import { ordinal, toEorzea } from "./utils/eorzea.js"
import { pickRegion, regions } from "./utils/regions.js"
import { everyTick, formatEnGB, gmtOffset, hour12, setCountdown, setText, setTickingText, setTime } from "./utils/time.js"
import { getAllTimerStates } from "./utils/timers.js"

const container = document.getElementById("timers")
const etTime = document.getElementById("et-time")
const etDate = document.getElementById("et-date")
const localTime = document.getElementById("local-time")
const localZone = document.getElementById("local-zone")
const serverTime = document.getElementById("server-time")
const modal = document.getElementById("modal")
const modalTitle = document.getElementById("modal-title")
const modalWhen = document.getElementById("modal-when")
const modalInfo = document.getElementById("modal-info")
const modalList = document.getElementById("modal-list")
const modalLink = document.getElementById("modal-link")

const renderMaintenance = maintenanceBars()

// Timer id -> its card's elements
const cards = new Map()
let openId = null
let renderedModal = null

/**
 * Hooks up a card the build wrote into the page (see src/pages/index.html).
 * @param {import("./utils/timers.js").TimerState} timer
 */
function bindCard(timer) {
  const card = container.querySelector(`[data-id="${timer.id}"]`)
  card.querySelector(".info-btn").addEventListener("click", () => openModal(timer.id))

  const regionBtns = [...card.querySelectorAll(".region-btn")]
  regionBtns.forEach((btn, i) => btn.addEventListener("click", () => {
    pickRegion(timer.id, timer.regions[i].id)
    render(Date.now())
  }))

  return {
    card,
    regionBtns,
    // The link's text when the title links to its own page, so the link stays
    title: card.querySelector(".title a") ?? card.querySelector(".title"),
    countdown: card.querySelector(".countdown"),
    targetLabel: card.querySelector(".target strong"),
    targetDate: card.querySelector(".target time"),
    sideCol: card.querySelector(".side-col"),
    next: card.querySelector(".sub-title")
  }
}

/**
 * @param {ReturnType<typeof bindCard>} els
 * @param {import("./utils/timers.js").TimerState} timer
 * @param {number} now
 */
function updateCard(els, timer, now) {
  els.card.classList.toggle("open", timer.open)
  setText(els.title, timer.title)
  setCountdown(els.countdown, timer.target - now)
  setText(els.targetLabel, `${timer.targetLabel}:`)
  setTime(els.targetDate, new Date(timer.target), new Date(now))
  if (els.sideCol.hidden !== !timer.note) els.sideCol.hidden = !timer.note
  setText(els.next, timer.note ?? "")
  els.regionBtns.forEach((btn, i) => {
    const pressed = String(timer.regions[i].id === timer.region)
    if (btn.getAttribute("aria-pressed") !== pressed) btn.setAttribute("aria-pressed", pressed)
  })
}

/**
 * Fills the details modal, only when its content changed (like the housing phase flipping while open, or Ocean
 * Fishing's voyages dropping the day from their times at midnight).
 * @param {import("./utils/timers.js").TimerState} timer
 */
function renderModal(timer) {
  const key = `${timer.title}|${timer.list.join("|")}`
  if (renderedModal === key) return
  renderedModal = key

  modalTitle.textContent = timer.title
  modalWhen.textContent = timer.when ?? ""
  modalWhen.hidden = !timer.when
  modalInfo.textContent = timer.info
  modalList.replaceChildren(...timer.list.map((item) => {
    const li = document.createElement("li")
    li.textContent = item
    return li
  }))
  modalList.hidden = timer.list.length === 0
  modalLink.hidden = !timer.link
  if (timer.link) Object.assign(modalLink, { href: timer.link.url, textContent: timer.link.text })
}

/** @param {string} id Timer id */
function openModal(id) {
  openId = id
  renderModal(getAllTimerStates(Date.now(), regions).find((t) => t.id === id))
  modal.showModal()
}

modal.addEventListener("close", () => {
  openId = null
  renderedModal = null
})

closable(modal, document.getElementById("modal-close"))

/** @param {number} now */
function render(now) {
  for (const timer of getAllTimerStates(now, regions)) {
    if (!cards.has(timer.id)) cards.set(timer.id, bindCard(timer))
    updateCard(cards.get(timer.id), timer, now)
    if (timer.id === openId) renderModal(timer)
  }
}

const pad = (n) => String(n).padStart(2, "0")
/**
 * @param {Date} date
 * @param {boolean} utc
 * @returns {string} "13:05:09", or "1:05:09 PM" on a 12-hour clock
 */
const timeOf = (date, utc) => formatEnGB(date, {
  ...(hour12() ? { hour: "numeric", hour12: true } : { hour: "2-digit", hour12: false }),
  minute: "2-digit",
  second: "2-digit",
  timeZone: utc ? "UTC" : undefined
})

/** @param {number} now */
function renderEarthClock(now) {
  const date = new Date(now)

  setTickingText(localTime, timeOf(date, false))
  setText(localZone, gmtOffset(date))
  setTickingText(serverTime, timeOf(date, true))
}

/** @param {number} now */
function renderEorzeaClock(now) {
  const et = toEorzea(now)

  setTickingText(etTime, `${pad(et.hours)}:${pad(et.minutes)}`)
  setText(etDate, `${ordinal(et.sun)} Sun of the ${et.moonName}`)
}

everyTick((now) => {
  render(now)
  renderEarthClock(now)
  renderEorzeaClock(now)
  renderMaintenance(now)
  // The build's countdowns are replaced, see src/pages/index.html
  document.querySelector(".timers-pending")?.classList.remove("timers-pending")
})
