"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { adminApi } from "@/lib/admin-api";
import { CopyButton } from "@/components/copy-button";
import { PERMS, type Perm } from "@/lib/perms";

interface Member { id: string; name: string; disabled: boolean; createdAt: string; perms: Perm[] }
interface Entry { at: string; by: string; action: string; detail: string }

/** A readable password that is easy to read out over the phone. */
function generatePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => chars[b % chars.length]).join("");
  return `${pick(4)}-${pick(4)}-${pick(4)}`;
}

const when = (iso: string) => new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", dateStyle: "medium", timeStyle: "short" });

/** Tick boxes for what a person may do. */
function PermPicker({ value, onChange, idPrefix }: { value: Perm[]; onChange: (p: Perm[]) => void; idPrefix: string }) {
  const toggle = (id: Perm) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="field-label">What can they do?</legend>
      {PERMS.map((p) => (
        <label key={p.id} htmlFor={`${idPrefix}-${p.id}`} className="flex items-start gap-3 text-sm">
          <input id={`${idPrefix}-${p.id}`} type="checkbox" className="mt-1 size-4 accent-[#6b4f2a]" checked={value.includes(p.id)} onChange={() => toggle(p.id)} />
          <span><span className="font-medium">{p.label}</span><span className="block text-xs leading-relaxed text-muted">{p.hint}</span></span>
        </label>
      ))}
    </fieldset>
  );
}

/** Owner only: staff accounts, what each may do, and a record of what they did. */
export function StaffManager() {
  const [staff, setStaff] = useState<Member[] | null>(null);
  const [activity, setActivity] = useState<Entry[] | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState(generatePassword);
  const [perms, setPerms] = useState<Perm[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Perm[]>([]);
  const [error, setError] = useState("");
  const [shown, setShown] = useState<{ name: string; password: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setStaff((await adminApi<{ staff: Member[] }>("/api/admin/staff", "GET")).staff);
      setActivity((await adminApi<{ activity: Entry[] }>("/api/admin/activity", "GET")).activity);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load staff."); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act<T>(fn: () => Promise<T>) {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  const add = (e: FormEvent) => { e.preventDefault(); void act(async () => {
    if (!perms.length) throw new Error("Tick at least one thing this person can do.");
    const r = await adminApi<{ staff: Member[] }>("/api/admin/staff", "POST", { name, password, permissions: perms });
    setStaff(r.staff); setShown({ name: name.trim(), password }); setName(""); setPassword(generatePassword()); setPerms([]);
  }); };

  const reset = (m: Member) => void act(async () => {
    const pw = generatePassword();
    if (!window.confirm(`Reset the password for ${m.name}? They will be signed out.`)) return;
    const r = await adminApi<{ staff: Member[] }>("/api/admin/staff", "PATCH", { id: m.id, password: pw });
    setStaff(r.staff); setShown({ name: m.name, password: pw });
  });
  const toggle = (m: Member) => void act(async () => { setStaff((await adminApi<{ staff: Member[] }>("/api/admin/staff", "PATCH", { id: m.id, disabled: !m.disabled })).staff); });
  const remove = (m: Member) => void act(async () => {
    if (!window.confirm(`Delete the account for ${m.name}?`)) return;
    setStaff((await adminApi<{ staff: Member[] }>(`/api/admin/staff?id=${encodeURIComponent(m.id)}`, "DELETE")).staff);
  });
  const saveAccess = (m: Member) => void act(async () => {
    if (!draft.length) throw new Error("Tick at least one thing, or switch the account off.");
    setStaff((await adminApi<{ staff: Member[] }>("/api/admin/staff", "PATCH", { id: m.id, permissions: draft })).staff);
    setEditing(null);
  });

  const label = (p: Perm) => PERMS.find((x) => x.id === p)?.label ?? p;

  return (
    <section>
      <h3 className="font-display text-2xl font-medium">Staff</h3>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
        Give helpers their own sign-in, and tick only what each one may do. Staff never see settings, payment or bank details, wallet addresses, stats or other staff, and they cannot delete products or categories. Changes you make here apply the next time they open a page.
      </p>

      {shown && (
        <div role="status" className="mt-5 border border-champagne-500/50 bg-ivory-100 p-4 text-sm">
          <p className="font-medium">Sign-in for {shown.name}. Copy it now: the password is not shown again.</p>
          <p className="mt-2 flex flex-wrap items-center gap-3 font-mono">Name: {shown.name} <CopyButton text={shown.name} /> &nbsp; Password: {shown.password} <CopyButton text={shown.password} /></p>
          <p className="mt-2 text-xs text-muted">They sign in at your-site/admin/login with this name and password.</p>
          <button type="button" className="mt-3 text-xs uppercase tracking-[0.2em] text-muted underline" onClick={() => setShown(null)}>Hide</button>
        </div>
      )}

      <ul className="mt-6 divide-y divide-champagne-300/40 border-y border-champagne-300/40 bg-ivory-50">
        {(staff ?? []).map((m) => (
          <li key={m.id} className="px-4 py-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span><span className="font-medium">{m.name}</span>{m.disabled && <span className="text-xs text-red-800"> &middot; switched off</span>}</span>
              <span className="flex flex-wrap gap-x-5 text-xs font-medium uppercase tracking-[0.2em]">
                <button type="button" disabled={busy} className="min-h-11 text-champagne-700" onClick={() => { setEditing(editing === m.id ? null : m.id); setDraft(m.perms); }}>Access</button>
                <button type="button" disabled={busy} className="min-h-11 text-champagne-700" onClick={() => reset(m)}>New password</button>
                <button type="button" disabled={busy} className="min-h-11 text-champagne-700" onClick={() => toggle(m)}>{m.disabled ? "Switch on" : "Switch off"}</button>
                <button type="button" disabled={busy} className="min-h-11 text-red-800" onClick={() => remove(m)}>Delete</button>
              </span>
            </div>
            <p className="mt-1 flex flex-wrap gap-2">
              {m.perms.map((p) => <span key={p} className="bg-champagne-200 px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-champagne-700">{label(p)}</span>)}
            </p>
            {editing === m.id && (
              <div className="mt-4 border border-champagne-300/60 bg-ivory-100 p-4">
                <PermPicker value={draft} onChange={setDraft} idPrefix={`edit-${m.id}`} />
                <div className="mt-4 flex gap-4">
                  <button type="button" className="btn btn-primary" disabled={busy} onClick={() => saveAccess(m)}>Save access</button>
                  <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
                </div>
              </div>
            )}
          </li>
        ))}
        {staff && !staff.length && <li className="px-4 py-5 text-center text-muted">No staff yet.</li>}
        {!staff && !error && <li className="px-4 py-5 text-center text-muted">Loading</li>}
      </ul>

      <form onSubmit={add} className="mt-8 grid gap-x-6 gap-y-6 border border-champagne-300/60 bg-ivory-50 p-5 sm:grid-cols-2">
        <h4 className="eyebrow sm:col-span-2">Add a staff member</h4>
        <div>
          <label className="field-label" htmlFor="staff-new-name">Staff name</label>
          <input id="staff-new-name" required minLength={2} maxLength={30} className="field" placeholder="e.g. Ada" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <label className="field-label" htmlFor="staff-new-pw">Password (10+ characters)</label>
          <input id="staff-new-pw" required minLength={10} maxLength={100} className="field font-mono" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" spellCheck={false} />
        </div>
        <div className="sm:col-span-2"><PermPicker value={perms} onChange={setPerms} idPrefix="new" /></div>
        <div className="sm:col-span-2"><button type="submit" className="btn btn-primary" disabled={busy}>Add staff</button></div>
      </form>
      {error && <p role="alert" className="mt-4 text-sm text-red-800">{error}</p>}

      <h4 className="eyebrow mt-12">Recent staff activity</h4>
      <ul className="mt-4 divide-y divide-champagne-300/40 border-y border-champagne-300/40 bg-ivory-50 text-sm">
        {(activity ?? []).slice(0, 30).map((a, i) => (
          <li key={`${a.at}-${i}`} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
            <span><span className="font-medium">{a.by}</span> &middot; {a.action}{a.detail ? <span className="text-muted">: {a.detail}</span> : null}</span>
            <span className="text-xs text-muted">{when(a.at)}</span>
          </li>
        ))}
        {activity && !activity.length && <li className="px-4 py-5 text-center text-muted">Nothing yet. Staff changes to products, categories, banners and orders show here.</li>}
      </ul>
    </section>
  );
}
