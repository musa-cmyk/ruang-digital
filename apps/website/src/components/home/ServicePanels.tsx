import Link from 'next/link';
import { SERVICES } from '@/lib/services';

/** One photograph and one name per service. */
export function ServicePanels() {
  return (
    <ul className="panels">
      {SERVICES.map((service) => (
        <li key={service.id}>
          <Link href={`/services#${service.id}`}>
            <img src={`/foto/${service.photo}.webp`} alt="" width={1000} height={667} decoding="async" />
            <strong>{service.title}</strong>
          </Link>
        </li>
      ))}
    </ul>
  );
}
