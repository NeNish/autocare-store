'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clientApi, errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';

function ReviewsList() {
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState('');
  const load = () => clientApi('/reviews').then((d) => setReviews(d.reviews)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
  }, []);

  async function act(r, action) {
    try {
      if (action === 'delete') {
        if (!window.confirm('Delete this review permanently?')) return;
        await clientApi(`/reviews/${r._id}`, { method: 'DELETE' });
      } else {
        await clientApi(`/reviews/${r._id}`, { method: 'PATCH', body: { hidden: !r.hidden } });
      }
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!reviews) return <p className="text-sm text-dim">{error || 'Loading…'}</p>;
  if (!reviews.length) return <p className="card p-8 text-center text-sm text-dim">No reviews yet. Customers can review products they bought.</p>;
  return (
    <>
      {error && <p role="alert" className="mb-4 text-sm text-rose-200">{error}</p>}
      <ul className="card divide-y divide-line">
        {reviews.map((r) => (
          <li key={r._id} className={`p-5 ${r.hidden ? 'opacity-50' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">
                <span className="font-mono text-accent-light">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                <span className="ml-3 text-frost">{r.title || 'No headline'}</span>
              </p>
              <div className="flex gap-4 text-xs">
                <button className="link-tech" onClick={() => act(r, 'toggle')}>{r.hidden ? 'Show' : 'Hide'}</button>
                <button className="text-rose-200 hover:underline" onClick={() => act(r, 'delete')}>Delete</button>
              </div>
            </div>
            {r.comment && <p className="mt-2 text-sm text-mute">{r.comment}</p>}
            <p className="mt-2 text-xs text-dim">
              {r.name} ({r.user?.email}) on{' '}
              {r.product ? <Link href={`/products/${r.product.slug}`} className="link-tech">{r.product.name}</Link> : 'a deleted product'} · {formatDate(r.createdAt)}
              {r.hidden && ' · hidden'}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function QuestionsList() {
  const [questions, setQuestions] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('open');
  const load = () => clientApi('/questions').then((d) => setQuestions(d.questions)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
  }, []);

  async function answer(q) {
    const text = (drafts[q._id] || '').trim();
    if (text.length < 2) return;
    try {
      await clientApi(`/questions/${q._id}/answers`, { method: 'POST', body: { text } });
      setDrafts((d) => ({ ...d, [q._id]: '' }));
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  async function remove(path, msg) {
    if (!window.confirm(msg)) return;
    try {
      await clientApi(path, { method: 'DELETE' });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!questions) return <p className="text-sm text-dim">{error || 'Loading…'}</p>;
  const open = questions.filter((q) => q.answers.length === 0);
  const list = filter === 'open' ? open : questions;
  return (
    <>
      <div className="mb-4 flex gap-3">
        {[['open', `Unanswered (${open.length})`], ['all', `All (${questions.length})`]].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={`chip ${filter === k ? 'border-accent text-accent-light' : ''}`}>{l}</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-sm text-rose-200">{error}</p>}
      {list.length === 0 ? (
        <p className="card p-8 text-center text-sm text-dim">{filter === 'open' ? 'All questions are answered.' : 'No questions yet.'}</p>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((q) => (
            <li key={q._id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-sm text-frost">Q: {q.text}</p>
                <button className="text-xs text-rose-200 hover:underline" onClick={() => remove(`/questions/${q._id}`, 'Delete this question and its answers?')}>Delete</button>
              </div>
              <p className="mt-1 text-xs text-dim">
                {q.name} ({q.user?.email}) on {q.product ? <Link href={`/products/${q.product.slug}`} className="link-tech">{q.product.name}</Link> : 'a deleted product'} · {formatDate(q.createdAt)}
              </p>
              {q.answers.map((a) => (
                <div key={a._id} className="mt-3 flex items-start justify-between gap-3 rounded-xl bg-white/[0.03] p-3 text-sm">
                  <p className="text-mute">A ({a.role === 'seller' ? 'Seller' : a.name}): {a.text}</p>
                  <button className="text-xs text-rose-200 hover:underline" onClick={() => remove(`/questions/${q._id}/answers/${a._id}`, 'Delete this answer?')}>Delete</button>
                </div>
              ))}
              <div className="mt-3 flex gap-2">
                <label htmlFor={`aq-${q._id}`} className="sr-only">Answer as the store</label>
                <input
                  id={`aq-${q._id}`}
                  className="input h-10 flex-1"
                  placeholder="Answer as AutoCare (seller)"
                  value={drafts[q._id] || ''}
                  onChange={(e) => setDrafts((d) => ({ ...d, [q._id]: e.target.value }))}
                />
                <button type="button" className="btn-primary h-10 px-5" onClick={() => answer(q)}>Answer</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function FeedbackPanel() {
  const [view, setView] = useState('questions');
  return (
    <div>
      <div className="mb-6 flex gap-3">
        {[['questions', 'Questions & answers'], ['reviews', 'Reviews']].map(([k, l]) => (
          <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`btn-secondary h-10 px-5 ${view === k ? 'border-accent text-accent-light' : ''}`}>{l}</button>
        ))}
      </div>
      {view === 'questions' ? <QuestionsList /> : <ReviewsList />}
    </div>
  );
}
