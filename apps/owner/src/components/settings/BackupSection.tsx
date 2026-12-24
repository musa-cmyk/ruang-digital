import { Download } from 'lucide-react';
import { Button } from '@ruang-digital/ui/components/button';

export function BackupSection() {
  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      <p>Berisi klien, calon klien, penawaran, invoice, pembayaran, proyek, karya, dan riwayat perubahan. Gambar karya tidak ikut. Unduh sebulan sekali, atau setelah banyak perubahan.</p>
      <Button asChild variant="outline"><a href="/settings/cadangan" download><Download aria-hidden="true" />Unduh semua data</a></Button>
      <p>Simpan di tempat pribadi seperti Google Drive-mu. Isinya memuat nama dan nomor klien, jadi jangan dibagikan.</p>
    </div>
  );
}
