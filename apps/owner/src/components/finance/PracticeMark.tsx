import { FlaskConical } from 'lucide-react';

/** Shown next to every practice document, so it is never mistaken for a real one. */
export function PracticeBadge() {
  return <span className="inline-flex items-center gap-1 rounded-full border border-warning/50 px-2 py-0.5 text-xs font-semibold text-warning"><FlaskConical className="size-3" aria-hidden="true" />Uji coba</span>;
}

export function PracticeCheckbox({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm text-foreground">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 size-4 accent-primary" />
      <span>Ini uji coba<span className="block text-muted-foreground">Nomornya terpisah (UJI) dan tidak masuk hitungan uang.</span></span>
    </label>
  );
}
