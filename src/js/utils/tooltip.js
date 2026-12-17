const GAP = 8
const EDGE = 8

const tip = document.createElement("div")
tip.className = "tooltip"
tip.setAttribute("role", "tooltip")
tip.popover = "manual"
tip.hidden = true
document.body.append(tip)

/** @type {Element | null} */
let active = null
// Kept apart from the tooltip's text, which a page translator may have rewritten by the time it's given back
let title = ""

// Code retitles buttons while they're hovered (done.js, alarmBells.js), which would bring the native tooltip back
const retitled = new MutationObserver(() => {
  const next = active.getAttribute("title")
  if (next === null) return
  active.removeAttribute("title")
  title = next
  if (title.trim()) show()
  else conceal()
})

function place() {
  const rect = active.getBoundingClientRect()
  const { width, height } = tip.getBoundingClientRect()
  const center = rect.left + rect.width / 2
  const left = Math.max(EDGE, Math.min(center - width / 2, document.documentElement.clientWidth - width - EDGE))
  const below = rect.top - height - GAP < EDGE
  tip.classList.toggle("tooltip-below", below)
  tip.style.left = `${left}px`
  tip.style.top = `${below ? rect.bottom + GAP : rect.top - height - GAP}px`
  tip.style.setProperty("--arrow", `${Math.max(10, Math.min(center - left, width - 10))}px`)
}

function show() {
  // Above a modal dialog only from inside it, like the toasts (js/utils/toast.js)
  const host = (tip.showPopover && document.querySelector("dialog:modal")) || document.body
  if (tip.parentElement !== host) {
    tip.hidePopover?.()
    host.append(tip)
  }
  tip.textContent = title
  tip.hidden = false
  if (tip.showPopover && !tip.matches(":popover-open")) tip.showPopover()
  place()
}

/** Out of sight, while the hovered element keeps its title lent so the native one stays away */
function conceal() {
  if (tip.hidden) return
  tip.hidden = true
  if (tip.hidePopover && tip.matches(":popover-open")) tip.hidePopover()
}

function release() {
  if (!active) return
  retitled.disconnect()
  if (!active.hasAttribute("title")) active.setAttribute("title", title)
  active = null
}

/** @param {Element} el */
function borrow(el) {
  release()
  title = el.getAttribute("title")
  if (!title.trim()) return conceal()
  active = el
  el.removeAttribute("title")
  retitled.observe(el, { attributes: true, attributeFilter: ["title"] })
  show()
}

function hide() {
  release()
  conceal()
}

document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse") return
  const el = e.target.closest("[title]")
  // Still inside the hovered element, whose title is lent out, so closest() can only find one around it
  if (active?.contains(e.target) && !(el && active.contains(el))) return
  if (el) borrow(el)
  else hide()
})

document.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget) hide()
})

addEventListener("scroll", () => {
  if (active && !tip.hidden) place()
}, { capture: true, passive: true })

addEventListener("blur", hide)

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") conceal()
})
