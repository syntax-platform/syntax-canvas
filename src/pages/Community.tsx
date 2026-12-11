import { useEffect, useMemo, useRef, useState } from 'react'
import {
  COMMUNITY_CATEGORIES,
  PREVIEW_MAX_HEIGHT,
  type CommunityCategory,
  type CommunityItem,
} from '../../shared/types'
import { api } from '../lib/api'
import { navigate } from '../App'
import { timeAgo } from '../lib/time'
import { CourseBar, SyntaxWord } from '../components/CourseBar'
import { AccountMenu } from '../components/DashShell'
import { FramePreview } from '../components/FramePreview'
import { posthog } from '../lib/posthog'
import { openCanvasTab } from '../lib/desktop'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Pressable } from '../components/ui/pressable'
import { SearchField } from '../components/ui/search-field'
import { MetaLine, Tile, TileBody, TileCover } from '../components/ui/tile'
import { Skeleton } from '../components/ui/skeleton'
import { Segmented, SegmentedItem } from '../components/ui/segmented'
import { Modal, ModalEyebrow, ModalTitle } from '../components/ui/modal'
import { CopyIcon } from '../components/ui/icons'
import { Toast } from '../components/ui/toast'
import { DashContent, DashLayout, DashMain } from '../components/ui/dash'
import { useT, type PlainMessageKey } from '../lib/i18n'
import { pressedKey } from '../lib/keys'

type Sort = 'trending' | 'newest'

const CATEGORY_LABEL = {
  school: 'community.categorySchool',
  grade: 'community.categoryGrade',
  subject: 'community.categorySubject',
} as const satisfies Record<CommunityCategory, PlainMessageKey>

const SHELF_LINE = {
  school: 'community.shelfSchool',
  grade: 'community.shelfGrade',
  subject: 'community.shelfSubject',
} as const satisfies Record<CommunityCategory, PlainMessageKey>

/** The community gallery: designs people have published for others to
 *  preview and copy. Browsing is read-only by construction — a card shows
 *  rendered frame images, and the only way in is a copy of your own. */
export function Community() {
  const t = useT()
  const [items, setItems] = useState<CommunityItem[] | null>(null)
  const [sort, setSort] = useState<Sort>('trending')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<CommunityItem | null>(null)
  const [copyingId, setCopyingId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    api.listCommunity().then(setItems).catch(console.error)
    posthog.capture('community_viewed')
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (pressedKey(e) === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      } else if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        searchRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  async function copy(item: CommunityItem) {
    if (copyingId) return
    setCopyingId(item.id)
    try {
      const canvas = await api.copyCommunityCanvas(item.id)
      posthog.capture('community_canvas_copied', { source: item.id, category: item.category })
      /* the count went up server-side; reflect it without a refetch */
      setItems((list) => list?.map((i) => (i.id === item.id ? { ...i, copyCount: i.copyCount + 1 } : i)) ?? null)
      setOpen(null)
      if (!openCanvasTab(canvas.id, canvas.name)) navigate(`/c/${canvas.id}`)
    } catch (error) {
      console.error(error)
      showToast(t('community.copyFailed'))
    } finally {
      setCopyingId(null)
    }
  }

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(null), 2400)
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (items ?? [])
      .filter(
        (item) =>
          !q ||
          item.name.toLowerCase().includes(q) ||
          (item.description ?? '').toLowerCase().includes(q) ||
          item.authorName.toLowerCase().includes(q),
      )
      .sort((a, b) =>
        sort === 'trending'
          ? b.copyCount - a.copyCount || b.publishedAt - a.publishedAt
          : b.publishedAt - a.publishedAt,
      )
  }, [items, query, sort])

  return (
    <DashLayout className="syntax-courses teacher-type md:grid-cols-1">
      <DashMain>
        <header className="syntax-bar">
          <SyntaxWord onClick={() => navigate('/')} />
          <CourseBar active="community" />
          <div className="syntax-bar-end">
            <AccountMenu face side="bottom" align="end" course />
          </div>
        </header>

        <DashContent className="px-0 pt-0 md:px-0 md:pt-0">
          <div className="syntax-library">
            <header className="syntax-library-head">
              <h1>{t('community.title')}</h1>
              <p className="syntax-library-count">
                {items === null ? '…' : t('community.subtitle', { count: items.length })}
              </p>
            </header>
            <div className="flex flex-wrap items-center gap-3">
              <SearchField
                ref={searchRef}
                className="min-w-0 max-w-[360px] flex-1"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('community.searchGallery')}
                aria-label={t('community.searchGallery')}
              />
              <Segmented
                className="flex-none"
                aria-label={t('community.sort')}
                value={sort}
                onValueChange={(next) => setSort(next as Sort)}
              >
                <SegmentedItem value="trending">{t('community.trending')}</SegmentedItem>
                <SegmentedItem value="newest">{t('community.newest')}</SegmentedItem>
              </Segmented>
            </div>

            <div className="flex flex-col gap-8">
              {COMMUNITY_CATEGORIES.map((cat) => {
                const onShelf = visible.filter((item) => item.category === cat)
                return (
                  <section key={cat} aria-label={t(CATEGORY_LABEL[cat])}>
                    <h2 className="syntax-shelf">{t(CATEGORY_LABEL[cat])}</h2>
                    <p className="syntax-library-count">{t(SHELF_LINE[cat])}</p>
                    {items === null ? (
                      <div className="mt-4">
                        <Skeleton index={0} shape="tile" aspect="16/10" />
                      </div>
                    ) : onShelf.length === 0 ? (
                      <p className="text-copy text-ink-faint">{t('community.shelfEmpty')}</p>
                    ) : (
                      <div className="mt-4 grid gap-3.5">
                        {onShelf.map((item) => (
                          <GalleryCard
                            key={item.id}
                            item={item}
                            copying={copyingId === item.id}
                            onOpen={() => setOpen(item)}
                            onCopy={() => copy(item)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )
              })}
            </div>
          </div>
        </DashContent>
      </DashMain>

      {open && (
        <DesignModal
          key={open.id}
          item={open}
          copying={copyingId === open.id}
          onCopy={() => copy(open)}
          onClose={() => setOpen(null)}
        />
      )}
      {toast && <Toast>{toast}</Toast>}
    </DashLayout>
  )
}

function GalleryCard({
  item,
  copying,
  onOpen,
  onCopy,
}: {
  item: CommunityItem
  copying: boolean
  onOpen: () => void
  onCopy: () => void
}) {
  const t = useT()
  const cover = item.frames[0]
  return (
    <Tile>
      <Pressable onClick={onOpen}>
        <TileCover aspect="16/10">
          <FramePreview frameId={cover?.id} empty={t('community.noPreview')} />
          {item.frames.length > 1 && (
            <Badge className="absolute left-2 top-2 bg-surface/90">
              {t('community.frames', { count: item.frames.length })}
            </Badge>
          )}
        </TileCover>
        <TileBody>
          <div className="truncate font-display text-copy font-semibold">{item.name}</div>
          {item.description && <p className="mt-1 line-clamp-2 text-label text-ink-soft">{item.description}</p>}
          <MetaLine className="mt-[7px]">
            <span className="truncate">{t('community.byAuthor', { name: item.authorName })}</span>
            <span className="flex-none">{t('community.copies', { count: item.copyCount })}</span>
          </MetaLine>
        </TileBody>
      </Pressable>
      <Button
        size="sm"
        variant="primary"
        disabled={copying}
        onClick={onCopy}
        className="absolute right-2 top-2 opacity-100 shadow-pop md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
      >
        <CopyIcon className="size-3.5" /> {copying ? t('community.copying') : t('community.useThis')}
      </Button>
    </Tile>
  )
}

/** One listing up close: every frame the owner published, at a glance,
 *  and the one action the gallery offers. */
function DesignModal({
  item,
  copying,
  onCopy,
  onClose,
}: {
  item: CommunityItem
  copying: boolean
  onCopy: () => void
  onClose: () => void
}) {
  const t = useT()
  return (
    <Modal size="xl" onClose={onClose}>
      <div className="min-w-0">
        <ModalEyebrow>{t(CATEGORY_LABEL[item.category])}</ModalEyebrow>
        <ModalTitle className="mt-1.5 truncate">{item.name}</ModalTitle>
        <p className="mt-1 text-caption text-ink-faint">
          {t('community.published', {
            name: item.authorName,
            time: timeAgo(item.publishedAt),
            copies: t('community.copies', { count: item.copyCount }),
          })}
        </p>
      </div>
      {item.description && <p className="mt-3 text-copy text-ink-soft">{item.description}</p>}
      <div className="-mx-5 mt-4 flex gap-3 overflow-x-auto px-5 pb-2">
        {item.frames.map((frame) => (
          <figure key={frame.id} className="flex-none">
            {/* one shared height so mixed artboards read as a row, not a
                staircase. The box takes the shape of the image it holds: the
                preview render clips tall frames at PREVIEW_MAX_HEIGHT, so a
                6000px landing page arrives as a landscape shot of its top —
                sizing to the frame's real height would squeeze that into a
                portrait sliver and crop the sides away. */}
            <div
              className="h-[300px] max-w-[min(520px,80vw)] overflow-hidden rounded-pill border border-line bg-paper-deep"
              style={{ aspectRatio: `${frame.width} / ${Math.min(frame.height, PREVIEW_MAX_HEIGHT)}` }}
            >
              <FramePreview frameId={frame.id} />
            </div>
            <figcaption className="mt-1.5 truncate text-caption text-ink-faint">
              {frame.name} · {Math.round(frame.width)}×{Math.round(frame.height)}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-4 flex flex-col items-stretch gap-2.5 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="text-caption text-ink-faint">{t('community.copyNote')}</span>
        <Button variant="primary" className="justify-center" disabled={copying} onClick={onCopy}>
          <CopyIcon className="size-4" /> {copying ? t('community.copying') : t('community.copyToMine')}
        </Button>
      </div>
    </Modal>
  )
}

/** A published frame through the public image pipeline. The frame id is
 *  all the gallery holds; a render that fails says so instead of leaving a
 *  blank tile that looks like an empty design. */
