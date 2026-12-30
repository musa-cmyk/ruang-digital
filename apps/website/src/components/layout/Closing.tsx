import Link from 'next/link';
import { Pond } from '@/components/motion/Pond';
import { whatsappLink } from '@/lib/site';

export function Closing({ title }: { title: string }) {
  return (
    <section className="wrap-wide closing-outer">
      <div className="closing">
        <Pond />
        <h2>{title}</h2>
        <div className="actions">
          <Link href="/request" className="button water button-dark">Kirim kebutuhan</Link>
          <a href={whatsappLink()} className="button water button-line">Chat WhatsApp</a>
        </div>
      </div>
    </section>
  );
}
