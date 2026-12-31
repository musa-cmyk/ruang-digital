import type { Metadata } from 'next';
import { MODELS } from '@ruang-digital/business';
import { Hint } from '@/components/layout/Hint';
import { ModelList } from '@/components/model/ModelList';
import { Page } from '@/components/motion/Page';

export const metadata: Metadata = { title: 'Model contoh', description: 'Contoh website dan aplikasi yang bisa dicoba dan dijadikan acuan sebelum memesan.', alternates: { canonical: '/model' } };

// The complete ones come first.
const FIRST = ['W-5', 'W-57', 'W-65', 'W-46', 'W-70', 'W-75', 'W-14', 'W-68', 'W-69', 'W-54', 'K-1', 'W-64', 'W-7', 'W-45', 'W-12', 'W-50', 'W-8', 'W-52', 'W-62', 'W-66', 'W-49', 'T-2', 'W-10', 'W-9', 'W-4', 'K-2', 'W-11', 'S-1', 'W-6', 'W-13', 'E-1', 'W-1', 'T-1', 'W-3', 'W-2'];
const place = (code: string) => (FIRST.includes(code) ? FIRST.indexOf(code) : FIRST.length);
const ORDER = [...MODELS].sort((a, b) => place(a.code) - place(b.code));

export default function ModelsPage() {
  return (
    <Page name="model">
      <section className="wrap page-head is-split">
        <div className="hinted"><h1>Model contoh</h1><Hint>Coba dulu, lalu sebutkan kodenya waktu memesan. Nama dan datanya karangan, dan semuanya bisa disesuaikan.</Hint></div>
      </section>
      <ModelList models={ORDER} />
    </Page>
  );
}
