import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DemoRoom } from '@/components/demo/DemoRoom';
import { getShownDemos } from '@/lib/demo';
import '@/components/demo/demo.css';

export const metadata: Metadata = { title: 'Demo website', robots: { index: false, follow: false } };
export const revalidate = 300;
export const generateStaticParams = () => [];

/** A demo on display: without the number, the address and the buttons of the one it was made for. */
export default async function ShownDemoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const demo = (await getShownDemos()).find((item) => item.id === id);
  if (!demo) notFound();
  return <DemoRoom values={{ name: demo.name, town: demo.town, title: demo.headline }} code={demo.model} hand={demo.has_page ? { id } : undefined} />;
}
