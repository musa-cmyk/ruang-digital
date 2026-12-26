import { Character } from '@ruang-digital/ui/components/character';

/** One person saying one thing. The quotation marks are added here, never typed. */
export function Voice({ quote, name, role, avatar }: { quote: string; name: string; role?: string | null; avatar: string }) {
  return (
    <figure className="voice">
      <blockquote><p>“{quote}”</p></blockquote>
      <figcaption><Character id={avatar} className="voice-face" /><span><strong>{name}</strong>{role && <span>{role}</span>}</span></figcaption>
    </figure>
  );
}
