const NEXT = [
  { title: 'Kami baca dan balas', text: 'Balasannya lewat WhatsApp, langsung dari yang mengerjakan.' },
  { title: 'Kita bahas isinya', text: 'Mana yang perlu, mana yang bisa ditunda.' },
  { title: 'Kamu terima penawaran', text: 'Tertulis, dan bebas kamu tolak atau minta diubah.' },
];

export function NextSteps({ title }: { title: string }) {
  return (
    <section className="next-steps">
      <h2>{title}</h2>
      <ol>{NEXT.map((step) => <li key={step.title}><strong>{step.title}</strong><span>{step.text}</span></li>)}</ol>
    </section>
  );
}
