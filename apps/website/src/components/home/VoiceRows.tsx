import type { CSSProperties } from 'react';
import type { Testimonial } from '@/lib/testimonials';
import { Voice } from './Voice';

/** Up to this many stand still; more than this move by themselves. */
const STILL = 5;
/** Cards needed so that one half of a moving row is wider than any screen. */
const HALF = 8;
const card = (voice: Testimonial) => <Voice quote={voice.quote} name={voice.author_name} role={voice.author_role} avatar={voice.avatar} />;

/** Every row is a ring: the same half twice, moved by exactly one half. Neighbouring rows go opposite ways. */
export function VoiceRows({ voices }: { voices: Testimonial[] }) {
  if (voices.length <= STILL) return <div className="wrap"><ul className="voices">{voices.map((voice) => <li key={voice.id}>{card(voice)}</li>)}</ul></div>;
  const count = voices.length < 12 ? 2 : 3;
  const rows = Array.from({ length: count }, (_, row) => voices.filter((_voice, index) => index % count === row));
  return (
    <div className="voice-rows">
      {rows.map((row, index) => {
        const copies = Math.ceil(HALF / row.length) * 2;
        return (
          <ul key={index} className={index % 2 ? 'voice-row is-back' : 'voice-row'} style={{ '--time': `${(row.length * copies) / 2 * 8}s` } as CSSProperties}>
            {Array.from({ length: copies }, (_, copy) => row.map((voice) => <li key={`${copy}-${voice.id}`} aria-hidden={copy > 0 || undefined}>{card(voice)}</li>))}
          </ul>
        );
      })}
    </div>
  );
}
