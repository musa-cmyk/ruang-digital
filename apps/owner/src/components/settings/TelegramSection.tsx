import { Badge } from '@ruang-digital/ui/components/badge';

const PARTS = [
  { name: 'Permintaan baru', note: 'Saat ada yang mengirim form kebutuhan di situs.', ready: true },
  { name: 'Penawaran disetujui', note: 'Saat klien menekan Setujui di tautan penawaran.', ready: true },
  { name: 'Ulasan dan testimoni', note: 'Saat ada kiriman yang menunggu kamu periksa.', ready: true },
  { name: 'Ringkasan pagi', note: 'Pesan yang belum dibalas, invoice yang jatuh tempo, dan penawaran yang masih draft.', ready: false },
  { name: 'Tanya data lewat chat', note: 'Misalnya "siapa yang belum bayar?".', ready: false },
];

/** Information, not a switch: the site on Cloudflare sends through the bot's own Worker, which this app cannot see. */
export function TelegramSection() {
  return (
    <div className="space-y-4 text-sm text-muted-foreground">
      <p>Dikirim oleh situs, bukan oleh ruang kontrol ini. Kalau suatu saat tidak ada kabar, semuanya tetap masuk ke Pesan masuk dan Testimoni.</p>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {PARTS.map((part) => (
          <li key={part.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div><p className="font-semibold text-foreground">{part.name}</p><p>{part.note}</p></div>
            <Badge variant={part.ready ? 'secondary' : 'outline'}>{part.ready ? 'Aktif' : 'Belum dibuat'}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
