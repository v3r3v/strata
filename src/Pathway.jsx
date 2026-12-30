import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowRight,
  BookOpen,
  Clock3,
  Compass,
  GraduationCap,
  Layers,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Wrench,
  Award,
  ClipboardCheck,
  Rocket,
  MapPin,
  Flag,
  X,
} from 'lucide-react'

import { phaseItem, moveAttrs } from './useDragOrder'
const phaseKinds = {
  orientation: [Compass, 'violet'],
  safety: [ShieldCheck, 'azure'],
  practical: [Wrench, 'jade'],
  cert: [Award, 'orange'],
}
const alternatives = [
  [Flag, 'violet'],
  [ClipboardCheck, 'azure'],
  [MapPin, 'jade'],
  [Rocket, 'orange'],
]
export const appearance = (phase) =>
  phaseKinds[phase.id] || alternatives[(phase.number - 1) % alternatives.length]
export function shortDuration(mins) {
  const hours = Math.floor(mins / 60),
    minutes = mins % 60
  return [hours && hours + 'h', (minutes || !hours) && minutes + 'm'].filter(Boolean).join(' ')
}

export function Scene({ kind }) {
  return (
    <div className="world" aria-hidden="true">
      <svg className="wire" viewBox="0 0 700 220" fill="none" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="isometric" width="92" height="48" patternUnits="userSpaceOnUse">
            <path d="M0 0L92 48M0 48L92 0" stroke="#c7bfff" strokeOpacity=".22" strokeWidth=".85" />
            <circle cx="46" cy="24" r="1.5" fill="#ddd4ff" opacity=".5" />
          </pattern>
        </defs>
        <rect width="700" height="220" fill="url(#isometric)" />
        <g stroke="#c0acff" strokeWidth="1.2" opacity=".72">
          <path d="M-18 110L92 168L230 96L322 144L184 216L92 168" />
          <path d="M276 -24L184 24L322 96L505 0M416 192L598 96L690 144L734 121" />
          <path d="M276 120L276 72L368 24L414 48L506 0M552 24L644 72L690 48L736 72" />
          <path d="M505 241L644 168L736 216M-26 8L92 72L184 24" strokeDasharray="3 6" />
        </g>
        {[
          [92, 168],
          [184, 24],
          [230, 96],
          [276, 72],
          [598, 96],
          [644, 168],
          [644, 72],
          [690, 144],
          [184, 216],
        ].map(([x, y], i) => (
          <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
            <circle r="8" fill="#9b84ff" opacity=".21" />
            <circle r="4" fill="#b7abff" opacity=".6" />
            <circle r="2.2" fill="#fff" />
          </g>
        ))}
      </svg>
      <span className={'model model-' + kind} key={kind} />
    </div>
  )
}

export function sceneFor(path) {
  const node = path.at(-1)
  if (node.id === 'fork' || /forklift/i.test(node.name)) return 'fork'
  if (path.some((n) => n.id === 'wh') || node.id === 'ops') return 'warehouse'
  if (path.length <= 2) return 'company'
  return 'manual'
}

export function ScopeTotals({ groups }) {
  const active = groups.flatMap((group) => group.rows).filter((row) => !row.waived)
  const trainings = active.flatMap((row) => row.curriculum.trainings)
  const total = active.reduce((n, r) => n + r.curriculum.minutes, 0)
  return (
    <div className="scope-totals" aria-label="Onboarding plan totals">
      <span>
        <Layers />
        <b>{groups.length}</b> {groups.length === 1 ? 'phase' : 'phases'}
      </span>
      <span>
        <BookOpen />
        <b>{active.length}</b> {active.length === 1 ? 'curriculum' : 'curricula'}
      </span>
      <span>
        <GraduationCap />
        <b>{trainings.length}</b> {trainings.length === 1 ? 'training' : 'trainings'}
      </span>
      <span>
        <Clock3 />
        <b>{shortDuration(total)}</b> total
      </span>
    </div>
  )
}

export function PhasePath({ groups, focus, onFocus }) {
  const track = useRef(null)
  const [ends, setEnds] = useState({ start: true, end: true })
  useEffect(() => {
    const el = track.current
    const measure = () => {
      const start = el.scrollLeft <= 1
      const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2
      setEnds((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    el.addEventListener('scroll', measure)
    return () => {
      resize.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [])
  function step(sign) {
    const el = track.current
    el.scrollBy({
      left: sign * el.clientWidth * 0.8,
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <div className="journey" role="group" aria-label="Focus on a phase">
      {!ends.start && (
        <button className="path-arrow prev" aria-label="Previous phases" onClick={() => step(-1)}>
          <ChevronLeft size={17} />
        </button>
      )}
      <div className={'path-track' + (groups.length <= 4 ? ' compact-route' : '')} ref={track}>
        {groups.map((group, i) => {
          const [Icon, tone] = appearance(group)
          const mins = group.rows.reduce((n, row) => n + (row.waived ? 0 : row.curriculum.minutes), 0)
          const current = focus === group.id
          return (
            <div className={'stop step-' + tone} key={group.id}>
              {i > 0 && <ArrowRight className="join" size={17} />}
              <button
                {...moveAttrs(phaseItem(group, groups.length))}
                aria-label={
                  current ? 'Show all phases' : 'Focus on phase ' + group.number + ', ' + group.name
                }
                aria-pressed={current}
                title={current ? 'Show all phases' : 'Show only ' + group.name}
                onClick={() => onFocus(current ? null : group.id)}
              >
                <span className="stop-icon">
                  <Icon size={22} />
                </span>
                <span className="stop-copy">
                  <b>{group.name}</b>
                  <small>
                    <span>Phase {group.number}</span>
                    <i /> <span>{shortDuration(mins)}</span>
                  </small>
                </span>
                {current && <X className="clear-phase" size={14} />}
              </button>
            </div>
          )
        })}
      </div>
      {!ends.end && (
        <button className="path-arrow next" aria-label="Next phases" onClick={() => step(1)}>
          <ChevronRight size={17} />
        </button>
      )}
    </div>
  )
}
