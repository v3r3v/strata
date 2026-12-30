import React, { useState, useEffect } from 'react'
import {
  History,
  CheckCircle2,
  Search,
  CornerDownLeft,
  BookOpen,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react'
import {
  Header,
  levelIcons,
  Intro,
  Organization,
  RequirementList,
  CurriculumName,
  SearchBox,
  Empty,
  Menu,
} from './Workspace'
import { Dialog, Workflow } from './Workflow'
import { makeDemo, upgrade, storageKey, pathFor, matches, duration, trainingCount } from './model'

function readState() {
  try {
    const db = JSON.parse(localStorage.getItem(storageKey))
    return { db: upgrade(db) || makeDemo() }
  } catch {
    return { db: makeDemo(), error: true }
  }
}

function Library({ db, open }) {
  const [query, setQuery] = useState('')
  const list = db.curricula.filter((c) =>
    matches([c.name, c.id, ...c.trainings.map((t) => t.name)].join(' '), query),
  )
  return (
    <section className="panel secondary-panel">
      <div className="toolbar">
        <SearchBox placeholder="Search curricula" value={query} onChange={setQuery} />
        <span>{list.length} curricula</span>
      </div>
      {!list.length ? (
        <Empty title="No matching curricula" icon={BookOpen}>
          <button className="text-btn" onClick={() => setQuery('')}>
            Clear search
          </button>
        </Empty>
      ) : (
        <table className="listing library">
          <thead>
            <tr>
              <th>Curriculum</th>
              <th>Assigned at</th>
              <th>Duration</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {list.map((curriculum) => {
              const count = db.rules.filter((r) => r.curriculum === curriculum.id).length
              return (
                <tr key={curriculum.id}>
                  <td>
                    <CurriculumName
                      curriculum={curriculum}
                      onClick={() => open('libraryDetails', { curriculum })}
                    />
                  </td>
                  <td>
                    <button className="text-btn" onClick={() => open('libraryDetails', { curriculum })}>
                      {count ? count + ' location' + (count === 1 ? '' : 's') : 'Unassigned'}
                    </button>
                  </td>
                  <td>{duration(curriculum.minutes)}</td>
                  <td>
                    <Menu label={'Actions for ' + curriculum.name}>
                      <button onClick={() => open('curriculum', { curriculum })}>
                        <Pencil />
                        Edit curriculum
                      </button>
                      <button className="red" onClick={() => open('deleteCurriculum', { curriculum })}>
                        <Trash2 />
                        Delete curriculum
                      </button>
                    </Menu>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </section>
  )
}

function Activity({ db }) {
  const [query, setQuery] = useState('')
  const log = db.log.filter((e) => matches([e.user, e.action, e.details].join(' '), query))
  return (
    <section className="panel secondary-panel">
      {db.log.length > 0 && (
        <div className="toolbar">
          <SearchBox placeholder="Search activity" value={query} onChange={setQuery} />
          <span>
            {log.length} {log.length === 1 ? 'change' : 'changes'}
          </span>
        </div>
      )}
      {!log.length ? (
        <Empty title={query ? 'No matching changes' : 'No changes yet'} icon={History}>
          <p>
            {query
              ? 'Try a different curriculum or area.'
              : 'Your edits, assignments and exceptions will appear here.'}
          </p>
        </Empty>
      ) : (
        log.map((entry, i) => (
          <div key={i} className="log-row">
            <div>
              <b>{entry.action}</b>
              <p>{entry.details}</p>
            </div>
            <div>
              {entry.user}
              <p>
                {new Date(entry.time).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
          </div>
        ))
      )}
    </section>
  )
}

function QuickFind({ db, choose, open, close }) {
  const [term, setTerm] = useState('')
  const [cursor, setCursor] = useState(0)
  const input = React.useRef(null)
  const places = db.nodes.map((n) => {
    const path = pathFor(db.nodes, n.id)
    const detail =
      path
        .slice(0, -1)
        .map((p) => p.name)
        .join(' / ') || 'Company'
    const level = path.length - 1
    return {
      name: n.name,
      detail,
      Icon: levelIcons[level],
      tint: 'level-' + level,
      select: () => choose(n.id),
    }
  })
  const library = db.curricula.map((c) => ({
    name: c.name,
    detail: 'Curriculum · ' + c.id + ' · ' + trainingCount(c),
    terms: c.trainings.map((t) => t.name).join(' '),
    tint: 'level-3',
    Icon: BookOpen,
    select: () => open('libraryDetails', { curriculum: c }),
  }))
  const results = [...places, ...library]
    .filter((item) => matches([item.name, item.detail, item.terms].join(' '), term))
    .sort((a, b) => Number(matches(b.name, term)) - Number(matches(a.name, term)))
  useEffect(() => {
    input.current?.focus()
  }, [])
  function key(event) {
    if (!results.length) return
    if (event.key === 'Enter') {
      event.preventDefault()
      results[cursor].select()
    }
    if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault()
      const next = (cursor + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
      setCursor(next)
      document.getElementById('match-' + next)?.scrollIntoView({ block: 'nearest' })
    }
  }
  return (
    <Dialog title="Quick find" close={close}>
      <div className="finder">
        <div className="search">
          <Search size={18} />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls="finder-results"
            aria-activedescendant={results.length ? 'match-' + cursor : undefined}
            value={term}
            onKeyDown={key}
            onChange={(event) => {
              setTerm(event.target.value)
              setCursor(0)
            }}
            aria-label="Find a location or curriculum"
            placeholder="Search organization, curricula and trainings"
          />
        </div>
        <div className="matches" id="finder-results" role="listbox" aria-label="Quick find results">
          {results.map(({ name, detail, tint, Icon, select }, index) => (
            <button
              role="option"
              aria-selected={cursor === index}
              key={index}
              tabIndex={-1}
              id={'match-' + index}
              className={tint}
              onClick={select}
              onPointerMove={() => setCursor(index)}
            >
              <Icon size={18} />
              <span>
                {name}
                <small>{detail}</small>
              </span>
              {cursor === index && <CornerDownLeft size={16} />}
            </button>
          ))}
        </div>
        {!results.length && <p className="centered">No results. Try a different name or ID.</p>}
      </div>
    </Dialog>
  )
}

export default function App() {
  const [initial] = useState(readState)
  const [db, setDb] = useState(initial.db)
  const [error, setError] = useState(initial.error)
  const [selected, setSelected] = useState(() => {
    let last
    try {
      last = sessionStorage.getItem('strata-selection')
    } catch {
      /* Storage is optional. */
    }
    if (db.nodes.some((n) => n.id === last)) return last
    return db.nodes.some((n) => n.id === 'fork') ? 'fork' : 'all'
  })
  const [expanded, setExpanded] = useState(() => pathFor(db.nodes, selected).map((n) => n.id))
  const [screen, setScreen] = useState('requirements')
  const [tab, setTab] = useState('all')
  const [focus, setFocus] = useState(null)
  const [revision, setRevision] = useState(0)
  const [flow, setFlow] = useState(null)
  const [toast, setToast] = useState(null)
  const [mobile, setMobile] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    function key(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!document.querySelector('dialog[open]')) open('quick')
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const path = pathFor(db.nodes, selected)
  const node = path.at(-1)
  function open(type, props = {}) {
    setFlow({ type, ...(type === 'add' && focus ? { phase: focus } : {}), ...props })
  }
  function close() {
    setFlow(null)
  }
  function go(view) {
    setScreen(view)
    window.scrollTo(0, 0)
  }
  function choose(id, next = db) {
    const trail = pathFor(next.nodes, id)
    setFocus(null)
    setSelected(id)
    try {
      sessionStorage.setItem('strata-selection', id)
    } catch {
      /* Still navigate in memory. */
    }
    setExpanded((old) => [...new Set([...old, ...trail.map((n) => n.id)])])
    setTab('all')
    go('requirements')
    close()
  }
  function commit(next, action, details, opts = {}) {
    const changed = { ...next, log: [{ action, details, time: Date.now(), user: next.user }, ...db.log] }
    try {
      localStorage.setItem(storageKey, JSON.stringify(changed))
      setError(false)
    } catch {
      setError(true)
    }
    setDb(changed)
    if (flow?.type === 'plan') setFocus(null)
    if (!opts.reorder && !opts.undo) setRevision((n) => n + 1)
    if (opts.select) choose(opts.select, changed)
    if (opts.tab) setTab(opts.tab)
    setToast({
      action,
      undo: opts.reorder ? { previous: db, details, location: selected, focus } : null,
    })
    close()
  }
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(null), toast.undo ? 9000 : 3500)
    return () => clearTimeout(timeout)
  }, [toast])
  const org = { db, selected, choose, expanded, setExpanded, open }
  return (
    <div className={'app-frame' + (collapsed ? ' wide' : '')}>
      <Header
        user={db.user}
        {...{ screen, go, open, collapsed }}
        toggleTree={() => setCollapsed(!collapsed)}
        showMobile={() => setMobile(true)}
      />
      <div className="workspace-body">
        <Organization {...org} />
        <main className={'shell view-' + screen}>
          {error && (
            <div className="warning">
              <AlertTriangle size={17} />
              Browser storage is unavailable. Changes stay in this tab until it closes or reloads.
            </div>
          )}
          <Intro {...{ screen, open }} />
          {screen === 'library' ? (
            <Library {...{ db, open }} />
          ) : screen === 'activity' ? (
            <Activity db={db} />
          ) : (
            <div className="work">
              <RequirementList
                key={selected + revision}
                {...{ db, selected, open, choose, path, tab, setTab, focus, setFocus, commit }}
              />
            </div>
          )}
        </main>
      </div>
      {mobile && (
        <Dialog title="Organization" drawer close={() => setMobile(false)}>
          <Organization {...org} close={() => setMobile(false)} />
        </Dialog>
      )}
      {flow?.type === 'quick' ? (
        <QuickFind {...{ db, choose, open, close }} />
      ) : (
        flow && <Workflow key={flow.type} {...{ flow, db, node, path, open, close, commit, choose }} />
      )}
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={18} />
          <span>{toast.action}</span>
          {toast.undo && (
            <button
              className="undo-move"
              onClick={() => {
                const { previous, details, location, focus: restore } = toast.undo
                if (location === selected) setFocus(restore)
                commit(previous, 'Move undone', details, { undo: true })
              }}
            >
              Undo
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
