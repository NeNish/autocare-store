'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '@/components/RequireAuth';
import PageShell from '@/components/lux/PageShell';
import AddressFields, { emptyAddress, formatAddress, trimAddress, validateAddress } from '@/components/AddressFields';
import { HeartIcon, OrdersIcon, PinIcon } from '@/components/icons';
import { useAuth } from '@/context/AuthContext';
import { useWishlist } from '@/context/WishlistContext';
import { clientApi, errorMessage } from '@/lib/api';

function AddressBook() {
  const { user } = useAuth();
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | address id
  const [draft, setDraft] = useState(emptyAddress());
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => clientApi('/me/addresses').then((d) => setList(d.addresses)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
  }, []);

  function start(a) {
    setErrors({});
    setError('');
    if (a) {
      setEditing(a._id);
      setDraft({ ...emptyAddress(), ...a });
    } else {
      setEditing('new');
      setDraft({ ...emptyAddress(user?.name || ''), isDefault: !list?.length });
    }
  }

  async function save(e) {
    e.preventDefault();
    const v = validateAddress(draft);
    setErrors(v);
    if (Object.keys(v).length) return;
    setBusy(true);
    try {
      const body = { ...trimAddress(draft), label: draft.label || 'Home', isDefault: Boolean(draft.isDefault) };
      await clientApi(editing === 'new' ? '/me/addresses' : `/me/addresses/${editing}`, { method: editing === 'new' ? 'POST' : 'PUT', body });
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(a) {
    if (!window.confirm(`Delete the address for ${a.fullName}?`)) return;
    try {
      await clientApi(`/me/addresses/${a._id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function makeDefault(a) {
    try {
      await clientApi(`/me/addresses/${a._id}`, { method: 'PUT', body: { ...trimAddress(a), label: a.label, isDefault: true } });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section aria-labelledby="addr-title" className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Address book</p>
          <h2 id="addr-title" className="display mt-3 text-3xl text-frost">Saved addresses</h2>
        </div>
        {editing === null && (
          <button type="button" className="btn-secondary h-11" onClick={() => start(null)}>+ Add address</button>
        )}
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}

      {editing !== null && (
        <form onSubmit={save} noValidate className="card mt-8 p-6 sm:p-8">
          <h3 className="mb-6 text-[15px] text-frost">{editing === 'new' ? 'New address' : 'Edit address'}</h3>
          <AddressFields value={draft} onChange={setDraft} errors={errors} idPrefix="ab-" withLabel />
          <label className="mt-6 flex items-center gap-3 text-[13px] text-mute">
            <input type="checkbox" checked={Boolean(draft.isDefault)} onChange={(e) => setDraft((d) => ({ ...d, isDefault: e.target.checked }))} className="h-4 w-4 accent-[#2f8cff]" />
            Use as my default address
          </label>
          <div className="mt-7 flex gap-3">
            <button type="submit" className="btn-primary h-11" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</button>
            <button type="button" className="btn-secondary h-11" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {list === null ? (
        <p className="mt-8 text-sm text-dim">Loading…</p>
      ) : list.length === 0 ? (
        <p className="mt-8 text-sm text-dim">No saved addresses yet. Addresses you use at checkout can be saved here.</p>
      ) : (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {list.map((a) => (
            <li key={a._id} className="card flex flex-col p-6">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] text-frost">{a.fullName}</span>
                <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-silver">{a.label}</span>
                {a.isDefault && <span className="text-[11px] text-accent-light">Default</span>}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-mute">{formatAddress(a)}</p>
              <p className="mt-1 text-[13px] text-dim">{a.phone}</p>
              <div className="mt-auto flex flex-wrap gap-4 pt-5 text-[12px]">
                <button type="button" className="link-tech" onClick={() => start(a)}>Edit</button>
                {!a.isDefault && <button type="button" className="link-tech" onClick={() => makeDefault(a)}>Make default</button>}
                <button type="button" className="text-rose-200 hover:underline" onClick={() => remove(a)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Profile() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useWishlist();
  const router = useRouter();
  const tiles = [
    { href: '/account/orders', label: 'Order history', sub: 'Track, pay or cancel orders', Icon: OrdersIcon },
    { href: '/account/wishlist', label: 'Wishlist', sub: count ? `${count} saved for later` : 'Products you saved for later', Icon: HeartIcon },
    { href: '#addr-title', label: 'Addresses', sub: 'Manage delivery addresses', Icon: PinIcon },
  ];
  return (
    <>
      <div className="glass flex flex-wrap items-center gap-6 rounded-[24px] p-7 sm:p-9">
        <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full border border-accent/50 font-mono text-2xl uppercase text-ice">{user.name.trim()[0]}</span>
        <div className="min-w-0 flex-1">
          <p className="display text-3xl text-frost">{user.name}</p>
          <p className="mt-1 text-[14px] text-mute">{user.email}</p>
        </div>
        <div className="flex gap-3">
          {isAdmin && <Link href="/admin" className="btn-secondary h-11">Admin</Link>}
          <button
            type="button"
            className="btn-secondary h-11"
            onClick={async () => {
              await logout();
              router.push('/');
            }}
          >
            Sign out
          </button>
        </div>
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {tiles.map(({ href, label, sub, Icon }) => (
          <li key={label}>
            <Link href={href} className="card flex h-full items-center gap-4 p-6 transition-colors hover:border-accent/40">
              <Icon size={26} className="shrink-0 text-accent-light" />
              <span>
                <span className="block text-[15px] text-frost">{label}</span>
                <span className="mt-1 block text-[12px] text-dim">{sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <AddressBook />
    </>
  );
}

export default function AccountPage() {
  return (
    <PageShell eyebrow="Your account" title="Your" accent="profile.">
      <RequireAuth>
        <Profile />
      </RequireAuth>
    </PageShell>
  );
}
