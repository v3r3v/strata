import React, { useState, useMemo, useRef, useEffect, useId } from 'react'
import { Scene, sceneFor, PhasePath, ScopeTotals, appearance } from './Pathway'
import { adjacent, atEnd, reorder } from './reorder'
import { curriculumItem, moveAttrs, phaseItem, trainingItem, useDragOrder } from './useDragOrder'
import { createPortal } from 'react-dom'
import {
  Users,
  Building2,
  LayoutGrid,
  ClipboardList,
  ChevronRight,
  Plus,
  Search,
  X,
  MoreHorizontal,
  ClipboardCheck,
  ShieldCheck,
  BookOpen,
  HeartPulse,
  Siren,
  TriangleAlert,
  Flame,
  LockKeyhole,
  HardHat,
  Package,
  Boxes,
  Warehouse,
  Forklift,
  Wrench,
  CircleHelp,
  History,
  Download,
  ChevronDown,
  SlidersHorizontal,
  Pencil,
  Trash2,
  Eye,
  CornerLeftUp,
  Ban,
  Undo2,
  ChevronsDownUp,
  ChevronsUpDown,
  Layers,
  ListOrdered,
  PanelLeftClose,
  PanelLeftOpen,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from 'lucide-react'
import {
  levels,
  matches,
  duration,
  schedule,
  trainingCount,
  pathFor,
  formats,
  frequencies,
} from './model'

export const levelIcons = [Users, Building2, LayoutGrid, ClipboardList]
const icons = {
  Users,
  ClipboardCheck,
  ShieldCheck,
  BookOpen,
  HeartPulse,
  Siren,
  TriangleAlert,
  Flame,
  LockKeyhole,
  HardHat,
  Package,
  Boxes,
  Warehouse,
  Forklift,
  Wrench,
}
export function CurriculumIcon({ curriculum }) {
  const Icon = icons[curriculum.icon] || BookOpen
  return (
    <span className={'curriculum-icon ' + curriculum.tone}>
      <Icon size={19} />
    </span>
  )
}

export function Menu({
  label,
  children,
  trigger,
  align = 'right',
  className = '',
  panelClass = '',
  hint,
  onKeyDown,
}) {
  const [position, setPosition] = useState(null)
  const anchor = useRef()
  const panel = useRef()
  const id = useId()
  function close() {
    setPosition(null)
  }
  useEffect(() => {
    if (!position) return
    const el = panel.current
    function place() {
      if (!anchor.current) return
      const rect = anchor.current.getBoundingClientRect()
      if (rect.bottom < 0 || rect.top > innerHeight) {
        close()
        return
      }
      const w = el.offsetWidth,
        h = el.offsetHeight
      const left = align === 'left' ? rect.left : rect.right - w
      el.style.left = Math.max(10, Math.min(innerWidth - w - 10, left)) + 'px'
      el.style.top =
        Math.max(
          8,
          Math.min(
            innerHeight - h - 10,
            rect.bottom + h + 12 > innerHeight && rect.top > h ? rect.top - h - 6 : rect.bottom + 6,
          ),
        ) + 'px'
      el.style.visibility = 'visible'
    }
    place()
    el.querySelector('button, input, select')?.focus({ preventScroll: true })
    function outside(e) {
      if (!el.contains(e.target) && !anchor.current?.contains(e.target)) close()
    }
    function key(e) {
      if (e.key === 'Escape') {
        close()
        anchor.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', close)
    }
  }, [position, align])
  return (
    <>
      <button
        type="button"
        ref={anchor}
        className={className || 'icon-btn'}
        title={hint || label}
        onKeyDown={onKeyDown}
        aria-keyshortcuts={onKeyDown ? 'ArrowUp ArrowDown' : undefined}
        aria-label={label}
        aria-expanded={!!position}
        aria-controls={position ? id : undefined}
        onClick={() => (position ? close() : setPosition({}))}
      >
        {trigger || <MoreHorizontal size={19} />}
      </button>
      {position &&
        createPortal(
          <div
            id={id}
            ref={panel}
            className={'menu ' + panelClass}
            style={{ visibility: 'hidden' }}
            onClick={(e) => {
              if (e.target.closest('button:not([data-stay])')) {
                anchor.current?.focus({ preventScroll: true })
                close()
              }
            }}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  )
}

export function SearchBox({ value, onChange, placeholder }) {
  const input = useRef()
  return (
    <div className="search">
      <Search size={17} />
      <input
        ref={input}
        aria-label={placeholder}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            onChange('')
          }
        }}
      />
      {value && (
        <button
          type="button"
          className="icon-btn mini"
          title="Clear search"
          aria-label="Clear search"
          onClick={() => {
            onChange('')
            input.current.focus()
          }}
        >
          <X size={15} />
        </button>
      )}
    </div>
  )
}

export function Header({ user, screen, go, open, collapsed, toggleTree, showMobile }) {
  const initials = user
    .split(/\s+/)
    .slice(0, 2)
    .map((v) => v[0])
    .join('')
    .toUpperCase()
  return (
    <header className="topbar">
      <div className="shell top-inner">
        <div className="brand-zone">
          <button
            className="icon-btn mobile-org"
            title="Organization"
            aria-label="Organization"
            onClick={showMobile}
          >
            <PanelLeftOpen size={20} />
          </button>
          <button className="brand" onClick={() => go('requirements')}>
            <img src="/strata.svg" alt="" />
            Strata
          </button>
          <button
            className="icon-btn toggle-tree"
            onClick={toggleTree}
            title={collapsed ? 'Show organization' : 'Hide organization'}
            aria-label={collapsed ? 'Show organization' : 'Hide organization'}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
        <nav aria-label="Main">
          {[
            [ClipboardCheck, 'Requirements', 'requirements'],
            [BookOpen, 'Curriculum library', 'library'],
            [History, 'Activity log', 'activity'],
          ].map(([Icon, text, id]) => (
            <button
              className={screen === id ? 'active' : ''}
              aria-current={screen === id ? 'page' : undefined}
              key={id}
              onClick={() => go(id)}
            >
              <Icon size={18} />
              {text}
            </button>
          ))}
        </nav>
        <div className="account">
          <button
            className="quick-open"
            aria-label="Quick find"
            title="Quick find (Ctrl + K)"
            onClick={() => open('quick')}
          >
            <Search size={16} />
            <span>Quick find</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button className="icon-btn help" title="Help" aria-label="Help" onClick={() => open('help')}>
            <CircleHelp size={21} />
          </button>
          <span className="divider" />
          <button className="profile" onClick={() => open('profile')} aria-label="Coordinator profile">
            <span className="avatar">{initials}</span>
            <span className="profile-copy">
              <b>{user}</b>
              <small>Training Coordinator</small>
            </span>
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </header>
  )
}

export function Organization({ db, selected, choose, expanded, setExpanded, open, close }) {
  const [q, setQ] = useState('')
  const hit = useMemo(
    () =>
      new Set(
        db.nodes
          .filter((n) => matches(n.name, q))
          .flatMap((n) => pathFor(db.nodes, n.id).map((p) => p.id)),
      ),
    [db.nodes, q],
  )
  const parents = [...new Set(db.nodes.map((n) => n.parent).filter(Boolean))]
  const collapse = expanded.length > 0
  function branch(node, level) {
    if (q && !hit.has(node.id)) return null
    const children = db.nodes.filter((n) => n.parent === node.id)
    const isOpen = q ? true : expanded.includes(node.id)
    const current = selected === node.id
    const Icon = levelIcons[level]
    return (
      <li key={node.id}>
        <div
          className={'tree-row level-' + level + (current ? ' current' : '')}
          style={{ '--depth': level }}
        >
          {children.length > 0 && !q ? (
            <button
              className="expander"
              aria-label={(isOpen ? 'Collapse ' : 'Expand ') + node.name}
              aria-expanded={isOpen}
              onClick={() =>
                setExpanded(isOpen ? expanded.filter((id) => id !== node.id) : [...expanded, node.id])
              }
            >
              <ChevronRight size={15} className={isOpen ? 'turned' : ''} />
            </button>
          ) : (
            <span className="spacer" />
          )}
          <button
            className="node"
            aria-current={current ? 'true' : undefined}
            title={node.name + ' · ' + levels[level]}
            onClick={() => {
              choose(node.id)
              setQ('')
              close?.()
            }}
          >
            {node.id === 'fork' ? <Forklift size={18} /> : <Icon size={17} />}
            <span>{node.name}</span>
          </button>
        </div>
        {!!children.length && isOpen && (
          <ul style={{ '--line': level }}>{children.map((c) => branch(c, level + 1))}</ul>
        )}
      </li>
    )
  }
  return (
    <aside className="organization panel" aria-label="Organization">
      <div className="org-heading">
        <h2>Organization</h2>
        <button
          className="icon-btn"
          title={collapse ? 'Collapse all' : 'Expand all'}
          aria-label={collapse ? 'Collapse all' : 'Expand all'}
          onClick={() => {
            setQ('')
            setExpanded(collapse ? [] : parents)
          }}
        >
          {collapse ? <ChevronsDownUp size={17} /> : <ChevronsUpDown size={17} />}
        </button>
        <button
          className="icon-btn"
          title="Add to organization"
          aria-label="Add to organization"
          onClick={() => {
            close?.()
            open('node', { mode: 'new' })
          }}
        >
          <Plus size={19} />
        </button>
        {close && (
          <button className="icon-btn" aria-label="Close organization" onClick={close}>
            <X size={19} />
          </button>
        )}
      </div>
      <SearchBox placeholder="Search organization" value={q} onChange={setQ} />
      <div className="tree-scroll">
        <ul className="tree">{branch(db.nodes[0], 0)}</ul>
        {!hit.size && <p className="subtle centered">No matching departments, areas or tasks.</p>}
      </div>
      <div className="legend">
        {levels.map((name, i) => {
          const Icon = levelIcons[i]
          return (
            <span key={name} className={'level-' + i}>
              <Icon size={15} />
              {name}
            </span>
          )
        })}
      </div>
    </aside>
  )
}

export function Source({ row }) {
  const Icon = levelIcons[row.level]
  return (
    <span className={'source level-' + row.level}>
      <Icon size={14} />
      <span>{row.direct ? 'This ' + levels[row.level].toLowerCase() : row.source.name}</span>
    </span>
  )
}

export function Empty({ title, children, icon: Icon = Search }) {
  return (
    <div className="empty">
      <Icon size={26} />
      <h3>{title}</h3>
      {children}
    </div>
  )
}

export function ScopeHeader({ path, open, choose, groups }) {
  const level = path.length - 1,
    node = path.at(-1)
  const Icon = levelIcons[level]
  return (
    <div className="scope-head">
      <Scene kind={sceneFor(path)} />
      <div className="scope-copy">
        {level > 0 && (
          <div className="crumbs">
            {path.slice(0, -1).map((parent, i) => {
              const Parent = levelIcons[i]
              return (
                <React.Fragment key={parent.id}>
                  {i > 0 && <ChevronRight size={13} />}
                  <button onClick={() => choose(parent.id)}>
                    <Parent size={15} />
                    {parent.name}
                  </button>
                </React.Fragment>
              )
            })}
          </div>
        )}
        <div className="scope-name">
          <h2>{node.name}</h2>
          <span className="scope-badge">
            <Icon size={14} />
            {levels[level]}
          </span>
          <Menu label={'Manage ' + node.name} className="icon-btn bordered manage">
            {level < 3 && (
              <button onClick={() => open('node', { mode: 'new', parent: node.id })}>
                <Plus />
                Add {levels[level + 1].toLowerCase()}
              </button>
            )}
            <button onClick={() => open('node', { mode: 'edit', node })}>
              <Pencil />
              Rename {levels[level].toLowerCase()}
            </button>
            {level !== 0 && (
              <button className="red" onClick={() => open('deleteNode', { node })}>
                <Trash2 />
                Delete {levels[level].toLowerCase()}
              </button>
            )}
          </Menu>
        </div>
        <ScopeTotals groups={groups} />
      </div>
    </div>
  )
}

function RowMenu({ row, open, choose }) {
  return (
    <Menu label={'Actions for ' + row.curriculum.name}>
      <button onClick={() => open('details', { row })}>
        <Eye />
        View details
      </button>
      {row.direct ? (
        <>
          <button onClick={() => open('edit', { row })}>
            <Pencil />
            Edit requirement
          </button>
          <button className="red" onClick={() => open('remove', { row })}>
            <Trash2 />
            Remove requirement
          </button>
        </>
      ) : (
        <>
          <button onClick={() => choose(row.source.id)}>
            <CornerLeftUp />
            Go to source
          </button>
          <button onClick={() => open('exception', { row })}>
            {row.waived ? (
              <>
                <Undo2 />
                Restore requirement
              </>
            ) : (
              <>
                <Ban />
                Add exception
              </>
            )}
          </button>
        </>
      )}
    </Menu>
  )
}

export function CurriculumName({ curriculum, onClick, expanded }) {
  return (
    <button className="curriculum-name" aria-expanded={expanded} onClick={onClick}>
      <CurriculumIcon curriculum={curriculum} />
      <span className="curriculum-text">
        <b>{curriculum.name}</b>
        <small>
          {curriculum.id}
          <i />
          {trainingCount(curriculum)}
          {expanded !== undefined && <ChevronDown className="disclose" size={14} />}
        </small>
      </span>
    </button>
  )
}

function MoveGrip({ item, groups, move }) {
  const before = adjacent(groups, item, -1)
  const after = adjacent(groups, item, 1)
  const across = item.kind === 'curriculum' && groups.length > 1
  const description = 'Move ' + item.kind + ' ' + item.label
  if (!before && !after && !across) return <span className="grip-space" />
  return (
    <Menu
      label={description}
      hint="Drag, use ↑ and ↓, or click for move options"
      className="move-grip"
      panelClass="move-menu"
      align="left"
      trigger={<GripVertical size={17} />}
      onKeyDown={(event) => {
        if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return
        event.preventDefault()
        const target = event.key === 'ArrowUp' ? before : after
        if (target) move(item, target)
      }}
    >
      {before && (
        <button onClick={() => move(item, before)}>
          <ArrowUp />
          Move up
        </button>
      )}
      {after && (
        <button onClick={() => move(item, after)}>
          <ArrowDown />
          Move down
        </button>
      )}
      {across && (
        <>
          <div className="move-label">Move to phase</div>
          {groups.map(
            (g, i) =>
              g.id !== item.parent && (
                <button key={g.id} onClick={() => move(item, atEnd(g, item))}>
                  <span>{i + 1}</span>
                  {g.name}
                </button>
              ),
          )}
        </>
      )}
    </Menu>
  )
}

function CurriculumRow({ row, exceptional, move, groups, expanded, toggle, open, choose }) {
  const item = curriculumItem(row)
  const curriculum = row.curriculum
  const attrs = exceptional ? {} : moveAttrs(item)
  return (
    <>
      <tr className={'requirement-row' + (expanded ? ' is-open' : '')} {...attrs}>
        <td>
          <div className="ordered">
            {!exceptional && <MoveGrip {...{ item, move, groups }} />}
            <CurriculumName curriculum={curriculum} expanded={expanded} onClick={toggle} />
          </div>
        </td>
        <td>
          {row.direct ? (
            <Source row={row} />
          ) : (
            <button
              className="go-source"
              title={'Go to ' + row.source.name}
              onClick={() => choose(row.source.id)}
            >
              <Source row={row} />
            </button>
          )}
        </td>
        <td className={exceptional ? 'reason-cell' : ''}>
          {exceptional ? row.decision.reason : row.rule.frequency}
        </td>
        <td>{exceptional ? row.decidedAt.name : duration(curriculum.minutes)}</td>
        <td>
          <RowMenu {...{ row, open, choose }} />
        </td>
      </tr>
      {expanded && (
        <tr className="training-detail" {...attrs}>
          <td colSpan={5}>
            <div className="inline-trainings">
              <div className="inline-head">
                <span>
                  <Layers size={15} />
                  {curriculum.trainings.length === 1
                    ? 'Shared curriculum'
                    : 'Training order applies to all assignments.'}
                </span>
                <button className="text-btn" onClick={() => open('curriculum', { curriculum })}>
                  Edit curriculum
                </button>
              </div>
              <ol aria-label={'Trainings in ' + curriculum.name}>
                {curriculum.trainings.map((training, index) => {
                  const child = trainingItem(curriculum, index)
                  return (
                    <li key={index} {...moveAttrs(child)}>
                      <MoveGrip item={child} groups={groups} move={move} />
                      <span className="sequence-index">{index + 1}</span>
                      <strong>{training.name}</strong>
                      <span className="format">{training.format}</span>
                      <span className="minutes">{duration(training.minutes)}</span>
                    </li>
                  )
                })}
              </ol>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export function RequirementList({
  db,
  selected,
  open,
  choose,
  path,
  tab,
  setTab,
  focus,
  setFocus,
  commit,
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState({})
  const [folded, setFolded] = useState([])
  const [expanded, setExpanded] = useState([])
  const groups = schedule(db, selected)
  function move(item, target) {
    const change = reorder(db, path.at(-1), groups, item, target)
    if (!change) return
    if (item.kind === 'curriculum') {
      setFolded((ids) => ids.filter((id) => id !== target.group))
      if (focus && target.group !== focus) setFocus(target.group)
    }
    commit(change.next, change.action, change.details, { reorder: true })
    requestAnimationFrame(() => {
      const entries = [...document.querySelectorAll('.requirements-table [data-move]')]
      const destination = entries.find(
        (el) =>
          el.dataset.move === item.kind &&
          (item.kind === 'training'
            ? el.dataset.parent === item.parent && Number(el.dataset.index) === target.index
            : el.dataset.id === item.id),
      )
      const grip = destination?.querySelector('.move-grip')
      grip?.focus({ preventScroll: true })
      if (grip && grip.matches(':focus-visible')) grip.scrollIntoView({ block: 'nearest' })
    })
  }
  const drag = useDragOrder(groups, move)
  const scoped = focus ? groups.filter((p) => p.id === focus) : groups
  const rows = scoped.flatMap((p) => p.rows)
  const active = rows.filter((r) => !r.waived)
  const tabs = [
    ['all', 'All', active],
    ['direct', 'Direct', active.filter((r) => r.direct)],
    ['inherited', 'Inherited', active.filter((r) => !r.direct)],
    ['exceptions', 'Exceptions', rows.filter((r) => r.waived)],
  ]
  const count = Object.values(filter).filter(Boolean).length
  const clear = () => {
    setQuery('')
    setFilter({})
  }
  const visible = tabs
    .find(([key]) => tab === key)[2]
    .filter(
      ({ curriculum: c, source, rule, phaseName }) =>
        matches(
          [c.name, c.id, phaseName, ...c.trainings.map((t) => t.name), source.name].join(' '),
          query,
        ) &&
        (!filter.source || source.id === filter.source) &&
        (!filter.frequency || rule.frequency === filter.frequency) &&
        (!filter.format || c.trainings.some((t) => t.format === filter.format)),
    )
  const showEmpty = tab === 'all' && !query && !count
  const view = scoped
    .map((group) => ({ ...group, rows: visible.filter((r) => r.phase === group.id) }))
    .filter((p) => showEmpty || p.rows.length > 0)
  const flip = (id) => setFolded(folded.includes(id) ? folded.filter((x) => x !== id) : [...folded, id])
  const exceptional = tab === 'exceptions'
  return (
    <section className="requirements" onPointerDown={drag}>
      <div className="overview">
        <ScopeHeader {...{ path, open, choose, groups }} />
        {groups.length > 1 && (
          <PhasePath
            groups={groups}
            focus={focus}
            onFocus={(id) => {
              setFocus(id)
              setTab('all')
              clear()
              setFolded([])
            }}
          />
        )}
      </div>
      <div className="panel register">
        <div className="register-controls">
          {path.length === 1 ? (
            <h2 className="company-heading">Required for everyone</h2>
          ) : (
            <div className="tabs" aria-label="Requirement views">
              {tabs.map(([key, name, set]) => (
                <button
                  key={key}
                  aria-pressed={tab === key}
                  className={tab === key ? 'active' : ''}
                  onClick={() => {
                    setTab(key)
                    clear()
                    setFolded([])
                  }}
                >
                  <span className="tab-label">{name}</span>
                  <span className="counter">{set.length}</span>
                </button>
              ))}
            </div>
          )}
          <div className="toolbar">
            <SearchBox
              placeholder="Search curricula or trainings"
              value={query}
              onChange={(q) => {
                setQuery(q)
                setFolded([])
              }}
            />
            <Menu
              label="Filters"
              hint={count ? count + ' active filters' : 'Filters'}
              className={'btn outline filter' + (count ? ' filtering' : '')}
              trigger={
                <>
                  <SlidersHorizontal size={16} /> <span>Filters{count ? ' (' + count + ')' : ''}</span>
                </>
              }
              panelClass="filter-menu"
            >
              <div className="filter-header">
                Filters
                <button data-stay onClick={() => setFilter({})}>
                  Reset
                </button>
              </div>
              {[
                ...(path.length > 1 ? [['source', 'Source', path.map((n) => [n.id, n.name])]] : []),
                ['frequency', 'Frequency', frequencies.map((v) => [v, v])],
                ['format', 'Format', formats.map((v) => [v, v])],
              ].map(([key, label, opts]) => (
                <label key={key}>
                  {label}
                  <select
                    value={filter[key] || ''}
                    onChange={(e) => {
                      setFilter({ ...filter, [key]: e.target.value })
                      setFolded([])
                    }}
                  >
                    <option value="">Any {label.toLowerCase()}</option>
                    {opts.map(([v, t]) => (
                      <option key={v} value={v}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <button className="btn solid">Done</button>
            </Menu>
          </div>
        </div>
        {view.length > 0 ? (
          <table className="listing requirements-table">
            <thead>
              <tr>
                <th>Curriculum</th>
                <th>Source</th>
                <th>{exceptional ? 'Exception reason' : 'Frequency'}</th>
                <th>{exceptional ? 'Waived at' : 'Duration'}</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            {view.map((group) => {
              const [, tone] = appearance(group)
              const closed = folded.includes(group.id)
              const number = group.rows.length
              return (
                <tbody key={group.id} className={'step-' + tone}>
                  <tr className="phase-row" {...moveAttrs(phaseItem(group, groups.length))}>
                    <th scope="rowgroup" colSpan={5}>
                      <div className="phase-bar">
                        <MoveGrip item={phaseItem(group, groups.length)} move={move} groups={groups} />
                        <button
                          className="phase-toggle"
                          aria-expanded={!closed}
                          onClick={() => flip(group.id)}
                        >
                          <ChevronRight size={16} className={closed ? '' : 'turned'} />
                          <span>Phase {group.number}</span>
                          <strong>{group.name}</strong>
                          <small>
                            {number} {number === 1 ? 'curriculum' : 'curricula'}
                          </small>
                        </button>
                        {!exceptional && (
                          <button
                            className="icon-btn"
                            title={'Add requirement to ' + group.name}
                            aria-label={'Add requirement to ' + group.name}
                            onClick={() => open('add', { phase: group.id })}
                          >
                            <Plus size={17} />
                          </button>
                        )}
                      </div>
                    </th>
                  </tr>
                  {!closed &&
                    group.rows.map((row) => (
                      <CurriculumRow
                        key={row.rule.id}
                        {...{ row, exceptional, move, groups, open, choose }}
                        expanded={expanded.includes(row.rule.id)}
                        toggle={() =>
                          setExpanded((ids) =>
                            ids.includes(row.rule.id)
                              ? ids.filter((id) => id !== row.rule.id)
                              : [...ids, row.rule.id],
                          )
                        }
                      />
                    ))}
                  {!closed && !number && (
                    <tr className="phase-empty" {...moveAttrs(phaseItem(group, groups.length))}>
                      <td colSpan={5}>
                        <button className="text-btn" onClick={() => open('add', { phase: group.id })}>
                          Drop a curriculum here or select one
                        </button>
                      </td>
                    </tr>
                  )}
                </tbody>
              )
            })}
          </table>
        ) : query || count ? (
          <Empty title="No matching requirements">
            <button className="text-btn" onClick={clear}>
              Clear search and filters
            </button>
          </Empty>
        ) : exceptional ? (
          <Empty title="No exceptions" icon={ShieldCheck}>
            <p>
              Waive an inherited requirement from its actions menu. You can review and restore it here.
            </p>
          </Empty>
        ) : tab === 'inherited' ? (
          <Empty title="No inherited requirements" icon={Layers}>
            <p>Requirements from higher levels appear here automatically.</p>
          </Empty>
        ) : (
          <Empty title="No requirements assigned" icon={ClipboardCheck}>
            <button className="text-btn" onClick={() => open('add')}>
              Add a requirement
            </button>
          </Empty>
        )}
        {visible.length > 0 && (query || count > 0) && (
          <div className="list-foot">
            {visible.length} {exceptional ? 'exception' : 'requirement'}
            {visible.length !== 1 ? 's' : ''}
            <button className="text-btn" onClick={clear}>
              Clear search and filters
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

export function Intro({ screen, open }) {
  const [title, desc] = {
    requirements: ['Training requirements'],
    library: ['Curriculum library', 'Build reusable curricula and set the order of their trainings.'],
    activity: [
      'Activity log',
      'Review changes to your organization and training requirements on this browser.',
    ],
  }[screen]
  return (
    <div className="intro">
      <div>
        <h1>{title}</h1>
        {screen !== 'requirements' && <p>{desc}</p>}
      </div>
      {screen === 'requirements' && (
        <div className="actions">
          <button
            className="btn outline"
            aria-label="Export"
            title="Export"
            onClick={() => open('export')}
          >
            <Download size={17} />
            <span>Export</span>
          </button>
          <button
            className="btn outline filter plan-trigger"
            title="Manage phases"
            aria-label="Manage phases"
            onClick={() => open('plan')}
          >
            <ListOrdered size={17} />
            <span>Manage phases</span>
          </button>
          <button className="btn solid" onClick={() => open('add')}>
            <Plus size={19} />
            Add requirement
          </button>
        </div>
      )}
      {screen === 'library' && (
        <button className="btn solid" onClick={() => open('curriculum')}>
          <Plus size={19} />
          New curriculum
        </button>
      )}
    </div>
  )
}
