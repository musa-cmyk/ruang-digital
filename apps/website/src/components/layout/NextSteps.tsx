import { Sign } from './Sign';

const NEXT = [
  { icon: 'whatsapp', title: 'Kami balas lewat WhatsApp' },
  { icon: 'talk', title: 'Kita bahas isinya' },
  { icon: 'paper', title: 'Kamu terima penawaran' },
] as const;

export function NextSteps({ title }: { title: string }) {
  return (
    <section className="next-steps">
      <h2>{title}</h2>
      <ol>{NEXT.map((step) => <li key={step.title}><Sign name={step.icon} />{step.title}</li>)}</ol>
    </section>
  );
}
