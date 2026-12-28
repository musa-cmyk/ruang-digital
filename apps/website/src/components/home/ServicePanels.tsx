import Link from 'next/link';
import { SERVICES } from '@/lib/services';

/** One photograph per service. The explanation slides up under a pointer and is always there on a phone. */
export function ServicePanels() {
  return (
    <ul className="panels">
      {SERVICES.map((service) => (
        <li key={service.id}>
          <Link href={`/services#${service.id}`}>
            <img src={`/foto/${service.photo}.webp`} alt="" width={1000} height={667} decoding="async" />
            <span><strong>{service.title}</strong><span><span>{service.summary}</span></span></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
