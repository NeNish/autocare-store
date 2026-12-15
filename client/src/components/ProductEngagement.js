'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { clientApi, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import StarRating from './StarRating';
import { StarIcon } from './icons';

function StarPicker({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const labels = ['Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
  return (
    <fieldset>
      <legend className="label">Your rating</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer p-0.5" onMouseEnter={() => setHover(n)}>
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            <StarIcon size={28} fill={(hover || value) >= n ? 1 : 0} />
            <span className="sr-only">{n} star{n > 1 ? 's' : ''}, {labels[n - 1]}</span>
          </label>
        ))}
        <span className="ml-3 text-[13px] text-mute" aria-hidden="true">{labels[(hover || value) - 1] || ''}</span>
      </div>
    </fieldset>
  );
}

function Reviews({ productKey }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const userId = user?._id;

  const load = () =>
    clientApi(`/products/${productKey}/reviews`)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
    // reload when the shopper signs in or out (canReview changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productKey, userId]);

  const mine = data?.reviews.find((r) => r.mine);

  async function submit(e) {
    e.preventDefault();
    if (!form.rating) return setError('Choose a star rating');
    setBusy(true);
    setError('');
    try {
      await clientApi(`/products/${productKey}/reviews`, { method: 'POST', body: { rating: form.rating, title: form.title.trim(), comment: form.comment.trim() } });
      setForm(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete your review?')) return;
    try {
      await clientApi(`/reviews/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (!data) return <p className="text-sm text-dim">{error || 'Loading reviews…'}</p>;
  const { summary } = data;

  return (
    <div className="grid gap-12 lg:grid-cols-[300px_1fr]">
      <div>
        {summary.count ? (
          <>
            <p className="display text-6xl text-frost">{summary.average.toFixed(1)}</p>
            <StarRating value={summary.average} count={summary.count} size={18} className="mt-3" />
            <ul className="mt-6 space-y-2" aria-label="Rating breakdown">
              {summary.breakdown.map((b) => (
                <li key={b.stars} className="flex items-center gap-3 text-[12px] text-mute">
                  <span className="w-10 font-mono">{b.stars} ★</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <span className="block h-full rounded-full bg-accent-light" style={{ width: `${(b.count / summary.count) * 100}%` }} />
                  </span>
                  <span className="w-8 text-right tabular-nums">{b.count}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-[15px] text-mute">No reviews yet.</p>
        )}
        <div className="mt-8">
          {!user ? (
            <p className="text-[13px] text-dim">
              <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="link-tech">Sign in</Link> to review a product you bought.
            </p>
          ) : data.canReview ? (
            !form && (
              <button type="button" className="btn-secondary h-11" onClick={() => setForm({ rating: mine?.rating || 0, title: mine?.title || '', comment: mine?.comment || '' })}>
                {mine ? 'Edit your review' : 'Write a review'}
              </button>
            )
          ) : (
            <p className="text-[13px] text-dim">Only customers who bought this product can review it.</p>
          )}
        </div>
      </div>

      <div>
        {form && (
          <form onSubmit={submit} className="card mb-10 space-y-5 p-6" noValidate>
            <StarPicker value={form.rating} onChange={(rating) => setForm((f) => ({ ...f, rating }))} />
            <div>
              <label htmlFor="rv-title" className="label">Headline (optional)</label>
              <input id="rv-title" className="input" maxLength={100} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div>
              <label htmlFor="rv-comment" className="label">Your review (optional)</label>
              <textarea id="rv-comment" rows={4} className="input" maxLength={2000} value={form.comment} onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))} placeholder="How did it work on your car?" />
            </div>
            {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
            <div className="flex gap-3">
              <button type="submit" className="btn-primary h-11" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
              <button type="button" className="btn-secondary h-11" onClick={() => setForm(null)}>Cancel</button>
            </div>
          </form>
        )}
        {data.reviews.length === 0 ? (
          <p className="text-[14px] text-dim">Reviews from customers who bought this product will appear here.</p>
        ) : (
          <ul className="border-t border-line">
            {data.reviews.map((r) => (
              <li key={r._id} className="border-b border-line py-7">
                <div className="flex flex-wrap items-center gap-3">
                  <StarRating value={r.rating} count={1} showCount={false} />
                  {r.title && <p className="text-[15px] text-frost">{r.title}</p>}
                </div>
                {r.comment && <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-mute">{r.comment}</p>}
                <p className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-dim">
                  <span>{r.name}</span>
                  {r.verified && <span className="text-emerald-200">✓ Verified buyer</span>}
                  <span>{formatDate(r.createdAt)}</span>
                  {r.mine && <button type="button" className="text-rose-200 hover:underline" onClick={() => remove(r._id)}>Delete</button>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Questions({ productKey }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const [data, setData] = useState(null);
  const [text, setText] = useState('');
  const [answering, setAnswering] = useState(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const userId = user?._id;

  const load = () =>
    clientApi(`/products/${productKey}/questions`)
      .then(setData)
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productKey, userId]);

  async function ask(e) {
    e.preventDefault();
    if (text.trim().length < 5) return setError('Please write a little more (at least 5 characters).');
    setBusy(true);
    setError('');
    try {
      await clientApi(`/products/${productKey}/questions`, { method: 'POST', body: { text: text.trim() } });
      setText('');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function postAnswer(e, id) {
    e.preventDefault();
    if (answer.trim().length < 2) return;
    setBusy(true);
    setError('');
    try {
      await clientApi(`/questions/${id}/answers`, { method: 'POST', body: { text: answer.trim() } });
      setAnswering(null);
      setAnswer('');
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!data) return <p className="text-sm text-dim">{error || 'Loading questions…'}</p>;
  const q = query.trim().toLowerCase();
  const shown = q ? data.questions.filter((x) => x.text.toLowerCase().includes(q) || x.answers.some((a) => a.text.toLowerCase().includes(q))) : data.questions;

  return (
    <div className="grid gap-12 lg:grid-cols-[300px_1fr]">
      <div>
        {user ? (
          <form onSubmit={ask} className="space-y-4" noValidate>
            <label htmlFor="qa-text" className="label">Ask a question</label>
            <textarea id="qa-text" rows={4} maxLength={500} className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Will this fit a 2019 hatchback with J-hook arms?" />
            <button type="submit" className="btn-primary h-11" disabled={busy}>{busy ? 'Posting…' : 'Post question'}</button>
            <p className="text-[12px] text-dim">Answered by the AutoCare team or customers who bought it.</p>
          </form>
        ) : (
          <p className="text-[13px] text-dim">
            <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="link-tech">Sign in</Link> to ask a question.
          </p>
        )}
        {error && <p role="alert" className="mt-4 text-sm text-rose-200">{error}</p>}
      </div>
      <div>
        {data.questions.length > 3 && (
          <div className="mb-6">
            <label htmlFor="qa-search" className="sr-only">Search questions</label>
            <input id="qa-search" className="input" placeholder="Search questions and answers" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}
        {shown.length === 0 ? (
          <p className="text-[14px] text-dim">{q ? 'No questions match your search.' : 'No questions yet. Be the first to ask.'}</p>
        ) : (
          <ul className="border-t border-line">
            {shown.map((x) => (
              <li key={x._id} className="border-b border-line py-7">
                <p className="flex gap-3 text-[15px] text-frost"><span className="font-mono text-accent">Q</span><span>{x.text}</span></p>
                <p className="ml-7 mt-1 text-[12px] text-dim">{x.name} · {formatDate(x.createdAt)}</p>
                {x.answers.length === 0 ? (
                  <p className="ml-7 mt-3 text-[13px] text-dim">Not answered yet.</p>
                ) : (
                  <ul className="mt-4 space-y-4">
                    {x.answers.map((a) => (
                      <li key={a._id} className="flex gap-3">
                        <span className="font-mono text-[15px] text-silver">A</span>
                        <div>
                          <p className="text-[15px] leading-relaxed text-mute">{a.text}</p>
                          <p className="mt-1 text-[12px] text-dim">
                            {a.role === 'seller' ? <span className="text-accent-light">AutoCare · Seller</span> : <span>{a.name} · <span className="text-emerald-200">Verified buyer</span></span>} · {formatDate(a.createdAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {data.canAnswer && (
                  answering === x._id ? (
                    <form onSubmit={(e) => postAnswer(e, x._id)} className="ml-7 mt-4 space-y-3">
                      <label htmlFor={`ans-${x._id}`} className="sr-only">Your answer</label>
                      <textarea id={`ans-${x._id}`} rows={3} maxLength={1000} className="input" value={answer} onChange={(e) => setAnswer(e.target.value)} />
                      <div className="flex gap-3">
                        <button type="submit" className="btn-primary h-10 px-5" disabled={busy}>Post answer</button>
                        <button type="button" className="btn-secondary h-10 px-5" onClick={() => setAnswering(null)}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" className="link-tech ml-7 mt-4 text-[12px]" onClick={() => { setAnswering(x._id); setAnswer(''); }}>Answer</button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function ProductEngagement({ productKey }) {
  const [tab, setTab] = useState('reviews');
  const tabs = [
    ['reviews', 'Reviews & ratings'],
    ['questions', 'Questions & answers'],
  ];
  return (
    <section id="reviews" aria-label="Customer reviews and questions" className="mt-32 scroll-mt-28">
      <div role="tablist" aria-label="Customer feedback" className="mb-12 flex gap-8 overflow-x-auto border-b border-line">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            role="tab"
            id={`tab-${k}`}
            aria-selected={tab === k}
            aria-controls={`panel-${k}`}
            onClick={() => setTab(k)}
            className={`-mb-px shrink-0 border-b py-4 text-[12px] uppercase tracking-[0.24em] transition-colors ${tab === k ? 'border-accent text-frost' : 'border-transparent text-dim hover:text-mute'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'reviews' ? <Reviews productKey={productKey} /> : <Questions productKey={productKey} />}
      </div>
    </section>
  );
}
