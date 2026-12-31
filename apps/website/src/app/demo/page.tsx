import type { Metadata } from 'next';
import { DemoCards } from '@/components/demo/DemoCards';
import { DemoMaker } from '@/components/demo/DemoMaker';
import { Page } from '@/components/motion/Page';
import { getShownDemos } from '@/lib/demo';
import '@/components/demo/demo.css';

export const metadata: Metadata = { title: 'Demo website gratis', description: 'Pilih model, tulis nama usahamu, dan lihat websitemu sendiri sebelum memesan. Gratis.', alternates: { canonical: '/demo' } };
export const revalidate = 300;

export default async function DemoPage() {
  const demos = await getShownDemos().catch(() => []);
  return (
    <Page name="demo">
      <section className="wrap-wide demo-page">
        <DemoMaker />
        {demos.length > 0 && <section className="demo-others" aria-labelledby="demo-lain"><h2 id="demo-lain">Demo yang pernah dibuat</h2><DemoCards demos={demos} /></section>}
      </section>
    </Page>
  );
}
