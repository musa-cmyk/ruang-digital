'use client';

import type { Work } from '@/lib/portfolio';
import { Icon } from './icons';
import { useOpinion } from './useOpinion';

/** Five stars. The visitor's own stars are shown once given; tapping the same star again takes them back. */
export function Stars({ work }: { work: Work }) {
  const { mine, score, change } = useOpinion(work);
  const shown = mine.stars ?? Math.round(score.rating ?? 0);
  return (
    <div className="stars">
      <div role="group" aria-label={`Nilai untuk ${work.title}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={n <= shown ? 'is-on' : ''} aria-pressed={mine.stars === n} aria-label={`Beri ${n} bintang`} onClick={() => change({ stars: mine.stars === n ? null : n })}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="m12 3 2.75 5.7 6.25.85-4.55 4.35 1.12 6.2L12 17.1 6.43 20.1l1.12-6.2L3 9.55l6.25-.850z" /></svg>
          </button>
        ))}
      </div>
      <span>{score.rating_count && score.rating ? `${score.rating.toLocaleString('id-ID')} dari ${score.rating_count} penilai` : 'Belum dinilai'}</span>
    </div>
  );
}

/** Likes carry their number. Dislikes do not: only the owner sees those. */
export function Thumbs({ work, brief = false }: { work: Work; brief?: boolean }) {
  const { mine, score, change, problem } = useOpinion(work);
  return (
    <>
      <div className="thumbs">
        <button type="button" className="icon-button" aria-pressed={mine.vote === 1} onClick={() => change({ vote: mine.vote === 1 ? null : 1 })}><Icon name="like" />{score.likes > 0 && <b>{score.likes}</b>}<span className="tip">Suka</span></button>
        {!brief && <button type="button" className="icon-button is-down" aria-pressed={mine.vote === -1} onClick={() => change({ vote: mine.vote === -1 ? null : -1 })}><Icon name="like" /><span className="tip">Tidak suka</span></button>}
      </div>
      {problem && <p className="work-problem" role="alert">{problem}</p>}
    </>
  );
}
