import { useRef, useEffect } from 'react'
import { atEnd } from './reorder'

export const phaseItem = (g, count) => ({
  kind: 'phase',
  id: g.id,
  index: g.number - 1,
  count,
  label: g.name,
})
export const curriculumItem = (row) => ({
  kind: 'curriculum',
  parent: row.phase,
  id: row.rule.id,
  label: row.curriculum.name,
})
export const trainingItem = (c, index) => ({
  kind: 'training',
  parent: c.id,
  index,
  count: c.trainings.length,
  label: c.trainings[index].name,
})

// These attributes also identify the targets beneath a captured touch pointer.
export function moveAttrs(item) {
  return {
    'data-move': item.kind,
    'data-id': item.id,
    'data-parent': item.parent,
    'data-index': item.index,
    'data-count': item.count,
    'data-label': item.label,
  }
}

function readItem(el) {
  const { move: kind, id, parent, index, count, label } = el.dataset
  return { kind, id, parent, index: Number(index), count: Number(count), label }
}

function dropTarget(item, groups, under, y) {
  if (!under) return null
  if (item.kind === 'phase') {
    const band =
      under.closest('[data-move="phase"]') || under.closest('tbody')?.querySelector('.phase-row')
    if (!band || band.dataset.id === item.id) return null
    const to = Number(band.dataset.index)
    const forward = to > item.index
    const stop = band.closest('.stop')
    const edge = stop ? (forward ? 'right' : 'left') : forward ? 'after' : 'before'
    const marker = stop ? band : forward ? band.parentElement.lastElementChild : band
    return { target: { index: to }, marker, edge, hint: 'Phase ' + (to + 1) + ' of ' + groups.length }
  }

  if (item.kind === 'training') {
    const row = under.closest('[data-move="training"]')
    if (!row || row.dataset.parent !== item.parent) return null
    const to = Number(row.dataset.index)
    if (to === item.index) return null
    return {
      marker: row,
      edge: to > item.index ? 'after' : 'before',
      target: { index: to },
      hint: 'Training ' + (to + 1) + ' of ' + item.count,
    }
  }
  const phase = under.closest('[data-move="phase"]')
  if (phase) {
    const group = groups.find((g) => g.id === phase.dataset.id)
    if (!group) return null
    const target = atEnd(group, item)
    if (group.id === item.parent && group.rows[target.index]?.rule.id === item.id) return null
    return { marker: phase, edge: 'inside', target, hint: 'End of ' + group.name }
  }
  const row = under.closest('[data-move="curriculum"]')
  if (!row || row.dataset.id === item.id) return null
  const group = groups.find((g) => g.id === row.dataset.parent)
  if (!group) return null
  const { top, height } = row.getBoundingClientRect()
  const from = group.rows.findIndex((r) => r.rule.id === item.id)
  const over = group.rows.findIndex((r) => r.rule.id === row.dataset.id)
  const relative = (y - top) / height
  const center = under.closest('.move-grip') || (relative >= 0.43 && relative <= 0.57)
  const after = center ? from >= 0 && over > from : relative > 0.57
  const index = over + Number(after) - Number(from >= 0 && from < over)
  if (index === from) return null
  const header = row.matches('.training-detail') ? row.previousElementSibling : row
  const marker = after && header.classList.contains('is-open') ? header.nextElementSibling : header
  return {
    marker,
    edge: after ? 'after' : 'before',
    target: { group: group.id, index },
    hint: (after ? 'After ' : 'Before ') + row.dataset.label,
  }
}

function velocity(position, start, end) {
  const edge = 54
  if (position < start + edge) return -Math.min(15, Math.ceil((start + edge - position) / 4))
  if (position > end - edge) return Math.min(15, Math.ceil((position + edge - end) / 4))
  return 0
}

export function useDragOrder(groups, apply) {
  const cancel = useRef(null)
  useEffect(() => () => cancel.current?.(), [])
  return function begin(e) {
    if (!e.isPrimary || e.button !== 0 || cancel.current) return
    const el = e.target.closest('[data-move]')
    const root = e.currentTarget
    if (!el || !root.contains(el)) return
    const control = e.target.closest('button,input,a,select')
    if (control && !control.matches('.move-grip,.curriculum-name,.phase-toggle,.stop button')) return
    if (e.pointerType === 'touch' && !e.target.closest('.move-grip,.stop-icon')) return
    if (el.matches('.phase-empty,.training-detail')) return
    const item = readItem(el)
    if (item.count === 1 || (!el.querySelector('.move-grip') && !el.closest('.stop'))) return
    const { pointerId, clientX: startX, clientY: startY } = e
    const controller = new AbortController()
    const listen = (name, handler) =>
      window.addEventListener(name, handler, { signal: controller.signal, capture: true })
    let x = startX,
      y = startY,
      marker = null,
      ghost = null,
      message = null,
      frame = 0
    const toolbar = document.querySelector('.topbar')
    const rail = root.querySelector('.path-track')
    function locate() {
      const under = document.elementFromPoint(x, y)
      const drop = under && root.contains(under) ? dropTarget(item, groups, under, y) : null
      if (marker && marker !== drop?.marker) delete marker.dataset.drop
      marker = drop?.marker
      if (marker && marker.dataset.drop !== drop.edge) marker.dataset.drop = drop.edge
      const hint =
        drop?.hint ||
        (item.kind === 'training'
          ? 'Move within this curriculum'
          : item.kind === 'phase'
            ? 'Drop on another phase'
            : 'Drop on a phase or curriculum')
      if (message.textContent !== hint) message.textContent = hint
      return drop
    }
    function scroll() {
      const top = Math.max(0, toolbar.getBoundingClientRect().bottom)
      const dy = velocity(y, top, window.innerHeight)
      const r = rail?.getBoundingClientRect()
      const dx =
        r && y >= r.top && y <= r.bottom && x >= r.left && x <= r.right
          ? velocity(x, r.left, r.right)
          : 0
      if (dy || dx) {
        if (dy) window.scrollBy(0, dy)
        if (dx) rail.scrollLeft += dx
        locate()
      }
      frame = requestAnimationFrame(scroll)
    }
    function start() {
      root.setPointerCapture(pointerId)
      el.dataset.dragging = 'true'
      document.body.classList.add('ordering')
      ghost = document.createElement('div')
      ghost.className = 'move-preview'
      ghost.setAttribute('aria-hidden', 'true')
      const label = document.createElement('strong')
      label.textContent = item.label
      message = document.createElement('small')
      ghost.append(label, message)
      document.body.append(ghost)
      frame = requestAnimationFrame(scroll)
    }
    function pointer(event) {
      if (event.pointerId !== pointerId) return
      x = event.clientX
      y = event.clientY
      if (!ghost) {
        if (Math.hypot(x - startX, y - startY) < 5) return
        start()
      }
      event.preventDefault()
      locate()
      const left = Math.max(8, Math.min(x + 14, window.innerWidth - ghost.offsetWidth - 8))
      const top = y > 95 ? y - 81 : y + 22
      ghost.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)'
    }
    function finish() {
      cancel.current = null
      controller.abort()
      if (!ghost) return
      cancelAnimationFrame(frame)
      if (root.hasPointerCapture(pointerId)) root.releasePointerCapture(pointerId)
      document.body.classList.remove('ordering')
      delete el.dataset.dragging
      if (marker) delete marker.dataset.drop
      ghost.remove()
      // Escape can end a drag before the physical release. Discard its click,
      // then keep the next tap and all keyboard commands available.
      const guard = new AbortController()
      const options = { capture: true, signal: guard.signal }
      window.addEventListener(
        'click',
        (event) => {
          if (event.detail > 0) {
            event.preventDefault()
            event.stopImmediatePropagation()
          }
          guard.abort()
        },
        options,
      )
      window.addEventListener('pointerdown', () => guard.abort(), options)
    }
    function release(event) {
      if (event.pointerId !== pointerId) return
      x = event.clientX
      y = event.clientY
      const target = ghost && locate()?.target
      finish()
      if (target) apply(item, target)
    }
    cancel.current = finish
    listen('pointermove', pointer)
    listen('pointerup', release)
    listen('pointercancel', (event) => {
      if (event.pointerId === pointerId) finish()
    })
    listen('blur', (event) => {
      if (event.target === window) finish()
    })
    listen('keydown', (event) => {
      if (event.key === 'Escape' || event.key === 'Tab') {
        event.preventDefault()
        finish()
      }
    })
  }
}
