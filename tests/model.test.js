import test from 'node:test'
import { reorder, adjacent, atEnd } from '../src/reorder.js'
import assert from 'node:assert/strict'
import {
  makeDemo,
  requirements,
  schedule,
  savePlan,
  setDecision,
  removeRules,
  report,
  csv,
  upgrade,
  minutesOf,
} from '../src/model.js'

const find = (db, node, course) => requirements(db, node).find((r) => r.curriculum.id === course)
test('training requirements accumulate through all four levels', () => {
  const db = makeDemo()
  assert.deepEqual(
    ['all', 'ops', 'wh', 'fork'].map((id) => requirements(db, id).length),
    [2, 4, 6, 9],
  )
  assert.deepEqual(
    requirements(db, 'fork').map((r) => r.position),
    [1, 2, 1, 2, 3, 1, 2, 3, 1],
  )
  assert.equal(find(db, 'fork', 'GEN-102').curriculum.trainings.length, 4)
  for (const c of db.curricula) {
    assert.equal(minutesOf(c.trainings), c.minutes)
    assert.ok(c.trainings.length)
  }
})
test('area exception, narrower reinstatement and sibling isolation', () => {
  let db = makeDemo()
  const id = find(db, 'wh', 'GEN-102').rule.id
  db = setDecision(db, 'wh', id, true, 'Covered in local orientation')
  assert.ok(find(db, 'fork', 'GEN-102').waived)
  assert.ok(!find(db, 'prod', 'GEN-102').waived)
  assert.equal(find(db, 'wh', 'GEN-101').position, 1)
  db = setDecision(db, 'fork', id, false, '')
  assert.ok(!find(db, 'fork', 'GEN-102').waived)
  assert.ok(find(db, 'pick', 'GEN-102').waived)
  assert.throws(() => setDecision(db, 'all', id, true, ''))
  db = removeRules(db, [id])
  assert.equal(find(db, 'fork', 'GEN-102'), undefined)
  assert.equal(db.decisions.length, 0)
})
test('local order and new phases carry down to tasks only in the selected area', () => {
  let db = makeDemo()
  const groups = schedule(db, 'wh')
  groups[0].rows.reverse()
  groups.push({ id: 'review', node: 'wh', name: 'Review', rows: [groups[1].rows.pop()] })
  db = savePlan(db, 'wh', groups)
  assert.equal(schedule(db, 'fork')[0].rows[0].curriculum.id, 'GEN-101')
  assert.equal(schedule(db, 'prod')[0].rows[0].curriculum.id, 'GEN-102')
  assert.equal(find(db, 'pick', 'WH-101').phase, 'review')
  assert.equal(find(db, 'fork', 'WH-101').source.id, 'wh')
  assert.equal(schedule(db, 'prod').length, 2)
  assert.equal(requirements(db, 'fork').length, 9)
  const atTask = schedule(db, 'fork')
  db = savePlan(db, 'fork', atTask.reverse())
  assert.equal(schedule(db, 'fork')[0].name, 'Certification')
  assert.equal(schedule(db, 'wh')[0].name, 'Orientation')
  assert.equal(find(db, 'fork', 'WH-101').phase, 'review')
})
test('a more specific assignment takes precedence and removal reveals inherited schedule', () => {
  const db = makeDemo()
  db.rules.push({
    id: 'local',
    node: 'wh',
    curriculum: 'GEN-101',
    frequency: 'Monthly',
    phase: 'practical',
  })
  assert.equal(requirements(db, 'fork').length, 9)
  assert.equal(find(db, 'fork', 'GEN-101').rule.frequency, 'Monthly')
  assert.equal(find(removeRules(db, ['local']), 'fork', 'GEN-101').rule.frequency, 'Annually')
})
test('moving the last direct curriculum allows its local phase to be deleted', () => {
  const db = makeDemo()
  const groups = schedule(db, 'fork')
  groups[2].rows.push(...groups.pop().rows)
  const next = savePlan(db, 'fork', groups)
  assert.equal(schedule(next, 'fork').length, 3)
  assert.equal(find(next, 'fork', 'FLT-101').phase, 'practical')
  assert.equal(requirements(next, 'fork').length, 9)
})
test('export includes one ordered row per training and records exceptions', () => {
  let db = makeDemo()
  db = setDecision(db, 'wh', find(db, 'wh', 'GEN-101').rule.id, true, 'Replaced by "safety"')
  const data = report(db, 'fork')
  assert.equal(
    data.split('\r\n').length,
    1 + requirements(db, 'fork').reduce((n, r) => n + r.curriculum.trainings.length, 0),
  )
  assert.match(
    data,
    /"1","Orientation","1","GEN-102","New Hire Essentials","1","Welcome to the company"/,
  )
  assert.ok(data.includes('"Waived","Warehouse","Replaced by ""safety"""'))
  assert.ok(csv([['=1+1']]).includes("'=1+1"))
})
test('original preview edits migrate to single-training curricula', () => {
  const db = upgrade({
    nodes: [{ id: 'all', parent: null }],
    courses: [{ name: 'Test', id: 'EX', minutes: 25, format: 'Online' }],
    rules: [{ course: 'EX', id: 'a', node: 'all' }],
    decisions: [],
  })
  assert.equal(requirements(db, 'all')[0].curriculum.trainings[0].minutes, 25)
})

test('a branch move keeps the source, exceptions, and positions of the complete plan', () => {
  const original = makeDemo()
  const node = original.nodes.find((n) => n.id === 'wh')
  const waived = find(original, 'wh', 'OPS-102').rule.id
  const db = setDecision(original, node.id, waived, true, 'Covered locally')
  const groups = schedule(db, node.id)
  const item = { kind: 'curriculum', parent: 'safety', id: groups[1].rows[0].rule.id }
  const target = adjacent(groups, item, 1)
  assert.deepEqual(target, { group: 'safety', index: 2 })
  const { next } = reorder(db, node, groups, item, target)
  assert.equal(find(next, 'wh', 'OPS-101').position, 2)
  assert.equal(find(next, 'wh', 'OPS-102').position, null)
  assert.equal(find(next, 'wh', 'WH-101').position, 1)
  assert.equal(find(next, 'fork', 'OPS-101').position, 2)
  assert.equal(find(next, 'prod', 'OPS-101').position, 1)
  assert.equal(find(db, 'wh', 'OPS-101').position, 1)
  const edited = schedule(next, node.id)
  const { next: moved } = reorder(next, node, edited, item, atEnd(edited[2], item))
  assert.equal(find(moved, 'fork', 'OPS-101').phase, 'practical')
  assert.equal(find(moved, 'fork', 'OPS-101').source.id, 'ops')
  assert.equal(find(moved, 'prod', 'OPS-101').phase, 'safety')
  assert.equal(find(moved, 'fork', 'OPS-102').decision.reason, 'Covered locally')
})

test('reordering phases and filling empty phases preserves all requirements', () => {
  const db = makeDemo()
  const node = db.nodes.find((n) => n.id === 'fork')
  const original = schedule(db, node.id)
  const { next } = reorder(db, node, original, { kind: 'phase', id: 'cert' }, { index: 0 })
  const groups = schedule(next, node.id)
  assert.deepEqual(
    groups.map((g) => g.number),
    [1, 2, 3, 4],
  )
  assert.equal(groups[0].id, 'cert')
  assert.equal(groups[1].id, 'orientation')
  const item = { kind: 'curriculum', parent: 'cert', id: groups[0].rows[0].rule.id }
  const { next: empty } = reorder(next, node, groups, item, atEnd(groups[1], item))
  const after = schedule(empty, node.id)
  assert.equal(after[0].rows.length, 0)
  const { next: restored } = reorder(
    empty,
    node,
    after,
    { ...item, parent: 'orientation' },
    { group: 'cert', index: 0 },
  )
  assert.deepEqual(schedule(restored, node.id), groups)
  assert.deepEqual(schedule(db, node.id), original)
})

test('moving a shared training updates all uses and the export, preserving time and format', () => {
  const db = makeDemo()
  const node = db.nodes.find((n) => n.id === 'fork')
  const before = find(db, node.id, 'GEN-102').curriculum
  const { next } = reorder(
    db,
    node,
    schedule(db, node.id),
    { kind: 'training', parent: before.id, index: 0 },
    { index: 2 },
  )
  const changed = find(next, 'prod', before.id).curriculum
  assert.deepEqual(changed.trainings, [
    before.trainings[1],
    before.trainings[2],
    before.trainings[0],
    before.trainings[3],
  ])
  assert.equal(minutesOf(changed.trainings), before.minutes)
  assert.equal(changed.minutes, before.minutes)
  assert.match(report(next, 'wh'), /"GEN-102","New Hire Essentials","3","Welcome to the company"/)
  assert.equal(before.trainings[0].name, 'Welcome to the company')
})

test('unchanged positions, missing targets and waived curriculum drags are ignored', () => {
  const initial = makeDemo()
  const node = initial.nodes.find((n) => n.id === 'fork')
  const id = find(initial, node.id, 'GEN-102').rule.id
  const db = setDecision(initial, node.id, id, true, 'Local equivalent')
  const groups = schedule(db, node.id)
  const attempt = (item, target) => reorder(db, node, groups, item, target)
  const item = { kind: 'curriculum', parent: 'orientation', id }
  assert.equal(attempt(item, { group: 'safety', index: 0 }), null)
  assert.equal(attempt({ ...item, id: groups[0].rows[1].rule.id }, { group: 'missing', index: 0 }), null)
  assert.equal(attempt({ kind: 'phase', id: 'cert' }, { index: 3 }), null)
  assert.equal(attempt({ kind: 'phase', id: 'orientation' }, { index: 20 }), null)
  assert.equal(attempt({ kind: 'training', parent: 'GEN-102', index: 0 }, { index: -1 }), null)
  assert.equal(attempt({ kind: 'training', parent: 'GEN-102', index: 0 }, { index: 0 }), null)
})
