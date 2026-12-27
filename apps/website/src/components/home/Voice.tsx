import { Character } from '@ruang-digital/ui/components/character';

/** One person saying one thing. The quotation marks are added here, never typed. */
export function Voice({ quote, name, role, avatar }: { quote: string; name: string; role?: string | null; avatar: string }) {
  // Short words speak louder, so every bubble can have the same size.
  const size = quote.length < 60 ? 'voice is-short' : quote.length < 115 ? 'voice is-medium' : 'voice';
  return (
    <figure className={size}>
      <blockquote><p>“{quote}”</p></blockquote>
      <figcaption><Character id={avatar} className="voice-face" /><span><strong>{name}</strong>{role && <span>{role}</span>}</span></figcaption>
    </figure>
  );
}
