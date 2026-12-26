'use client';

import { useEffect, useRef } from 'react';

/** Each number fills with water when its step comes into view. Without JavaScript they are simply full. */
export function Steps({ steps }: { steps: { title: string; text: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = [...ref.current!.children];
    items.forEach((item) => { if (item.getBoundingClientRect().top > window.innerHeight * 0.8) item.classList.add('is-empty'); });
    const watcher = new IntersectionObserver((entries) => {
      entries.filter((entry) => entry.isIntersecting).forEach((entry, order) => {
        (entry.target as HTMLElement).style.setProperty('--wait', `${order * 160}ms`);
        entry.target.classList.remove('is-empty');
        watcher.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -28% 0px' });
    items.forEach((item) => watcher.observe(item));
    return () => watcher.disconnect();
  }, []);
  return (
    <ol className="steps" ref={ref}>
      {steps.map((step, index) => <li key={step.title}><span className="water step-number" aria-hidden="true">{index + 1}</span><h3>{step.title}</h3><p>{step.text}</p></li>)}
    </ol>
  );
}
