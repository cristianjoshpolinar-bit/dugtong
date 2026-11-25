import { useState } from 'react'
import { Building, Check, Pencil, Plus, Search, ShieldCheck, UserX, Users, X } from 'lucide-react'
import { useStore } from '../../lib/store'
import { ROLE_LABEL, purokName } from '../../lib/constants'
import { clean, fmtDate, uid } from '../../lib/utils'
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, Tabs, Textarea, useConfirm, useToast } from '../../components/ui'
import type { Role, StakeholderOrg } from '../../lib/types'

const ORG_TYPES: StakeholderOrg['type'][] = ['Barangay', 'City Government', 'Academe', 'Private Sector', 'NGO', 'Market Association', 'Recovery Enterprise']

export default function AdminUsers() {
  const { db, user, reviewRoleRequest, setUserRole, setUserActive, upsertOrg } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const pending = db.users.filter((u) => u.roleStatus === 'pending')
  const [tab, setTab] = useState<'pending' | 'users' | 'orgs'>(pending.length ? 'pending' : 'users')
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [orgEdit, setOrgEdit] = useState<StakeholderOrg | null>(null)
  const users = db.users.filter((u) => (role === 'all' || u.role === role) && (!q.trim() || `${u.name} ${u.email}`.toLowerCase().includes(q.trim().toLowerCase())))

  const changeRole = async (id: string, r: Role) => {
    const u = db.users.find((x) => x.id === id)!
    if (!(await confirm({ title: `Change ${u.name}'s role?`, body: `${ROLE_LABEL[u.role]} → ${ROLE_LABEL[r]}. ${r === 'admin' ? 'Administrators have full access to all data and settings.' : ''}`, confirmLabel: 'Change role', danger: r === 'admin' }))) return
    try {
      setUserRole(id, r)
      toast('Role updated and logged.')
    } catch (e) {
      toast((e as Error).message, 'error')
    }
  }

  return (
    <div>
      <PageHeader title="Users & Stakeholders" icon={Users} subtitle="Verify elevated access, manage accounts, and maintain stakeholder organizations." />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'pending', label: 'Pending verification', count: pending.length }, { value: 'users', label: 'All users', count: db.users.length }, { value: 'orgs', label: 'Stakeholder organizations', count: db.orgs.length }]} />

      {tab === 'pending' && (pending.length === 0 ? <Card><EmptyState icon={ShieldCheck} title="No pending requests" body="Stakeholder and administrator access requests will appear here." /></Card> : (
        <div className="space-y-3">
          {pending.map((u) => (
            <Card key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <Avatar name={u.name} />
              <div className="flex-1">
                <p className="font-semibold text-forest-950">{u.name} <span className="text-sm font-normal text-gray-500">· {u.email}</span></p>
                <p className="text-sm text-gray-600">Requests <b>{u.requestedRole && ROLE_LABEL[u.requestedRole]}</b>{u.establishment && ` for ${u.establishment}`} · {purokName(u.purokId)} · Registered {fmtDate(u.createdAt)}</p>
                <p className="mt-1 text-[11px] text-amber-700">Verify identity and authorization offline (e.g., office ID, endorsement letter) before approving.</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" icon={X} onClick={async () => { if (await confirm({ title: 'Decline request?', confirmLabel: 'Decline', danger: true })) { reviewRoleRequest(u.id, false); toast('Request declined.') } }}>Decline</Button>
                <Button size="sm" icon={Check} onClick={async () => { if (await confirm({ title: `Approve ${u.requestedRole} access for ${u.name}?`, confirmLabel: 'Approve' })) { reviewRoleRequest(u.id, true); toast('Access approved.') } }}>Approve</Button>
              </div>
            </Card>
          ))}
        </div>
      ))}

      {tab === 'users' && (
        <Card>
          <div className="flex flex-wrap gap-2 border-b border-sage-100 p-3">
            <div className="relative min-w-56 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email…" className="h-10 pl-9" aria-label="Search users" /></div>
            <Select value={role} onChange={(e) => setRole(e.target.value)} className="h-10 w-auto" aria-label="Role"><option value="all">All roles</option>{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</Select>
          </div>
          <Table head={['User', 'Role', 'Area', 'Status', 'Joined', '']} empty={users.length === 0}>
            {users.map((u) => (
              <tr key={u.id} className={!u.active ? 'opacity-50' : undefined}>
                <td className="px-3 py-3"><div className="flex items-center gap-2.5"><Avatar name={u.name} className="size-8 text-xs" /><div><p className="font-medium text-forest-950">{u.name}{u.id === user?.id && ' (you)'}</p><p className="text-[11px] text-gray-500">{u.email} · {u.provider}</p></div></div></td>
                <td className="px-3 py-3">
                  <Select value={u.role} onChange={(e) => changeRole(u.id, e.target.value as Role)} disabled={u.id === user?.id} className="h-8 w-auto py-0 text-xs" aria-label={`Role for ${u.name}`}>
                    {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                  </Select>
                </td>
                <td className="px-3 py-3 text-xs text-gray-600">{u.role === 'stakeholder' ? db.orgs.find((o) => o.id === u.stakeholderOrgId)?.name.replace(/\(.*\)/, '') : purokName(u.purokId)}</td>
                <td className="px-3 py-3">{!u.active ? <Badge className="bg-gray-100 text-gray-600">Deactivated</Badge> : u.roleStatus === 'pending' ? <Badge className="bg-amber-100 text-amber-800">Pending</Badge> : !u.onboarded ? <Badge className="bg-blue-50 text-blue-700">Onboarding</Badge> : <Badge className="bg-green-100 text-green-800">Active</Badge>}</td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-gray-500">{fmtDate(u.createdAt)}</td>
                <td className="px-3 py-3 text-right">{u.id !== user?.id && <Button variant="ghost" size="sm" icon={UserX} onClick={async () => { if (await confirm({ title: `${u.active ? 'Deactivate' : 'Reactivate'} ${u.name}?`, body: u.active ? 'They will be unable to sign in.' : undefined, confirmLabel: u.active ? 'Deactivate' : 'Reactivate', danger: u.active })) { setUserActive(u.id, !u.active); toast(u.active ? 'Account deactivated.' : 'Account reactivated.') } }}>{u.active ? 'Deactivate' : 'Reactivate'}</Button>}</td>
              </tr>
            ))}
          </Table>
        </Card>
      )}

      {tab === 'orgs' && (
        <div>
          <div className="mb-3 flex justify-end"><Button size="sm" icon={Plus} onClick={() => setOrgEdit({ id: uid('org'), name: '', type: 'NGO', responsibilities: '', contactPerson: '' })}>Add organization</Button></div>
          <div className="grid gap-3 md:grid-cols-2">
            {db.orgs.map((o) => (
              <Card key={o.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-50 text-forest-800"><Building className="size-5" /></span><div><p className="font-semibold text-forest-950">{o.name}</p><Badge className="mt-1">{o.type}</Badge></div></div>
                  <button aria-label="Edit" onClick={() => setOrgEdit(structuredClone(o))} className="rounded-lg p-2 hover:bg-sage-100"><Pencil className="size-4" /></button>
                </div>
                <p className="mt-3 text-sm text-gray-600">{o.responsibilities}</p>
                <p className="mt-2 text-[11px] text-gray-500">Contact: {o.contactPerson} · {db.users.filter((u) => u.stakeholderOrgId === o.id && u.role === 'stakeholder').length} verified representative(s) · {db.reports.filter((r) => r.assignedOrgId === o.id && r.status !== 'Resolved').length} open assigned reports</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      <Modal open={!!orgEdit} onClose={() => setOrgEdit(null)} title="Stakeholder organization" footer={<><Button variant="ghost" onClick={() => setOrgEdit(null)}>Cancel</Button><Button onClick={() => { if (!orgEdit || clean(orgEdit.name).length < 3) return toast('Enter an organization name.', 'error'); upsertOrg({ ...orgEdit, name: clean(orgEdit.name, 120), responsibilities: clean(orgEdit.responsibilities, 600), contactPerson: clean(orgEdit.contactPerson, 80) }); setOrgEdit(null); toast('Organization saved.') }}>Save</Button></>}>
        {orgEdit && (
          <div className="space-y-4">
            <Field label="Name">{(id) => <Input id={id} value={orgEdit.name} onChange={(e) => setOrgEdit({ ...orgEdit, name: e.target.value })} />}</Field>
            <Field label="Type">{(id) => <Select id={id} value={orgEdit.type} onChange={(e) => setOrgEdit({ ...orgEdit, type: e.target.value as StakeholderOrg['type'] })}>{ORG_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>}</Field>
            <Field label="Responsibilities">{(id) => <Textarea id={id} value={orgEdit.responsibilities} onChange={(e) => setOrgEdit({ ...orgEdit, responsibilities: e.target.value })} />}</Field>
            <Field label="Contact person / position">{(id) => <Input id={id} value={orgEdit.contactPerson} onChange={(e) => setOrgEdit({ ...orgEdit, contactPerson: e.target.value })} />}</Field>
          </div>
        )}
      </Modal>
    </div>
  )
}
