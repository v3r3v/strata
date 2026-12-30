import { savePlan } from './model.js'

// Indices refer to the destination after removing the source. The UI may show
// only a subset, so compute edits on the complete plan, including exceptions.
function moved(items, from, to) {
  const next = items.slice()
  const [value] = next.splice(from, 1)
  next.splice(to, 0, value)
  return next
}

export function reorder(db, node, groups, item, target) {
  const { kind, id, parent, index } = item
  const to = target.index
  if (!Number.isInteger(to) || to < 0) return null
  if (kind === 'training') {
    const curriculum = db.curricula.find((c) => c.id === parent)
    if (!curriculum || !curriculum.trainings[index] || !curriculum.trainings[to] || index === to)
      return null
    const trainings = moved(curriculum.trainings, index, to)
    const curricula = db.curricula.map((c) => (c.id === parent ? { ...c, trainings } : c))
    return {
      next: { ...db, curricula },
      action: 'Training order updated everywhere',
      details: curriculum.name + ' · ' + trainings[to].name + ' moved to position ' + (to + 1),
    }
  }
  if (kind === 'phase') {
    const from = groups.findIndex((g) => g.id === id)
    if (from < 0 || !groups[to] || to === from) return null
    return {
      next: savePlan(db, node.id, moved(groups, from, to)),
      action: 'Phase order updated',
      details: node.name + ' · ' + groups[from].name + ' moved to phase ' + (to + 1),
    }
  }
  if (kind !== 'curriculum') return null
  const origin = groups.find((g) => g.id === parent)
  const destination = groups.find((g) => g.id === target.group)
  if (!origin || !destination) return null
  const from = origin.rows.findIndex((r) => r.rule.id === id)
  const row = origin.rows[from]
  if (!row || row.waived || to > destination.rows.length) return null
  if (origin === destination && (from === to || to === origin.rows.length)) return null
  const plan = groups.map((g) => {
    if (g !== origin && g !== destination) return g
    const rows = [...g.rows]
    if (g === origin) rows.splice(from, 1)
    if (g === destination) rows.splice(to, 0, row)
    return { ...g, rows }
  })
  const position =
    destination.rows
      .filter((r) => r.rule.id !== id)
      .slice(0, to)
      .filter((r) => !r.waived).length + 1
  return {
    next: savePlan(db, node.id, plan),
    action: origin === destination ? 'Curriculum reordered' : 'Moved to ' + destination.name,
    details:
      node.name + ' · ' + row.curriculum.name + ' → ' + destination.name + ' · position ' + position,
  }
}

export function atEnd(group, item) {
  return { group: group.id, index: group.rows.filter((r) => r.rule.id !== item.id).length }
}

export function adjacent(groups, item, direction) {
  if (item.kind === 'curriculum') {
    const group = groups.find((g) => g.id === item.parent)
    const here = group.rows.findIndex((r) => r.rule.id === item.id)
    const step = direction < 0 ? -1 : 1
    for (let i = here + step; i >= 0 && i < group.rows.length; i += step) {
      if (!group.rows[i].waived) return { index: i, group: group.id }
    }
    return null
  }
  const index = item.index + direction
  return index >= 0 && index < item.count ? { index } : null
}
