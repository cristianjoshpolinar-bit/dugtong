import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Award, Bell, BellOff, BookOpen, CalendarClock, CheckCheck, ClipboardList, Megaphone, PartyPopper, Smartphone, Trash2, TriangleAlert, Trophy, Users } from 'lucide-react'
import { useStore } from '../../lib/store'
import { NOTIF_LABEL } from '../../lib/constants'
import { timeAgo } from '../../lib/utils'
import { Button, Card, DemoTag, EmptyState, PageHeader, Segmented, Tabs, Toggle, useConfirm, useToast, cx } from '../../components/ui'
import type { NotificationCategory } from '../../lib/types'

const ICON: Record<NotificationCategory, typeof Bell> = {
  collection: CalendarClock, schedule_change: CalendarClock, delay: TriangleAlert, announcement: Megaphone, report: ClipboardList,
  competition_milestone: Award, competition_result: Trophy, iec: BookOpen, activity: Users,
}
const TONE: Partial<Record<NotificationCategory, string>> = { delay: 'bg-amber-100 text-amber-700', competition_milestone: 'bg-gold-100 text-gold-700', competition_result: 'bg-gold-100 text-gold-700', report: 'bg-blue-50 text-blue-700' }

export default function Notifications() {
  const { myNotifications, markRead, markAllRead, clearRead, user, setPref, unread } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState<'inbox' | 'prefs'>('inbox')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'))
  const list = myNotifications.filter((n) => filter === 'all' || !n.read)
  const today = list.filter((n) => Date.now() - new Date(n.createdAt).getTime() < 86400000)
  const earlier = list.filter((n) => Date.now() - new Date(n.createdAt).getTime() >= 86400000)

  const enablePush = async () => {
    if (!('Notification' in window)) return toast('Not supported on this browser.', 'error')
    const p = await Notification.requestPermission()
    setPerm(p)
    if (p === 'granted') {
      localStorage.setItem('dugtong.browserNotif', '1')
      toast('Browser notifications enabled.')
    }
  }

  const group = (title: string, items: typeof list) =>
    items.length > 0 && (
      <div>
        <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-gray-400">{title}</p>
        <Card className="divide-y divide-sage-100 overflow-hidden">
          {items.map((n) => {
            const I = ICON[n.category]
            return (
              <button key={n.id} onClick={() => { markRead(n.id); if (n.link) nav(n.link.split('?')[0]) }} className={cx('flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-sage-50', !n.read && 'bg-gold-50/40')}>
                <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-xl', TONE[n.category] ?? 'bg-sage-100 text-forest-800')}><I className="size-[18px]" /></span>
                <div className="min-w-0 flex-1">
                  <p className={cx('text-sm', n.read ? 'text-gray-700' : 'font-semibold text-forest-950')}>{n.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{n.body}</p>
                  <p className="mt-1 text-[11px] text-gray-400">{timeAgo(n.createdAt)} · {NOTIF_LABEL[n.category]}</p>
                </div>
                {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-gold-500" aria-label="Unread" />}
              </button>
            )
          })}
        </Card>
      </div>
    )

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Notifications" icon={Bell} actions={tab === 'inbox' && (
        <>
          <Button variant="outline" size="sm" icon={CheckCheck} onClick={() => { markAllRead(); toast('All marked as read.') }} disabled={!unread}>Mark all read</Button>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={async () => { if (await confirm({ title: 'Clear read notifications?', body: 'Read notifications will be removed from your history.', confirmLabel: 'Clear', danger: true })) { clearRead(); toast('Cleared read notifications.') } }}>Clear read</Button>
        </>
      )} />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'inbox', label: 'Inbox', count: unread }, { value: 'prefs', label: 'Preferences' }]} />
      {tab === 'inbox' ? (
        <div className="space-y-5">
          <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: `Unread (${unread})` }]} />
          {list.length === 0 ? <Card><EmptyState icon={filter === 'unread' ? PartyPopper : BellOff} title={filter === 'unread' ? 'You’re all caught up!' : 'No notifications yet'} body="Collection reminders, report updates, and announcements will appear here." /></Card> : (
            <>
              {group('Today', today)}
              {group('Earlier', earlier)}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="divide-y divide-sage-100 px-4">
            {user && (Object.keys(NOTIF_LABEL) as NotificationCategory[]).map((c) => (
              <Toggle key={c} checked={user.notificationPrefs[c]} onChange={(v) => setPref(c, v)} label={NOTIF_LABEL[c]} />
            ))}
          </Card>
          <Card className="p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-forest-950"><Smartphone className="size-4 text-sage-500" /> Push notifications <DemoTag>Preview</DemoTag></p>
            <p className="mt-1 text-xs text-gray-500">In-app notifications are active. Device push notifications (when the app is closed) are prepared and will be enabled once a push service is connected. For now you can allow browser alerts while DUGTONG is open.</p>
            <div className="mt-3 flex items-center gap-3">
              <Button size="sm" variant="secondary" onClick={enablePush} disabled={perm === 'granted' || perm === 'unsupported'}>{perm === 'granted' ? 'Browser alerts enabled' : perm === 'unsupported' ? 'Not supported' : 'Allow browser alerts'}</Button>
              <span className="text-[11px] text-gray-400">Permission: {perm}</span>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
