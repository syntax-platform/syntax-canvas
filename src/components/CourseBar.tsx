import { useLayoutEffect, useRef, useState } from 'react'
import { navigate } from '../lib/navigate'
import { useT } from '../lib/i18n'
import { cn } from '@/lib/utils'
import { Pressable } from './ui/pressable'
import { Button } from './ui/button'
import chatgptMark from './ui/brand/chatgpt.svg'
import geminiMark from './ui/brand/gemini.svg'
import claudeMark from './ui/brand/claude.svg'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon } from './ui/icons'
import type { HomeScope } from './AppRail'

export type CourseTab = 'all' | 'mine' | 'shared' | 'community'

/** Courses and Shared. */
const TABS: CourseTab[] = ['all', 'shared']

/** Syntax, and Canvas in the dev rainbow. */
export function SyntaxWord({ onClick }: { onClick: () => void }) {
  return (
    <Pressable layout="inline" focus="ring" className="syntax-lockup" onClick={onClick}>
      <span className="syntax-mark">Syntax</span>
      <span className="syntax-canvas-word">Canvas</span>
    </Pressable>
  )
}

/** A header button. The marks stay clear of any fill, and the plus sits in front. */
export function ConnectAiButton({ onClick }: { onClick: () => void }) {
  const t = useT()
  return (
    <Button
      type="button"
      variant="default"
      size="bar"
      className="syntax-connect"
      aria-label={t('canvas.connectAiShort')}
      onClick={onClick}
    >
      <span className="syntax-connect-stack" aria-hidden>
        <img src={chatgptMark} alt="" width={18} height={18} draggable={false} />
        <img src={geminiMark} alt="" width={18} height={18} draggable={false} />
        <img src={claudeMark} alt="" width={18} height={18} draggable={false} />
        <span className="syntax-connect-plus">
          <PlusIcon className="size-[11px]" width={11} height={11} strokeWidth={2.4} />
        </span>
      </span>
    </Button>
  )
}

/** Courses, Yours, and Shared. Shelves are not a tab. */
export function CourseBar({ active, onScope }: { active: CourseTab | null; onScope?: (scope: HomeScope) => void }) {
  const t = useT()
  const slotRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLElement>(null)
  const tabRefs = useRef<Partial<Record<CourseTab, HTMLButtonElement | null>>>({})
  const [slider, setSlider] = useState<{ left: number; width: number; animate: boolean } | null>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const label: Record<CourseTab, string> = {
    all: t('rail.allCanvases'),
    mine: t('rail.ownedByMe'),
    shared: t('rail.sharedWithMe'),
    community: t('rail.community'),
  }

  useLayoutEffect(() => {
    const row = rowRef.current
    const scroller = scrollerRef.current
    const slot = slotRef.current
    const el = active ? tabRefs.current[active] : null
    if (!row || !scroller || !slot) return
    const place = () => {
      const left = scroller.scrollLeft > 2
      const right = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }))
      if (!el) return
      setSlider((prev) => {
        const next = { left: el.offsetLeft, width: el.offsetWidth, animate: prev !== null }
        if (prev && prev.left === next.left && prev.width === next.width && prev.animate === next.animate) return prev
        return next
      })
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(slot)
    ro.observe(row)
    scroller.addEventListener('scroll', place, { passive: true })
    return () => {
      ro.disconnect()
      scroller.removeEventListener('scroll', place)
    }
  }, [active, label.all, label.shared])

  useLayoutEffect(() => {
    const scroller = scrollerRef.current
    const el = active ? tabRefs.current[active] : null
    if (!scroller || !el || scroller.clientWidth < 8) return
    const start = el.offsetLeft
    const end = start + el.offsetWidth
    const viewStart = scroller.scrollLeft
    const viewEnd = viewStart + scroller.clientWidth
    if (start < viewStart + 28) scroller.scrollTo({ left: Math.max(0, start - 32), behavior: 'smooth' })
    else if (end > viewEnd - 28) scroller.scrollTo({ left: end - scroller.clientWidth + 32, behavior: 'smooth' })
  }, [active, label.all, label.shared])

  function nudge(dir: -1 | 1) {
    const scroller = scrollerRef.current
    if (!scroller) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    scroller.scrollBy({
      left: dir * Math.max(96, scroller.clientWidth * 0.6),
      behavior: reduce ? 'auto' : 'smooth',
    })
  }

  function go(tab: CourseTab) {
    if (tab === 'community') {
      navigate('/community')
      return
    }
    if (onScope) onScope(tab)
    else navigate(tab === 'all' ? '/' : `/?scope=${encodeURIComponent(tab)}`)
  }

  return (
    <div ref={slotRef} className="syntax-tab-slot">
      {edges.left && (
        <Pressable
          layout="inline"
          focus="ring"
          className="syntax-tab-arrow is-left"
          aria-label={t('canvas.tabsBack')}
          onClick={() => nudge(-1)}
        >
          <ChevronLeftIcon width={14} height={14} />
        </Pressable>
      )}
      <div ref={scrollerRef} className="syntax-tab-scroller">
        <nav ref={rowRef} aria-label={t('rail.navigation')} className="syntax-tabs">
          {slider && (
            <span
              className={cn('syntax-tab-slider', !slider.animate && 'is-instant')}
              style={{ width: slider.width, transform: `translate3d(${slider.left}px, 0, 0)` }}
              aria-hidden
            />
          )}
          {TABS.map((tab) => {
            const on = active === tab
            return (
              <Pressable
                key={tab}
                ref={(node) => {
                  tabRefs.current[tab] = node
                }}
                focus="ring"
                layout="inline"
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'syntax-tab transition-colors duration-normal ease-out-quad motion-reduce:transition-none',
                )}
                onClick={() => go(tab)}
              >
                {label[tab]}
              </Pressable>
            )
          })}
        </nav>
      </div>
      {edges.right && (
        <Pressable
          layout="inline"
          focus="ring"
          className="syntax-tab-arrow is-right"
          aria-label={t('canvas.tabsForward')}
          onClick={() => nudge(1)}
        >
          <ChevronRightIcon width={14} height={14} />
        </Pressable>
      )}
    </div>
  )
}
