import type { Work } from '@/lib/portfolio';

/** The laptop screen, and the phone in front of it when there is one. The pictures were resized and compressed when they were uploaded. */
export function WorkScreens({ work, eager }: { work: Work; eager?: boolean }) {
  const loading = eager ? undefined : 'lazy';
  return (
    <div className={work.phone ? 'work-screens has-phone' : 'work-screens'}>
      <div className="work-frame"><img src={work.image} alt={`Tampilan ${work.title}${work.phone ? ' di laptop' : ''}`} loading={loading} decoding="async" /></div>
      {work.phone && <div className="work-phone"><img src={work.phone} alt={`Tampilan ${work.title} di HP`} loading={loading} decoding="async" /></div>}
    </div>
  );
}
