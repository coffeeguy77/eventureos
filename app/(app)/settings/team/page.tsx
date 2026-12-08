import { Check, Minus } from "lucide-react";
import { requireOrg } from "@/lib/context";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { Input, Label, Select } from "@/components/ui/form";
import { fmtDateTime, relative } from "@/lib/format";
import type { OrgRole } from "@/lib/types";
import { ActionButton, ActionForm, SubmitButton } from "../forms";
import { changeMemberRole, inviteMember, removeMember, resendInvitation, revokeInvitation } from "../actions";
import { PERMISSIONS, ROLE_HINT, ROLE_LABEL } from "../constants";
import { RosterToggle } from "./roster-toggle";
import { CrewList, type CrewMember } from "./crew-list";
import { staffMinHours } from "@/lib/crew/shifts";
import { AccessEditor } from "@/components/settings/access-editor";
import { ResetTwoStep, SetPassword } from "@/components/settings/set-password";
import { ACCESS_PRESETS, ADVISOR_SECTIONS, SECTIONS, businessSections } from "@/lib/access";

export const metadata = { title: "Team" };

type StaffRole = keyof typeof ROLE_LABEL;
type Row = {
  id: string; user_id: string; role: OrgRole; title: string | null; created_at: string; expires_at: string | null;
  auto_add_to_events: boolean; sees_job_details: boolean; access?: string[] | null;
  user: { full_name: string | null; email: string } | null;
};

export default async function TeamPage() {
  const { supabase, org, role, user } = await requireOrg();
  const canAdmin = role === "owner" || role === "admin";

  const [membersRes, invitesRes, crewRes] = await Promise.all([
    supabase
      .from("organisation_users")
      .select("id, user_id, role, title, created_at, expires_at, auto_add_to_events, sees_job_details, user:users!organisation_users_user_id_fkey(full_name, email)")
      .eq("organisation_id", org.id)
      .eq("status", "active")
      .neq("role", "customer")
      .order("created_at"),
    canAdmin
      ? supabase
          .from("organisation_invitations")
          .select("id, email, role, created_at, auto_add_to_events, sees_job_details, last_sent_at, inviter:users!organisation_invitations_invited_by_fkey(full_name, email)")
          .eq("organisation_id", org.id)
          .is("accepted_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    supabase.from("crew_members").select("id, name, email, phone, role, always_invite, active, hourly_rate, rank, app_invited_at, app_last_seen_at, user_id").eq("organisation_id", org.id).order("rank").order("name"),
  ]);
  // Before the staff-app database update the new columns don't exist yet
  const crewData = crewRes.error
    ? (await supabase.from("crew_members").select("id, name, email, phone, role, always_invite, active").eq("organisation_id", org.id).order("name")).data
    : crewRes.data;
  const crew = (crewData ?? []) as CrewMember[];
  // What each person can do (after the database update that adds it)
  const { data: skillRows, error: skillErr } = await supabase.from("crew_members").select("id, skills").eq("organisation_id", org.id);
  const skillsReady = !skillErr;
  for (const c of crew) c.skills = ((skillRows ?? []) as { id: string; skills: string[] | null }[]).find((x) => x.id === c.id)?.skills ?? [];
  const { data: salRows, error: salErr } = await supabase.from("crew_members").select("id, salaried").eq("organisation_id", org.id);
  const salaryReady = !salErr;
  for (const c of crew) c.salaried = !!((salRows ?? []) as { id: string; salaried: boolean }[]).find((x) => x.id === c.id)?.salaried;
  const { data: rosterRows } = await supabase.from("crew_members").select("id, on_roster").eq("organisation_id", org.id);
  for (const c of crew) c.on_roster = !!((rosterRows ?? []) as { id: string; on_roster: boolean }[]).find((x) => x.id === c.id)?.on_roster;
  const { data: extraRows } = await supabase.from("crew_member_emails").select("crew_member_id, email").eq("organisation_id", org.id);
  for (const c of crew) c.extra_emails = ((extraRows ?? []) as { crew_member_id: string; email: string }[]).filter((x) => x.crew_member_id === c.id).map((x) => x.email);
  const { data: orgRow } = await supabase.from("organisations").select("slug, staff_hourly_rate, settings").eq("id", org.id).maybeSingle();
  const staffApp = { ready: !crewRes.error, slug: (orgRow as { slug?: string } | null)?.slug ?? "", rate: Number((orgRow as { staff_hourly_rate?: number } | null)?.staff_hourly_rate ?? 30),
    minHours: staffMinHours((orgRow as { settings?: Record<string, unknown> } | null)?.settings), skillsReady, salaryReady };
  if (membersRes.error) throw new Error(`Could not load team: ${membersRes.error.message}`);
  // section access (after the 0072 database update)
  const [accM, accI] = await Promise.all([
    supabase.from("organisation_users").select("id, access").eq("organisation_id", org.id),
    canAdmin ? supabase.from("organisation_invitations").select("id, access").eq("organisation_id", org.id).is("accepted_at", null) : Promise.resolve({ data: [], error: null }),
  ]);
  const accessReady = !accM.error;
  const accessOf = new Map(([...(accM.data ?? []), ...(accI.data ?? [])] as { id: string; access: string[] | null }[]).map((r) => [r.id, r.access]));
  if (invitesRes.error) throw new Error(`Could not load invitations: ${invitesRes.error.message}`);

  const now = Date.now();
  const all = (membersRes.data ?? []) as unknown as Row[];
  const members = all.filter((m) => !m.expires_at);
  const support = all.filter((m) => m.expires_at && Date.parse(m.expires_at) > now);
  const invites = (invitesRes.data ?? []) as unknown as {
    id: string; email: string; role: StaffRole; created_at: string; auto_add_to_events: boolean; sees_job_details: boolean; last_sent_at: string | null; inviter: { full_name: string | null; email: string } | null;
  }[];
  const ownerCount = members.filter((m) => m.role === "owner").length;
  const roleOrder: StaffRole[] = ["owner", "admin", "manager", "sales", "staff", "advisor"];
  // what this business has: its apps, and Events only if it runs events
  const { orgAppAccess } = await import("@/lib/apps-server");
  const { appAllowed, appForPath } = await import("@/lib/apps");
  const appsOn = await orgAppAccess(org.id);
  const usesEvents = ((org.settings ?? {}) as { uses_events?: unknown }).uses_events !== false;
  const available = businessSections((p) => { const a = appForPath(p); return !a || appAllowed(appsOn, a); }, usesEvents).map((x) => x.key);
  // advisors (e.g. a business broker) can only be given apps the database opens to advisors
  const availableFor = (r: OrgRole) => (r === "advisor" ? available.filter((k) => ADVISOR_SECTIONS.includes(k)) : available);
  const toggles = (kind: "member" | "invite", id: string, auto: boolean, sees: boolean) => !usesEvents ? <span className="text-[0.75rem] text-ink-faint">—</span> : (
    <div className="space-y-1">
      <RosterToggle kind={kind} id={id} field="auto_add_to_events" value={auto} label="Add to every event" disabled={!canAdmin} />
      <RosterToggle kind={kind} id={id} field="sees_job_details" value={sees} label="Can see what's included" disabled={!canAdmin} />
    </div>
  );

  return (
    <>
      <Card className="mb-6">
        <CardHeader title="Staff list" subtitle="People who work your jobs. Add them to a job and they get the Google Calendar invite — and their shifts, job details and pay in the staff app. Order = preference: the top people get first pick of TBC jobs." />
        <CrewList rows={crew} canEdit={role === "owner" || role === "admin" || role === "manager"} canAdmin={canAdmin} app={staffApp} />
      </Card>
      <Card>
        <CardHeader
          title="Team"
          subtitle={`${members.length} ${members.length === 1 ? "person" : "people"} can sign in to ${org.name}.`}
        />
        {!canAdmin && (
          <p className="mx-5 mb-4 rounded-lg bg-zinc-50 px-3 py-2 text-[0.7812rem] text-ink-muted ring-1 ring-inset ring-line">
            Only owners and admins can invite people or change roles.
          </p>
        )}
        <ul className="divide-y divide-line border-t border-line md:hidden">
          {members.map((m) => {
            const name = m.user?.full_name ?? m.user?.email ?? "Team member";
            const isMe = m.user_id === user.id;
            const lastOwner = m.role === "owner" && ownerCount <= 1;
            const lockReason = !canAdmin ? null
              : isMe && m.role === "owner" ? "You can't change your own owner role"
              : m.role === "owner" && role !== "owner" ? "Only owners can change an owner"
              : lastOwner ? "The last owner can't be demoted"
              : null;
            const editable = canAdmin && !lockReason;
            const options = roleOrder.filter((r) => r !== "owner" || role === "owner");
            return (
              <li key={m.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar name={name} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[0.8438rem] font-medium text-ink">{name}{isMe && <span className="ml-1.5 text-[0.7188rem] font-normal text-ink-faint">(you)</span>}</div>
                    <div className="truncate text-[0.7812rem] text-ink-muted">{m.user?.email}</div>
                    <div className="truncate text-[0.75rem] text-ink-faint">{m.title ? `${m.title} · ` : ""}Joined {fmtDateTime(m.created_at, org.timezone, "date")}</div>
                  </div>
                  {!editable && (
                    <span title={lockReason ?? undefined} className="shrink-0">
                      <Badge tone={m.role === "owner" ? "brand" : "neutral"}>{ROLE_LABEL[m.role as StaffRole] ?? m.role}</Badge>
                    </span>
                  )}
                </div>
                {usesEvents && <div className="mt-2 pl-[44px]">{toggles("member", m.id, m.auto_add_to_events, m.sees_job_details)}</div>}
                {accessReady && m.role !== "owner" && m.role !== "staff" && <div className="mt-2 pl-[44px]"><AccessEditor kind="member" id={m.id} initial={accessOf.get(m.id) ?? null} disabled={!canAdmin || isMe} available={availableFor(m.role)} /></div>}
                {(editable || (canAdmin && !isMe && m.role !== "owner")) && (
                  <div className="mt-2.5 flex items-start gap-2 pl-[44px]">
                    {editable && (
                      <ActionForm action={changeMemberRole} showOk={false} className="min-w-0 flex-1">
                        <input type="hidden" name="member_id" value={m.id} />
                        <div className="flex items-center gap-1.5">
                          <Select name="role" defaultValue={m.role} aria-label={`Role for ${name}`} className="h-10 min-w-0 flex-1 py-1 text-[0.7812rem]">
                            {options.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                          </Select>
                          <SubmitButton size="sm" variant="secondary" pendingLabel="…" className="h-10">Save</SubmitButton>
                        </div>
                      </ActionForm>
                    )}
                    {canAdmin && !isMe && m.role !== "owner" && <><SetPassword memberId={m.id} name={name} /><ResetTwoStep memberId={m.id} name={name} /></>}
                    {canAdmin && !isMe && m.role !== "owner" && (
                      <ActionButton
                        action={removeMember.bind(null, m.id)}
                        variant="ghost"
                        className="h-10"
                        confirm={`Remove ${name} from ${org.name}? They'll lose access immediately.`}
                      >
                        Remove
                      </ActionButton>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <div className="hidden overflow-x-auto border-t border-line md:block">
          <table className="w-full min-w-[720px] text-[0.8125rem]">
            <thead>
              <tr className="text-left text-[0.7188rem] font-medium uppercase tracking-wide text-ink-faint">
                <th className="px-5 py-2.5 font-medium">Name</th>
                <th className="px-3 py-2.5 font-medium">Role</th>
                <th className="px-3 py-2.5 font-medium">Apps they see</th>
                {usesEvents && <th className="px-3 py-2.5 font-medium">Rostering</th>}
                <th className="px-3 py-2.5 font-medium">Joined</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((m) => {
                const name = m.user?.full_name ?? m.user?.email ?? "Team member";
                const isMe = m.user_id === user.id;
                const lastOwner = m.role === "owner" && ownerCount <= 1;
                // Who may change this person's role?
                const lockReason = !canAdmin ? null
                  : isMe && m.role === "owner" ? "You can't change your own owner role"
                  : m.role === "owner" && role !== "owner" ? "Only owners can change an owner"
                  : lastOwner ? "The last owner can't be demoted"
                  : null;
                const editable = canAdmin && !lockReason;
                const options = roleOrder.filter((r) => r !== "owner" || role === "owner");
                return (
                  <tr key={m.id} className="align-middle">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={name} size={30} />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink">{name}{isMe && <span className="ml-1.5 text-[0.7188rem] font-normal text-ink-faint">(you)</span>}</div>
                          <div className="truncate text-[0.75rem] text-ink-muted">{m.user?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {editable ? (
                        <ActionForm action={changeMemberRole} showOk={false}>
                          <input type="hidden" name="member_id" value={m.id} />
                          <div className="flex items-center gap-1.5">
                            <Select name="role" defaultValue={m.role} aria-label={`Role for ${name}`} className="h-8 w-[112px] py-1 text-[0.7812rem]">
                              {options.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                            </Select>
                            <SubmitButton size="sm" variant="secondary" pendingLabel="…">Save</SubmitButton>
                          </div>
                        </ActionForm>
                      ) : (
                        <span title={lockReason ?? undefined}>
                          <Badge tone={m.role === "owner" ? "brand" : "neutral"}>{ROLE_LABEL[m.role as StaffRole] ?? m.role}</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">{m.role === "owner" ? <span className="text-[0.75rem] text-ink-muted">Everything</span> : m.role === "staff" ? <span className="text-[0.75rem] text-ink-muted">My jobs</span> : accessReady ? <AccessEditor kind="member" id={m.id} initial={accessOf.get(m.id) ?? null} disabled={!canAdmin || isMe} available={availableFor(m.role)} /> : <span className="text-[0.75rem] text-ink-muted">All sections</span>}</td>
                    {usesEvents && <td className="px-3 py-3">{toggles("member", m.id, m.auto_add_to_events, m.sees_job_details)}</td>}
                    <td className="px-3 py-3 text-ink-muted" title={fmtDateTime(m.created_at, org.timezone)}>{fmtDateTime(m.created_at, org.timezone, "date")}</td>
                    <td className="px-5 py-3 text-right">
                      {canAdmin && !isMe && m.role !== "owner" && <div className="mb-1 flex flex-wrap justify-end gap-1"><SetPassword memberId={m.id} name={name} /><ResetTwoStep memberId={m.id} name={name} /></div>}
                      {canAdmin && !isMe && m.role !== "owner" && (
                        <ActionButton
                          action={removeMember.bind(null, m.id)}
                          variant="ghost"
                          confirm={`Remove ${name} from ${org.name}? They'll lose access immediately.`}
                        >
                          Remove
                        </ActionButton>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {support.length > 0 && (
        <Card>
          <CardHeader title="EventureOS Support access" subtitle="Temporary access granted by EventureOS to help with a support request. Everything they do is logged." />
          <ul className="divide-y divide-line border-t border-line">
            {support.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[0.8125rem] sm:px-5">
                <span className="min-w-0 break-words font-medium text-ink">{s.user?.full_name ?? s.user?.email}</span>
                <span className="text-ink-muted">Ends {relative(s.expires_at)} ({fmtDateTime(s.expires_at, org.timezone)})</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {canAdmin && (
        <Card>
          <CardHeader
            title="Invite someone"
            subtitle="We email and/or text them an invitation. They get access as soon as they create their account (or next sign in) with this email address."
          />
          <div className="border-t border-line px-5 py-5">
            <ActionForm action={inviteMember} resetOnOk>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end">
                <div>
                  <Label htmlFor="invite_email">Email</Label>
                  <Input id="invite_email" name="email" type="email" required placeholder="name@business.com.au" autoComplete="off" />
                </div>
                <div>
                  <Label htmlFor="invite_role">Role</Label>
                  <Select id="invite_role" name="role" defaultValue="staff">
                    {(["admin", "manager", "sales", "staff", "advisor"] as StaffRole[]).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]} — {ROLE_HINT[r]}</option>)}
                  </Select>
                </div>
                <SubmitButton pendingLabel="Inviting…" className="w-full sm:w-auto">Invite</SubmitButton>
              </div>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div><Label htmlFor="invite_mobile" hint="optional — to text the invite">Mobile</Label><Input id="invite_mobile" name="mobile" type="tel" inputMode="tel" placeholder="04xx xxx xxx" autoComplete="off" /></div>
                <div><Label htmlFor="invite_send">Send the invite by</Label>
                  <Select id="invite_send" name="send" defaultValue="email"><option value="email">Email</option><option value="sms">Text message</option><option value="both">Email and text</option></Select></div>
              </div>
              <div className="mt-3 max-w-md">
                <Label htmlFor="invite_access" hint="admins, managers, sales and advisors">Can open</Label>
                <Select id="invite_access" name="access" defaultValue="">
                  <option value="">All sections their role allows</option>
                  {ACCESS_PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label} only — {p.sections.map((k) => SECTIONS.find((x) => x.key === k)?.label).join(", ")}</option>)}
                </Select>
                <p className="mt-1 text-[0.7188rem] text-ink-faint">Choose exact sections any time after with the key button next to their name. An Advisor (such as a business broker) only ever gets apps opened to advisors — Business Sales for now — and nothing else, enforced by the database.</p>
              </div>
              {usesEvents && <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[0.7812rem] text-ink">
                <label className="flex items-center gap-2"><input type="checkbox" name="auto_add" className="h-4 w-4 rounded" />Add to every event (e.g. whoever does the rosters)</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="sees_details" className="h-4 w-4 rounded" />Can see what's included on their jobs (hours, coffees, catering — never prices)</label>
              </div>}
            </ActionForm>
          </div>
          <div className="border-t border-line">
            <div className="px-5 pb-1 pt-4 text-[0.75rem] font-medium uppercase tracking-wide text-ink-faint">Pending invitations</div>
            {invites.length === 0 ? (
              <EmptyState title="No pending invitations" />
            ) : (
              <ul className="divide-y divide-line">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3 sm:flex-wrap sm:px-5">
                    <div className="min-w-0">
                      <div className="truncate text-[0.8125rem] font-medium text-ink">{i.email}</div>
                      <div className="text-[0.75rem] text-ink-muted">
                        {ROLE_LABEL[i.role]} · invited {relative(i.created_at)}{i.inviter ? ` by ${i.inviter.full_name ?? i.inviter.email}` : ""}
                        {" · "}{i.last_sent_at ? `emailed ${relative(i.last_sent_at)}` : <span className="text-amber-700">not emailed yet</span>}
                      </div>
                    </div>
                    {accessReady && i.role !== "staff" && <AccessEditor kind="invite" id={i.id} initial={accessOf.get(i.id) ?? null} available={availableFor(i.role)} />}
                    {usesEvents && <div className="ml-auto mr-2 hidden sm:block">{toggles("invite", i.id, i.auto_add_to_events, i.sees_job_details)}</div>}
                    <ActionButton action={resendInvitation.bind(null, i.id)} variant="secondary" className="h-10 sm:h-8">
                      {i.last_sent_at ? "Email again" : "Send email"}
                    </ActionButton>
                    <ActionButton action={revokeInvitation.bind(null, i.id)} variant="ghost" className="h-10 sm:h-8" confirm={`Revoke the invitation for ${i.email}?`}>
                      Revoke
                    </ActionButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="What each role can do" subtitle="Customers never see the staff app — they only use the customer portal." />
        {/* phones: one block per role */}
        <div className="divide-y divide-line border-t border-line md:hidden">
          {roleOrder.map((r) => (
            <div key={r} className="px-4 py-3">
              <p className="text-[0.8125rem] font-semibold text-ink">{ROLE_LABEL[r]} <span className="font-normal text-ink-faint">— {ROLE_HINT[r]}</span></p>
              <ul className="mt-1.5 space-y-1 text-[0.7812rem]">
                {PERMISSIONS.map((p) => (
                  <li key={p.label} className="flex items-start gap-2">
                    {p[r] === true ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-label="Yes" /> : p[r] === "limited" ? <span className="mt-0.5 w-4 shrink-0 text-center text-[0.6875rem] font-semibold text-amber-700">½</span> : <Minus className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-label="No" />}
                    <span className={p[r] ? "text-ink" : "text-ink-faint"}>{p.label}{p[r] === "limited" ? " (limited)" : ""}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="hidden overflow-x-auto border-t border-line md:block">
          <table className="w-full text-[0.7812rem] md:min-w-[560px]">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-2.5 font-medium text-ink-faint md:px-5" />
                {roleOrder.map((r) => (
                  <th key={r} className="px-1.5 py-2.5 text-center font-medium text-ink md:px-3">
                    {ROLE_LABEL[r]}
                    <div className="hidden text-[0.6875rem] font-normal text-ink-faint md:block">{ROLE_HINT[r]}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PERMISSIONS.map((p) => (
                <tr key={p.label}>
                  <td className="px-4 py-2 text-ink md:px-5">{p.label}</td>
                  {roleOrder.map((r) => {
                    const v = p[r];
                    return (
                      <td key={r} className="px-1.5 py-2 text-center md:px-3">
                        {v === true ? <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Yes" />
                          : v === "limited" ? <span className="text-[0.7188rem] text-amber-700">Limited</span>
                          : <Minus className="mx-auto h-4 w-4 text-ink-faint" aria-label="No" />}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
