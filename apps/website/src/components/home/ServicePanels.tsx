import Link from 'next/link';
import type { Work } from '@/lib/portfolio';
import { SERVICES } from '@/lib/services';

/** One panel per service, each with a finished work of the same kind when there is one. */
export function ServicePanels({ works }: { works: Work[] }) {
  return (
    <ul className="panels">
      {SERVICES.map((service) => {
        const example = works.find((work) => work.category === service.id);
        return (
          <li key={service.id} className={`panel panel-${service.id}`}>
            <div className="panel-text">
              <h3>{service.title}</h3>
              <p>{service.summary}</p>
              <Link href={`/services#${service.id}`}>Lihat isinya</Link>
            </div>
            {example ? (
              <Link href={`/portfolio#${example.slug}`} className="panel-picture"><img src={example.image} alt="" loading="lazy" decoding="async" /><span>Contoh: {example.title}</span></Link>
            ) : <div className="panel-sheets" aria-hidden="true"><i /><i /><i /></div>}
          </li>
        );
      })}
    </ul>
  );
}
