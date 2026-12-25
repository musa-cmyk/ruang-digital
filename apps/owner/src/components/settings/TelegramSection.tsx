import { Badge } from '@ruang-digital/ui/components/badge';

const PARTS = [
  { name: 'Kabar permintaan baru', note: 'Sudah dibuat, menunggu bot disambungkan.', ready: true },
  { name: 'Kabar penawaran disetujui', note: 'Sudah dibuat, menunggu bot disambungkan.', ready: true },
  { name: 'Ringkasan pagi', note: 'Pesan yang belum dibalas, invoice yang jatuh tempo, dan penawaran yang masih draft.', ready: false },
  { name: 'Tanya data lewat chat', note: 'Misalnya "siapa yang belum bayar?".', ready: false },
];

/** A plan, not a switch: the two keys live in the website's environment, which this app cannot see. Update the label once they are set. */
export function TelegramSection() {
  return (
    <div className="space-y-4 text-sm text-muted-foreground">
      <p className="font-semibold text-foreground">Belum disambungkan</p>
      <p>Sampai bot disambungkan, permintaan baru hanya terlihat di Pesan masuk dan Dashboard. Buka keduanya setiap hari.</p>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {PARTS.map((part) => (
          <li key={part.name} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div><p className="font-semibold text-foreground">{part.name}</p><p>{part.note}</p></div>
            <Badge variant="outline">{part.ready ? 'Siap disambungkan' : 'Belum dibuat'}</Badge>
          </li>
        ))}
      </ul>
      <p>Yang dibutuhkan nanti: token bot dari @BotFather dan nomor ID Telegram-mu. Keduanya ditempel di Vercel, bukan di sini.</p>
    </div>
  );
}
