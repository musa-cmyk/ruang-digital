/** Photographs for the examples. Every name is a file in public/foto. */
export function Photo({ name, className }: { name: string; className?: string }) {
  return <img className={className} src={`/foto/${name}.webp`} alt="" loading="lazy" decoding="async" />;
}
