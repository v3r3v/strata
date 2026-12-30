import React, { useRef, useEffect, useState } from 'react'
import {
  X,
  ChevronRight,
  Info,
  ArrowUp,
  ArrowDown,
  Trash2,
  Download,
  Plus,
  CornerLeftUp,
} from 'lucide-react'
import { Source, CurriculumIcon, SearchBox, levelIcons } from './Workspace'
import { appearance } from './Pathway'
import {
  levels,
  frequencies,
  formats,
  duration,
  pathFor,
  requirements,
  matches,
  normalize,
  uid,
  savePlan,
  schedule,
  trainingCount,
  minutesOf,
  setDecision,
  removeRules,
  report,
} from './model'
export function Dialog({ title, close, children, drawer = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      className={drawer ? 'drawer' : ''}
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-content">
        {!drawer && (
          <div className="modal-title">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
              <X size={19} />
            </button>
          </div>
        )}
        {children}
      </div>
    </dialog>
  )
}

function Notice({ children }) {
  return (
    <div className="note">
      <Info size={17} />
      <span>{children}</span>
    </div>
  )
}

function Form({ title, close, submit, label, children, destructive, disabled, extra }) {
  const [error, setError] = useState('')
  function send(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const issue = submit(data)
    if (typeof issue === 'string') setError(issue)
  }
  return (
    <Dialog title={title} close={close}>
      <form onSubmit={send} onChange={() => setError('')}>
        <div className="form-body">
          {children}
          {error && (
            <p role="alert" className="validation">
              {error}
            </p>
          )}
        </div>
        <footer>
          {extra}
          <button type="button" className="btn outline" onClick={close}>
            {label ? 'Cancel' : 'Close'}
          </button>
          {label && (
            <button
              type="submit"
              disabled={disabled}
              className={'btn ' + (destructive ? 'danger' : 'solid')}
            >
              {label}
            </button>
          )}
        </footer>
      </form>
    </Dialog>
  )
}

function CurriculumSummary({ curriculum }) {
  return (
    <div className="curriculum-name summary">
      <CurriculumIcon curriculum={curriculum} />
      <div className="curriculum-text">
        <b>{curriculum.name}</b>
        <small>
          {curriculum.id}
          <i />
          {trainingCount(curriculum)}
          <i />
          {duration(curriculum.minutes)}
        </small>
      </div>
    </div>
  )
}

function Options({ items, initial, name, children }) {
  return (
    <label>
      {children}
      <select name={name} defaultValue={initial}>
        {items.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}

function swap(items, from, to) {
  const result = [...items]
  ;[result[from], result[to]] = [result[to], result[from]]
  return result
}

function MoveControls({ label, index, count, onMove }) {
  return (
    <span className="move-controls">
      {[-1, 1].map((dir) => {
        const Icon = dir < 0 ? ArrowUp : ArrowDown
        const text = 'Move ' + label + (dir < 0 ? ' up' : ' down')
        return (
          <button
            key={dir}
            className="icon-btn"
            type="button"
            aria-label={text}
            title={text}
            disabled={index + dir < 0 || index + dir >= count}
            onClick={() => onMove(index + dir)}
          >
            <Icon size={16} />
          </button>
        )
      })}
    </span>
  )
}

function Planner({ db, node, close, commit }) {
  const [groups, setGroups] = useState(() => schedule(db, node.id))
  const change = (id, patch) => setGroups((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)))
  function create() {
    const id = uid()
    setGroups([...groups, { id, name: '', node: node.id, rows: [] }])
    requestAnimationFrame(() => document.getElementById('phase-' + id)?.focus())
  }
  function save() {
    const names = groups.map((g) => normalize(g.name))
    if (names.includes('')) return 'Give each phase a name.'
    if (new Set(names).size !== names.length) return 'Use a different name for each phase.'
    const next = savePlan(db, node.id, groups)
    commit(
      next,
      'Training plan updated',
      node.name + ' · ' + groups.map((p) => p.name.trim()).join(' → '),
      { tab: 'all' },
    )
  }
  const referenced = (id) =>
    db.rules.some((r) => r.node !== node.id && r.phase === id) ||
    Object.entries(db.plans).some(
      ([owner, p]) => owner !== node.id && Object.values(p.moved).includes(id),
    )
  return (
    <Form
      title="Manage phases"
      close={close}
      submit={save}
      label="Save order"
      extra={
        <button type="button" className="text-btn add-phase" onClick={create}>
          <Plus size={17} />
          Add phase
        </button>
      }
    >
      <div className="plan">
        <p>
          New hires in <b>{node.name}</b> follow this sequence. Lower levels inherit it unless they set
          their own order.
        </p>
        {groups.map((group, i) => {
          const own = group.node === node.id
          const [PhaseIcon, tone] = appearance({ ...group, number: i + 1 })
          const owner = db.nodes.find((n) => n.id === group.node)
          return (
            <section className={'plan-block step-' + tone} key={group.id}>
              <div className="phase-heading">
                <span>
                  <PhaseIcon size={17} />
                  Phase {i + 1}
                </span>
                {own ? (
                  <label>
                    <input
                      aria-label={'Phase ' + (i + 1) + ' name'}
                      id={'phase-' + group.id}
                      required
                      maxLength={54}
                      value={group.name}
                      placeholder="Phase name"
                      onChange={(e) => change(group.id, { name: e.target.value })}
                    />
                  </label>
                ) : (
                  <div>
                    <b>{group.name}</b>
                    <small>From {owner.name}</small>
                  </div>
                )}
                {own && groups.length > 1 && !group.rows.length && !referenced(group.id) && (
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Delete empty phase"
                    title="Delete empty phase"
                    onClick={() => setGroups(groups.filter((g) => g.id !== group.id))}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                {groups.length > 1 && (
                  <MoveControls
                    label={'phase ' + (i + 1)}
                    index={i}
                    count={groups.length}
                    onMove={(to) => setGroups(swap(groups, i, to))}
                  />
                )}
              </div>
              {own && !group.rows.length && referenced(group.id) && (
                <p className="hint">A lower level still uses this phase.</p>
              )}
            </section>
          )
        })}
        {groups.some((group) => group.node !== node.id) && (
          <p className="hint">Rename inherited phases at their source.</p>
        )}
      </div>
    </Form>
  )
}

function TrainingList({ curriculum }) {
  return (
    <div>
      <h3>Training order</h3>
      <ol className="training-list">
        {curriculum.trainings.map((t, i) => (
          <li key={i}>
            <span>{i + 1}</span>
            <div>
              {t.name}
              <small>{t.format}</small>
            </div>
            <span>{duration(t.minutes)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function CurriculumFields({ curriculum }) {
  const [items, setItems] = useState(() =>
    (curriculum?.trainings || [{}]).map((t) => ({ ...t, key: uid() })),
  )
  function append() {
    const key = uid()
    setItems([...items, { key }])
    requestAnimationFrame(() => document.getElementById(key)?.focus())
  }
  return (
    <>
      <label>
        Curriculum name
        <input
          name="name"
          required
          maxLength="100"
          placeholder="e.g. Working at Heights"
          defaultValue={curriculum?.name}
        />
      </label>
      <label>
        Curriculum ID
        <input
          name="id"
          required
          pattern="[a-zA-Z0-9][a-zA-Z0-9._\-]*"
          title="Use letters, numbers, periods, underscores and hyphens"
          maxLength="24"
          placeholder="e.g. SAF-201"
          defaultValue={curriculum?.id}
          readOnly={!!curriculum}
        />
      </label>
      <div className="training-editor">
        <h3>Training order</h3>
        {items.map((item, i) => (
          <div key={item.key} className="training-item">
            <div className="edit-order">
              <b>Training {i + 1}</b>
              <MoveControls
                label={'training ' + (i + 1)}
                index={i}
                count={items.length}
                onMove={(to) => setItems(swap(items, i, to))}
              />
              <button
                type="button"
                className="icon-btn"
                disabled={items.length === 1}
                aria-label={'Remove training ' + (i + 1)}
                onClick={() => setItems(items.filter((t) => t.key !== item.key))}
              >
                <Trash2 size={16} />
              </button>
            </div>
            <label>
              Training name
              <input
                id={item.key}
                name={'title' + i}
                required
                maxLength="120"
                defaultValue={item.name}
                placeholder="Enter training name"
              />
            </label>
            <div className="paired">
              <Options name={'format' + i} items={formats} initial={item.format}>
                Format
              </Options>
              <label>
                Minutes
                <input
                  name={'minutes' + i}
                  type="number"
                  required
                  min={1}
                  max={99999}
                  defaultValue={item.minutes || 30}
                />
              </label>
            </div>
          </div>
        ))}
        <button type="button" className="text-btn" onClick={append}>
          <Plus size={16} />
          Add training
        </button>
      </div>
    </>
  )
}

function validCurriculum(db, values, existing) {
  const id = values.id.trim().toUpperCase(),
    name = values.name.trim()
  if (!name || !id) return 'Enter a curriculum name and ID.'
  if (db.curricula.some((c) => c.id !== existing?.id && c.id === id))
    return 'This ID is in use. Choose a unique ID.'
  if (db.curricula.some((c) => c.id !== existing?.id && normalize(c.name) === normalize(name)))
    return 'This curriculum already exists. Choose it from the library.'
  const trainings = []
  for (let i = 0; values['title' + i] !== undefined; i++) {
    const title = values['title' + i].trim()
    if (!title) return 'Enter a name for each training.'
    trainings.push({ name: title, format: values['format' + i], minutes: Number(values['minutes' + i]) })
  }
  if (!trainings.length) return 'Add at least one training.'
  return {
    id,
    name,
    trainings,
    minutes: minutesOf(trainings),
    icon: existing?.icon || 'BookOpen',
    tone: existing?.tone || 'purple',
  }
}

function Add({ db, node, close, commit, path, flow }) {
  const phases = schedule(db, node.id)
  const [phase, setPhase] = useState(flow.phase || phases.at(-1)?.id || 'new')
  const [custom, setCustom] = useState(false)
  const [query, setQuery] = useState('')
  const [ids, setIds] = useState([])
  const rows = requirements(db, node.id)
  const available = db.curricula.filter((c) => !rows.some((r) => r.curriculum.id === c.id))
  const found = available.filter((c) =>
    matches([c.name, c.id, ...c.trainings.map((t) => t.name)].join(' '), query),
  )
  const nested = db.rules.some(
    (rule) =>
      ids.includes(rule.curriculum) && pathFor(db.nodes, rule.node).some((n) => n.id === node.id),
  )
  function save(data) {
    const created = custom ? validCurriculum(db, data) : null
    if (typeof created === 'string') return created
    const selected = custom ? [created] : ids.map((id) => available.find((c) => c.id === id))
    if (!selected.length) return 'Select a curriculum first.'
    const fresh = phase === 'new'
    const target = fresh
      ? { name: data.phaseName.trim(), id: uid(), node: node.id }
      : phases.find((p) => p.id === phase)
    if (!target.name) return 'Enter a phase name.'
    if (fresh && phases.some((p) => normalize(p.name) === normalize(target.name)))
      return 'This phase already exists. Select it from the list.'
    const rules = selected.map((c) => ({
      node: node.id,
      id: uid(),
      curriculum: c.id,
      phase: target.id,
      frequency: data.frequency,
    }))
    commit(
      {
        ...db,
        curricula: custom ? [created, ...db.curricula] : db.curricula,
        rules: [...db.rules, ...rules],
        phases: fresh ? [...db.phases, target] : db.phases,
      },
      selected.length > 1 ? selected.length + ' requirements added' : 'Requirement added',
      node.name +
        ' · ' +
        target.name +
        ' · ' +
        selected.map((c) => c.name).join(', ') +
        ' · ' +
        data.frequency,
      { select: node.id },
    )
  }
  return (
    <Form
      title="Add requirement"
      close={close}
      submit={save}
      label={
        custom
          ? 'Create & assign'
          : ids.length > 1
            ? 'Add ' + ids.length + ' requirements'
            : 'Add requirement'
      }
      disabled={!custom && !ids.length}
    >
      <div className="target">
        <span>Assign to</span>
        <b>{path.map((n) => n.name).join(' / ')}</b>
      </div>
      <div className="paired">
        <label>
          Phase
          <select
            name="phase"
            aria-label="Phase"
            value={phase}
            onChange={(e) => setPhase(e.target.value)}
          >
            {phases.map((p) => (
              <option key={p.id} value={p.id}>
                {p.number} · {p.name}
              </option>
            ))}
            <option value="new">+ New phase</option>
          </select>
        </label>
        <Options name="frequency" items={frequencies} initial="One-time">
          Frequency
        </Options>
      </div>
      {phase === 'new' && (
        <label>
          New phase name
          <input name="phaseName" required maxLength={54} placeholder="e.g. Supervised practice" />
        </label>
      )}
      <div className="switcher">
        <button type="button" aria-pressed={!custom} onClick={() => setCustom(false)}>
          Curriculum library
        </button>
        <button type="button" aria-pressed={custom} onClick={() => setCustom(true)}>
          <Plus size={16} />
          New curriculum
        </button>
      </div>
      {custom ? (
        <CurriculumFields />
      ) : (
        <>
          <div className="picker">
            <SearchBox placeholder="Search available curricula" value={query} onChange={setQuery} />
            <div className="choices">
              {found.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={ids.includes(c.id)}
                    onChange={(e) =>
                      setIds(e.target.checked ? [...ids, c.id] : ids.filter((i) => i !== c.id))
                    }
                  />
                  <span>
                    {c.name}
                    <small>
                      {c.id} · {trainingCount(c)} · {duration(c.minutes)}
                    </small>
                  </span>
                </label>
              ))}
              {!found.length && (
                <p className="centered">
                  {query
                    ? 'No available curricula match. Try another name or create a new curriculum.'
                    : 'All curricula are already assigned. Create a new curriculum to add it here.'}
                </p>
              )}
            </div>
            <p className="hint">Already assigned and waived curricula are hidden.</p>
          </div>
          {nested && (
            <Notice>
              Some curricula are already assigned below this level. Those local schedules will stay in
              effect.
            </Notice>
          )}
        </>
      )}

      {path.length < 4 && (
        <p className="hint">This assignment applies to all levels under {node.name}.</p>
      )}
    </Form>
  )
}

function NodeEditor({ flow, db, path, close, commit }) {
  const { node: existing } = flow
  const [level, setLevel] = useState(
    existing ? path.length - 1 : flow.parent ? path.length : Math.min(3, path.length),
  )
  const possible = db.nodes.filter((n) => pathFor(db.nodes, n.id).length === level)
  function save({ parent, name }) {
    name = name.trim()
    if (!name) return 'Enter a name.'
    const parentId = existing ? existing.parent : parent
    if (
      db.nodes.some(
        (n) => n.id !== existing?.id && n.parent === parentId && normalize(n.name) === normalize(name),
      )
    )
      return 'That name is already in use at this level.'
    const record = { id: existing?.id || uid(), name, parent: parentId }
    const nodes = existing
      ? db.nodes.map((n) => (n.id === record.id ? record : n))
      : [...db.nodes, record]
    commit(
      { ...db, nodes },
      levels[level] + (existing ? ' renamed' : ' added'),
      existing
        ? existing.name + ' → ' + name
        : pathFor(nodes, record.id)
            .map((n) => n.name)
            .join(' / '),
      { select: record.id },
    )
  }
  return (
    <Form
      title={existing ? 'Rename ' + levels[level].toLowerCase() : 'Add to organization'}
      submit={save}
      close={close}
      label={existing ? 'Save changes' : 'Add ' + levels[level].toLowerCase()}
    >
      {!existing && (
        <>
          <label>
            Level
            <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {levels.slice(1).map((l, i) => (
                <option
                  key={l}
                  value={i + 1}
                  disabled={!db.nodes.some((n) => pathFor(db.nodes, n.id).length === i + 1)}
                >
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            Parent {levels[level - 1].toLowerCase()}
            <select name="parent" key={level} defaultValue={path[level - 1]?.id}>
              {possible.map((n) => (
                <option key={n.id} value={n.id}>
                  {pathFor(db.nodes, n.id)
                    .slice(level === 1 ? 0 : 1)
                    .map((p) => p.name)
                    .join(' / ')}
                </option>
              ))}
            </select>
          </label>
        </>
      )}
      <label>
        {levels[level]} name
        <input
          name="name"
          required
          maxLength={64}
          defaultValue={existing?.name}
          placeholder={'Enter ' + levels[level].toLowerCase() + ' name'}
        />
      </label>
      {!existing && <Notice>Training and exceptions from the parent will apply automatically.</Notice>}
    </Form>
  )
}

function Export({ db, node, close }) {
  function download({ scope }) {
    const data = report(db, scope === 'selected' ? node.id : null)
    const url = URL.createObjectURL(new Blob([data], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.download =
      'training-requirements-' +
      (scope === 'selected' ? node.name.replace(/[^a-z0-9]+/gi, '-') : 'organization') +
      '.csv'
    link.href = url
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    close()
  }
  return (
    <Form
      title="Export requirements"
      close={close}
      submit={download}
      label={
        <>
          <Download size={16} />
          Download CSV
        </>
      }
    >
      <label>
        Include
        <select name="scope">
          <option value="selected">{node.name} only</option>
          <option value="all">Entire organization</option>
        </select>
      </label>
      <p>
        Includes every training in phase and curriculum order, its frequency and any exception reasons.
        Search and filters won’t limit the export.
      </p>
    </Form>
  )
}

export function Workflow(props) {
  const { flow, db, node, path, close, commit, choose, open } = props
  const { type, row } = flow
  const curriculum = flow.curriculum || row?.curriculum
  const assignment = node.name + ' · ' + curriculum?.name
  const local = path.length === 4
  const assignments = curriculum ? db.rules.filter((r) => r.curriculum === curriculum.id) : []
  const appliedTo = local ? node.name : node.name + ' and its lower levels'
  switch (type) {
    case 'plan':
      return <Planner {...props} />
    case 'add':
      return <Add {...props} />
    case 'node':
      return <NodeEditor {...props} />
    case 'export':
      return <Export {...props} />
    case 'details':
      return (
        <Form
          title="Requirement details"
          close={close}
          label={row.direct ? 'Edit requirement' : row.waived ? 'Restore requirement' : 'Add exception'}
          submit={() => open(row.direct ? 'edit' : 'exception', { row })}
        >
          <CurriculumSummary curriculum={curriculum} />
          <TrainingList curriculum={curriculum} />
          <dl>
            <dt>Phase</dt>
            <dd>
              {row.phaseNumber} · {row.phaseName}
            </dd>
            <dt>Source</dt>
            <dd>
              <Source row={row} />
            </dd>
            <dt>Frequency</dt>
            <dd>{row.rule.frequency}</dd>
            <dt>Applies to</dt>
            <dd>{node.name}</dd>
            <dt>Status</dt>
            <dd>{row.waived ? 'Waived' : 'Required'}</dd>
            {row.decision && (
              <>
                <dt>{row.waived ? 'Waived at' : 'Restored at'}</dt>
                <dd>{row.decidedAt.name}</dd>
                {row.decision.reason && (
                  <>
                    <dt>Reason</dt>
                    <dd>{row.decision.reason}</dd>
                  </>
                )}
              </>
            )}
          </dl>
          {!row.direct && (
            <button type="button" className="text-btn" onClick={() => choose(row.source.id)}>
              <CornerLeftUp size={16} />
              Go to {row.source.name} to edit the assignment
            </button>
          )}
        </Form>
      )
    case 'edit':
      return (
        <Form
          title="Edit requirement"
          close={close}
          label="Save changes"
          submit={({ frequency }) =>
            commit(
              { ...db, rules: db.rules.map((r) => (r.id === row.rule.id ? { ...r, frequency } : r)) },
              'Requirement updated',
              assignment + ' · ' + frequency,
            )
          }
        >
          <CurriculumSummary curriculum={curriculum} />
          <Options name="frequency" items={frequencies} initial={row.rule.frequency}>
            Frequency
          </Options>
          <Notice>Applies to {appliedTo}. Existing exceptions will stay in place.</Notice>
        </Form>
      )
    case 'exception': {
      const restore = row.waived
      const label = restore ? 'Restore requirement' : 'Add exception'
      const baseRow = requirements(db, node.parent).find((r) => r.rule.id === row.rule.id)
      function save({ reason = '' }) {
        reason = reason.trim()
        if (!restore && !reason) return 'Enter a reason for the exception.'
        const next = setDecision(db, node.id, row.rule.id, !restore, reason)
        commit(
          next,
          restore ? 'Requirement restored' : 'Exception added',
          assignment + (reason ? ' · ' + reason : ''),
          { tab: restore ? 'all' : 'exceptions' },
        )
      }
      return (
        <Form title={label} close={close} submit={save} label={label}>
          <CurriculumSummary curriculum={curriculum} />
          <p>
            {restore ? 'Require this curriculum again for ' : 'Waive this inherited curriculum for '}
            <b>{appliedTo}</b>. Other branches will stay unchanged.
          </p>
          {restore ? (
            <Notice>
              Waived at {row.decidedAt.name} · {row.decision.reason}
            </Notice>
          ) : (
            <label>
              Reason for exception
              <textarea
                required
                maxLength={500}
                name="reason"
                placeholder="Explain why this curriculum doesn’t apply here."
                rows={3}
              />
            </label>
          )}
          {!restore && baseRow?.waived && (
            <p className="hint">
              The original exception from {baseRow.decidedAt.name} will apply again. Your note will be
              saved in the activity log.
            </p>
          )}
          {!local && (
            <p className="hint">Any more specific decisions below this level will remain in effect.</p>
          )}
        </Form>
      )
    }
    case 'remove':
      return (
        <Form
          title="Remove requirement?"
          label="Remove requirement"
          destructive
          close={close}
          submit={() => commit(removeRules(db, [row.rule.id]), 'Requirement removed', assignment)}
        >
          <CurriculumSummary curriculum={curriculum} />
          <p>
            This removes the assignment from {appliedTo}, including exceptions to this assignment. The
            curriculum stays in your library.
          </p>
        </Form>
      )
    case 'deleteNode': {
      const blocked = db.nodes.some((n) => n.parent === node.id)
      const ids = db.rules.filter((r) => r.node === node.id).map((r) => r.id)
      function remove() {
        if (blocked) return
        const next = removeRules(db, ids)
        next.plans = { ...next.plans }
        delete next.plans[node.id]
        commit(
          {
            ...next,
            phases: next.phases.filter((p) => p.node !== node.id),
            nodes: next.nodes.filter((n) => n.id !== node.id),
            decisions: next.decisions.filter((d) => d.node !== node.id),
          },
          levels[path.length - 1] + ' deleted',
          node.name,
          { select: node.parent },
        )
      }
      return (
        <Form
          title={'Delete ' + node.name + '?'}
          close={close}
          destructive
          label={!blocked ? 'Delete ' + levels[path.length - 1].toLowerCase() : null}
          submit={remove}
        >
          <p>
            {blocked
              ? 'Remove the ' +
                levels[path.length].toLowerCase() +
                's inside ' +
                node.name +
                ' before deleting it.'
              : 'This will permanently remove its ' +
                ids.length +
                ' direct assignments and any local exceptions. Your curriculum library stays intact.'}
          </p>
        </Form>
      )
    }
    case 'curriculum':
      return (
        <Form
          title={curriculum ? 'Edit curriculum' : 'New curriculum'}
          close={close}
          label={curriculum ? 'Save changes' : 'Create curriculum'}
          submit={(values) => {
            const result = validCurriculum(db, values, curriculum)
            if (typeof result === 'string') return result
            commit(
              {
                ...db,
                curricula: curriculum
                  ? db.curricula.map((c) => (c.id === curriculum.id ? result : c))
                  : [result, ...db.curricula],
              },
              curriculum ? 'Curriculum updated' : 'Curriculum created',
              result.name,
            )
          }}
        >
          <CurriculumFields curriculum={curriculum} />
          {curriculum && (
            <Notice>Curriculum details will change everywhere this curriculum is assigned.</Notice>
          )}
        </Form>
      )
    case 'libraryDetails':
      return (
        <Form
          title="Curriculum details"
          label="Edit curriculum"
          close={close}
          submit={() => open('curriculum', { curriculum })}
        >
          <CurriculumSummary curriculum={curriculum} />
          <TrainingList curriculum={curriculum} />
          <h3>Direct assignments</h3>
          {assignments.length ? (
            assignments.map((r) => (
              <button
                type="button"
                className="assignment-link"
                key={r.id}
                onClick={() => choose(r.node)}
              >
                {pathFor(db.nodes, r.node)
                  .map((n) => n.name)
                  .join(' / ')}
                <ChevronRight size={17} />
              </button>
            ))
          ) : (
            <p>Not assigned yet. Select a location in Requirements to add this curriculum.</p>
          )}
        </Form>
      )
    case 'deleteCurriculum':
      return (
        <Form
          title={'Delete ' + curriculum.name + '?'}
          close={close}
          destructive
          label={assignments.length ? null : 'Delete curriculum'}
          submit={() =>
            !assignments.length &&
            commit(
              { ...db, curricula: db.curricula.filter((c) => c.id !== curriculum.id) },
              'Curriculum deleted',
              curriculum.name,
            )
          }
        >
          {assignments.length ? (
            <>
              <p>Remove the curriculum from its assigned locations before deleting it.</p>
              <button
                className="text-btn"
                type="button"
                onClick={() => open('libraryDetails', { curriculum })}
              >
                View assignments
              </button>
            </>
          ) : (
            <p>This permanently removes the curriculum from your library.</p>
          )}
        </Form>
      )
    case 'profile':
      return (
        <Form
          title="Coordinator profile"
          close={close}
          label="Save changes"
          submit={({ name }) => {
            if (!name.trim()) return 'Enter a name.'
            commit({ ...db, user: name.trim() }, 'Profile updated', 'Display name changed')
          }}
        >
          <label>
            Display name
            <input name="name" defaultValue={db.user} maxLength={40} required />
          </label>
          <p>This name appears on new entries in the activity log.</p>
          <Notice>This preview uses sample data. Your changes are saved in this browser only.</Notice>
        </Form>
      )
    case 'help':
      return (
        <Form title="Managing training" close={close}>
          <p>
            Select a location in the organization to see all required training. Each level inherits
            training from the levels above it.
          </p>
          <div className="levels-guide">
            {levelIcons.map((Icon, i) => (
              <span key={i} className={'source level-' + i}>
                <Icon size={15} />
                {levels[i]}
              </span>
            ))}
          </div>
          <p>
            <b>Drag the dotted handles</b> to reorder phases or move curricula between them. Click a
            handle for move options, or focus it and use the up and down arrows. Undo reverses the last
            move.
          </p>
          <p>
            <b>Select a curriculum</b> to reorder its trainings. Training order changes everywhere that
            curriculum is used. Phase and curriculum moves apply to the selected branch.
          </p>
          <p>
            <b>Phase times</b> add up all required trainings once, excluding exceptions and future
            renewals. Select a phase to focus on it, then select it again to return to the entire plan.
          </p>
          <p>
            <b>Quick find</b> opens with Ctrl + K or Command + K. Search for a location, curriculum or
            training name and press Enter to open the selected result.
          </p>
          <p>
            <b>Direct requirements</b> are assigned here. Use Add requirement to choose curricula and set
            how often they repeat.
          </p>
          <p>
            <b>Inherited requirements</b> come from a parent. Select the curriculum’s source to edit it
            there, or use its actions menu to add an exception here.
          </p>
          <p>
            <b>Exceptions</b> apply to the selected branch. Restore a curriculum from the Exceptions tab
            to make it required again. A more specific assignment or decision takes priority.
          </p>
          <Notice>
            This preview uses sample data. Changes are saved in this browser only. Export a CSV to keep a
            copy of your requirements.
          </Notice>
        </Form>
      )
    default:
      return null
  }
}
