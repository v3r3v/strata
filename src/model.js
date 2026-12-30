export const levels = ['Company', 'Department', 'Area', 'Task']
export const frequencies = [
  'One-time',
  'Monthly',
  'Quarterly',
  'Every 6 months',
  'Annually',
  'Every 2 years',
  'Every 3 years',
]
export const formats = ['Online', 'In person', 'Practical', 'Blended']
export const uid = () => crypto.randomUUID()
export const storageKey = 'strata-training-v1'
export const normalize = (v) => v.trim().toLowerCase()
export const matches = (str, q) => normalize(str).includes(normalize(q))
export const duration = (n) =>
  n < 60 ? n + ' min' : Math.floor(n / 60) + ' hr' + (n % 60 ? ' ' + (n % 60) + ' min' : '')
export function pathFor(nodes, id) {
  const path = []
  for (let node = nodes.find((n) => n.id === id); node; node = nodes.find((n) => n.id === node.parent)) {
    path.unshift(node)
  }
  return path
}

export const trainingCount = (c) =>
  c.trainings.length + (c.trainings.length === 1 ? ' training' : ' trainings')
export const minutesOf = (list) => list.reduce((total, t) => total + t.minutes, 0)

function inOrder(items, order, key) {
  if (!order?.length) return items
  const positions = new Map(order.map((id, i) => [id, i]))
  return [...items].sort(
    (a, b) => (positions.get(key(a)) ?? Infinity) - (positions.get(key(b)) ?? Infinity),
  )
}

// Apply wider plans first. Local placements move an assignment without copying its
// curriculum or changing its source. Decisions are keyed to that assignment.
export function schedule(db, nodeId) {
  let phases = [],
    rows = []
  for (const [level, source] of pathFor(db.nodes, nodeId).entries()) {
    phases.push(...db.phases.filter((p) => p.node === source.id))
    for (const rule of db.rules.filter((r) => r.node === source.id)) {
      const curriculum = db.curricula.find((c) => c.id === rule.curriculum)
      rows = rows.filter((r) => r.curriculum.id !== curriculum.id)
      rows.push({
        rule,
        curriculum,
        source,
        level,
        direct: nodeId === source.id,
        phase: rule.phase,
        waived: false,
      })
    }
    for (const decision of db.decisions.filter((d) => d.node === source.id)) {
      const row = rows.find((r) => r.rule.id === decision.rule)
      if (row) Object.assign(row, { decision, decidedAt: source, waived: decision.waived })
    }
    const plan = db.plans[source.id]
    if (plan) {
      phases = inOrder(phases, plan.phaseOrder, (p) => p.id)
      rows = inOrder(rows, plan.order, (r) => r.rule.id)
      for (const row of rows) row.phase = plan.moved[row.rule.id] || row.phase
    }
  }
  return phases.map((phase, i) => {
    let pos = 0
    const members = rows
      .filter((row) => row.phase === phase.id)
      .map((row) => ({
        ...row,
        phaseName: phase.name,
        phaseNumber: i + 1,
        position: row.waived ? null : ++pos,
      }))
    return { ...phase, number: i + 1, rows: members }
  })
}

export const requirements = (db, nodeId) => schedule(db, nodeId).flatMap((p) => p.rows)

export function savePlan(db, nodeId, groups) {
  const phases = [
    ...db.phases.filter((p) => p.node !== nodeId),
    ...groups
      .filter((p) => p.node === nodeId)
      .map(({ id, node, name }) => ({ id, node, name: name.trim() })),
  ]
  const plans = { ...db.plans }
  delete plans[nodeId]
  // A locally owned assignment can change phase directly. Only inherited
  // assignments need an override, so an emptied local phase can be removed.
  const targets = new Map(groups.flatMap((g) => g.rows.map((r) => [r.rule.id, g.id])))
  const rules = db.rules.map((rule) =>
    rule.node === nodeId && targets.has(rule.id) ? { ...rule, phase: targets.get(rule.id) } : rule,
  )
  const base = schedule({ ...db, phases, plans, rules }, nodeId)
  const baseRows = base.flatMap((p) => p.rows)
  const moved = {}
  for (const p of groups)
    for (const row of p.rows) {
      if (baseRows.find((r) => r.rule.id === row.rule.id)?.phase !== p.id) moved[row.rule.id] = p.id
    }
  const phaseOrder = groups.map((p) => p.id)
  const order = groups.flatMap((p) => p.rows.map((r) => r.rule.id))
  const reordered = groups.some((group) => {
    const previous = base.find((p) => p.id === group.id)?.rows || []
    return group.rows.some((row, i) => row.rule.id !== previous[i]?.rule.id)
  })
  plans[nodeId] = {
    moved,
    phaseOrder: phaseOrder.some((id, i) => id !== base[i]?.id) ? phaseOrder : [],
    order: reordered ? order : [],
  }
  return { ...db, phases, plans, rules }
}

export function setDecision(db, nodeId, ruleId, waived, reason) {
  const parent = db.nodes.find((n) => n.id === nodeId)?.parent
  const base = requirements(db, parent).find((r) => r.rule.id === ruleId)
  if (!base) throw new Error('Choose an inherited requirement')
  const decisions = db.decisions.filter((d) => d.node !== nodeId || d.rule !== ruleId)
  // Reset to inheritance when the new state matches the parent.
  if (waived !== base.waived) {
    decisions.push({ node: nodeId, rule: ruleId, waived, reason })
  }
  return { ...db, decisions }
}

export function removeRules(db, ids) {
  const plans = Object.fromEntries(
    Object.entries(db.plans).map(([node, plan]) => [
      node,
      {
        ...plan,
        order: plan.order.filter((id) => !ids.includes(id)),
        moved: Object.fromEntries(Object.entries(plan.moved).filter(([id]) => !ids.includes(id))),
      },
    ]),
  )
  return {
    ...db,
    plans,
    rules: db.rules.filter((r) => !ids.includes(r.id)),
    decisions: db.decisions.filter((d) => !ids.includes(d.rule)),
  }
}

export function makeDemo() {
  const nodes = [
    ['all', 'All employees', null],
    ['ops', 'Operations', 'all'],
    ['wh', 'Warehouse', 'ops'],
    ['fork', 'Forklift Operation', 'wh'],
    ['pick', 'Order Picking', 'wh'],
    ['pack', 'Packing & Shipping', 'wh'],
    ['prod', 'Production', 'ops'],
    ['assembly', 'Line Assembly', 'prod'],
    ['machine', 'Machine Setup', 'prod'],
    ['maint', 'Maintenance', 'ops'],
    ['inspect', 'Equipment Inspection', 'maint'],
    ['quality', 'Quality Assurance', 'all'],
    ['qa', 'Quality Control', 'quality'],
    ['sample', 'Product Sampling', 'qa'],
    ['engineering', 'Engineering', 'all'],
    ['design', 'Product Design', 'engineering'],
    ['hr', 'Human Resources', 'all'],
    ['people', 'People Operations', 'hr'],
    ['finance', 'Finance', 'all'],
    ['pay', 'Payroll', 'finance'],
    ['it', 'Information Technology', 'all'],
    ['support', 'IT Support', 'it'],
    ['sales', 'Sales & Marketing', 'all'],
    ['accounts', 'Account Management', 'sales'],
  ].map(([id, name, parent]) => ({ id, name, parent }))
  const curricula = [
    [
      'FLT-101',
      'Forklift Certification',
      'Forklift',
      'purple',
      [
        ['Operator assessment', 45, 2],
        ['Supervised driving test', 75, 2],
      ],
    ],
    [
      'FLT-102',
      'Pre-Operation Inspection',
      'ClipboardCheck',
      'blue',
      [
        ['Inspection checklist', 10],
        ['Vehicle walkaround', 20, 2],
      ],
    ],
    [
      'FLT-103',
      'Load Handling & Stability',
      'Package',
      'amber',
      [
        ['Understanding load limits', 15, 1],
        ['Stacking practice', 30, 2],
      ],
    ],
    [
      'WH-101',
      'Warehouse Safety',
      'Warehouse',
      'teal',
      [
        ['Traffic routes', 20],
        ['Loading zones', 20],
        ['Warehouse walk-through', 20, 1],
      ],
    ],
    [
      'WH-102',
      'Material Handling',
      'Boxes',
      'blue',
      [
        ['Moving stock', 20, 1],
        ['Handling practice', 25, 2],
      ],
    ],
    [
      'OPS-101',
      'Personal Protective Equipment',
      'HardHat',
      'amber',
      [
        ['Choosing equipment', 15],
        ['Fit and care', 15, 1],
      ],
    ],
    [
      'OPS-102',
      'Hazard Communication',
      'TriangleAlert',
      'coral',
      [
        ['Labels and symbols', 15],
        ['Reading safety data sheets', 30],
      ],
    ],
    [
      'GEN-101',
      'Workplace Safety',
      'ShieldCheck',
      'teal',
      [
        ['Workplace hazards', 20],
        ['Incident reporting', 15],
        ['Emergency procedures', 25, 1],
      ],
    ],
    [
      'GEN-102',
      'New Hire Essentials',
      'BookOpen',
      'purple',
      [
        ['Welcome to the company', 15],
        ['Code of conduct', 30],
        ['Employee resources', 15],
        ['Privacy basics', 30],
      ],
    ],
    [
      'GEN-103',
      'Emergency Preparedness',
      'Siren',
      'coral',
      [
        ['Emergency contacts', 15],
        ['Evacuation drill', 30, 1],
      ],
    ],
    [
      'WH-103',
      'Order Picking Fundamentals',
      'Package',
      'blue',
      [
        ['Picking lists', 20],
        ['Picking practice', 40, 2],
      ],
    ],
    [
      'WH-104',
      'Shipping Documentation',
      'ClipboardCheck',
      'purple',
      [
        ['Packing slips', 15],
        ['Shipment records', 30],
      ],
    ],
    [
      'OPS-103',
      'Machine Guarding',
      'ShieldCheck',
      'teal',
      [
        ['Guard types', 30],
        ['Supervised equipment review', 60, 2],
      ],
    ],
    [
      'OPS-104',
      'Equipment Maintenance',
      'Wrench',
      'blue',
      [
        ['Preventive maintenance', 60, 1],
        ['Equipment checks', 60, 2],
      ],
    ],
    [
      'QA-101',
      'Quality Management Systems',
      'ClipboardCheck',
      'purple',
      [
        ['Quality policies', 30],
        ['Audit preparation', 30],
      ],
    ],
    [
      'HR-101',
      'Employee Relations',
      'Users',
      'purple',
      [
        ['Team communication', 45, 1],
        ['Conflict resolution', 45, 1],
      ],
    ],
    [
      'IT-101',
      'Information Security',
      'LockKeyhole',
      'blue',
      [
        ['Account protection', 20],
        ['Incident reporting', 25],
      ],
    ],
    [
      'FIN-101',
      'Financial Controls',
      'BookOpen',
      'teal',
      [
        ['Purchase approvals', 30],
        ['Record keeping', 30],
      ],
    ],
    [
      'SAL-101',
      'Customer Communication',
      'Users',
      'amber',
      [
        ['Customer care', 30],
        ['Client meetings', 30, 1],
      ],
    ],
    [
      'ENG-101',
      'Design Review Process',
      'ClipboardCheck',
      'teal',
      [
        ['Design requirements', 15],
        ['Peer review', 30, 1],
      ],
    ],
    [
      'GEN-104',
      'Fire Safety & Prevention',
      'Flame',
      'coral',
      [
        ['Fire prevention', 25],
        ['Exit routes', 20, 1],
      ],
    ],
    [
      'GEN-105',
      'First Aid Basics',
      'HeartPulse',
      'coral',
      [
        ['First aid overview', 30],
        ['Supervised practice', 90, 2],
      ],
    ],
    [
      'GEN-106',
      'Data Privacy',
      'LockKeyhole',
      'blue',
      [
        ['Personal data', 10],
        ['Handling requests', 20],
      ],
    ],
    [
      'GEN-107',
      'Ergonomics at Work',
      'BookOpen',
      'teal',
      [
        ['Workstation setup', 15],
        ['Movement breaks', 15],
      ],
    ],
  ].map(([id, name, icon, tone, items]) => {
    const trainings = items.map(([name, minutes, f = 0]) => ({ name, minutes, format: formats[f] }))
    return { id, name, icon, tone, trainings, minutes: minutesOf(trainings) }
  })
  const phases = [
    { id: 'orientation', node: 'all', name: 'Orientation' },
    { id: 'safety', node: 'ops', name: 'Safety fundamentals' },
    { id: 'practical', node: 'wh', name: 'Hands-on training' },
    { id: 'cert', node: 'fork', name: 'Certification' },
  ]
  const rules = [
    ['all', 8, 0, 'orientation'],
    ['all', 7, 4, 'orientation'],
    ['ops', 5, 4, 'safety'],
    ['ops', 6, 4, 'safety'],
    ['wh', 3, 4, 'safety'],
    ['wh', 4, 5, 'practical'],
    ['fork', 1, 4, 'practical'],
    ['fork', 2, 5, 'practical'],
    ['fork', 0, 6, 'cert'],
    ['pick', 10, 0, 'practical'],
    ['pack', 11, 0, 'practical'],
    ['prod', 12, 4, 'safety'],
    ['maint', 13, 4, 'safety'],
    ['quality', 14, 4],
    ['hr', 15, 5],
    ['it', 16, 4],
    ['finance', 17, 4],
    ['sales', 18, 0],
    ['engineering', 19, 0],
  ].map(([node, c, f, phase], i) => {
    if (!phase) {
      phase = 'intro-' + node
      phases.push({ id: phase, node, name: 'Department onboarding' })
    }
    return { id: 'demo-' + i, node, curriculum: curricula[c].id, frequency: frequencies[f], phase }
  })
  return { nodes, curricula, rules, phases, plans: {}, decisions: [], log: [], user: 'Alex Morgan' }
}

// Keep edits made in the first version of the live preview.
export function upgrade(saved) {
  if (!saved?.courses) return saved
  const { courses, ...db } = saved
  const curricula = courses.map((c) => ({
    ...c,
    trainings: [{ name: c.name, format: c.format, minutes: c.minutes }],
  }))
  const phases = [{ id: 'orientation', node: 'all', name: 'Orientation' }]
  const rules = db.rules.map(({ course, ...r }) => ({ ...r, curriculum: course, phase: 'orientation' }))
  return { ...db, curricula, phases, rules, plans: {} }
}

export function csv(rows) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((cell) => {
            const raw = String(cell ?? '')
            const safe = /^[\s]*[=+@-]/.test(raw) ? "'" + raw : raw
            return '"' + safe.replaceAll('"', '""') + '"'
          })
          .join(','),
      )
      .join('\r\n')
  )
}

export function report(db, nodeId) {
  const list = nodeId ? db.nodes.filter((n) => n.id === nodeId) : db.nodes
  return csv([
    [
      ...levels,
      'Phase order',
      'Phase',
      'Curriculum order',
      'Curriculum ID',
      'Curriculum',
      'Training order',
      'Training',
      'Format',
      'Minutes',
      'Frequency',
      'Assigned at',
      'Status',
      'Decision at',
      'Reason',
    ],
    ...list.flatMap((node) => {
      const path = pathFor(db.nodes, node.id)
      return requirements(db, node.id).flatMap((r) =>
        r.curriculum.trainings.map((training, i) => [
          ...levels.map((_, idx) => path[idx]?.name),
          r.phaseNumber,
          r.phaseName,
          r.position,
          r.curriculum.id,
          r.curriculum.name,
          i + 1,
          training.name,
          training.format,
          training.minutes,
          r.rule.frequency,
          r.source.name,
          r.waived ? 'Waived' : 'Required',
          r.decidedAt?.name,
          r.decision?.reason,
        ]),
      )
    }),
  ])
}
