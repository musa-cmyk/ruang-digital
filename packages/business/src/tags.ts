/**
 * @file packages/business/src/tags.ts
 * @description What every work is good for, in the words people really type. Feeds the tags under a model and the search of BoxQu.
 */

export interface Tag { name: string; icon: string; /** Other words for the same thing. Never shown. */ words: string }
export const TAGS = {
  kuliner: { name: 'Kuliner', icon: 'utensils', words: 'makan makanan masakan restoran resto warung katering catering depot lesehan kantin nasi food seblak bakso sate ayam geprek' },
  kopi: { name: 'Kedai kopi', icon: 'coffee', words: 'kafe cafe coffee shop ngopi barista roastery minuman teh boba angkringan' },
  roti: { name: 'Roti dan kue', icon: 'croissant', words: 'bakery donat cake pastry dessert kue kering brownies tart' },
  jajanan: { name: 'Jajanan', icon: 'ice-cream-cone', words: 'jajan cemilan camilan snack street food gorengan kaki lima bakar martabak' },
  bazar: { name: 'Bazar dan festival', icon: 'tent', words: 'bazaar pasar malam food court stan stand gerai tenant karnaval expo umkm' },
  acara: { name: 'Acara', icon: 'calendar-days', words: 'event seminar workshop konser pentas lomba kegiatan panitia pameran eo tiket pendaftaran' },
  toko: { name: 'Toko online', icon: 'shopping-bag', words: 'olshop online shop jualan katalog produk belanja keranjang ecommerce lapak dagang umkm' },
  pakaian: { name: 'Pakaian', icon: 'shirt', words: 'baju fashion butik distro konveksi hijab jilbab gamis kaos busana clothing sepatu tas penjahit jahit sablon seragam olshop' },
  kecantikan: { name: 'Kecantikan', icon: 'sparkles', words: 'skincare kosmetik spa perawatan sabun makeup mua beauty parfum' },
  rambut: { name: 'Barbershop dan salon', icon: 'scissors', words: 'potong cukur rambut barber pangkas' },
  jasa: { name: 'Jasa dan servis', icon: 'wrench', words: 'service bengkel tukang perbaikan reparasi teknisi panggilan laundry cleaning ac listrik pompa' },
  kendaraan: { name: 'Kendaraan', icon: 'car', words: 'mobil motor otomotif dealer showroom bus travel sepeda atv' },
  sewa: { name: 'Sewa dan booking', icon: 'key-round', words: 'rental penyewaan persewaan reservasi pesan tempat jadwal lapangan' },
  wisata: { name: 'Wisata', icon: 'plane', words: 'travel tour trip liburan pariwisata biro perjalanan umrah umroh haji gunung pantai pemandu destinasi' },
  inap: { name: 'Penginapan', icon: 'bed-double', words: 'hotel vila villa homestay kos kost kosan kontrakan guest house glamping kamar asrama' },
  properti: { name: 'Properti', icon: 'house', words: 'rumah tanah ruko perumahan apartemen kavling agen jual beli kpr real estate' },
  bangunan: { name: 'Bangunan dan interior', icon: 'hard-hat', words: 'arsitek kontraktor konstruksi renovasi desain interior bangun rumah material furnitur mebel' },
  sehat: { name: 'Kesehatan', icon: 'heart-pulse', words: 'klinik dokter gigi apotek bidan rumah sakit puskesmas terapi fisioterapi obat pasien dentist dental medis' },
  sekolah: { name: 'Sekolah', icon: 'school', words: 'sd smp sma smk tk paud madrasah mi mts pesantren pondok ppdb spmb kampus yayasan siswa dasar menengah negeri swasta islam terpadu sdit' },
  kursus: { name: 'Kursus dan bimbel', icon: 'notebook-pen', words: 'les kelas belajar pelatihan training ujian tryout tes cpns utbk bahasa mengemudi menjahit' },
  guru: { name: 'Alat guru', icon: 'book-open-check', words: 'absensi absen presensi nilai rapor wali kelas mengajar rpp modul ajar administrasi prompt' },
  olahraga: { name: 'Olahraga', icon: 'trophy', words: 'futsal mini soccer badminton bulu tangkis gym fitness lari marathon senam sepak bola renang padel' },
  komunitas: { name: 'Komunitas', icon: 'users', words: 'klub club organisasi anggota member membership karang taruna coworking relawan' },
  portofolio: { name: 'Portofolio', icon: 'id-card', words: 'portfolio cv resume riwayat hidup pribadi personal freelancer freelance pekerja lepas lamaran kerja biodata' },
  desain: { name: 'Desain dan seni', icon: 'palette', words: 'desainer designer ilustrator grafis seniman kreatif branding logo merek poster stiker studio gambar' },
  foto: { name: 'Fotografi', icon: 'camera', words: 'fotografer foto photo poto studio kamera video videografer prewedding' },
  perusahaan: { name: 'Profil perusahaan', icon: 'building-2', words: 'company profile compro profil perusahaan kantor pt usaha bisnis konsultan agensi agency corporate lembaga instansi' },
  teknologi: { name: 'Teknologi', icon: 'cpu', words: 'aplikasi app startup saas software digital developer programmer it internet website' },
  gawai: { name: 'Gawai', icon: 'smartphone', words: 'hp handphone gadget elektronik kamera konsol laptop komputer aksesoris jam konter' },
  produkbaru: { name: 'Produk baru', icon: 'rocket', words: 'peluncuran launching landing page promosi iklan preorder satu halaman' },
  hewan: { name: 'Hewan', icon: 'paw-print', words: 'kucing anjing petshop pet shop grooming adopsi burung ikan peliharaan' },
  kebun: { name: 'Kebun dan ternak', icon: 'sprout', words: 'pertanian tani petani peternakan sapi kambing ayam tanaman hias sayur bunga agrowisata agro' },
  energi: { name: 'Energi', icon: 'zap', words: 'listrik panel surya solar angin kincir turbin pln genset' },
  pabrik: { name: 'Pabrik dan industri', icon: 'factory', words: 'k3 manufaktur 5r industri produksi keselamatan kerja karyawan' },
  kirim: { name: 'Kirim barang', icon: 'truck', words: 'logistik ekspedisi kurir gudang armada pengiriman paket cargo kargo berkas' },
  kasir: { name: 'Kasir dan stok', icon: 'receipt-text', words: 'pos point of sale nota struk stok barang kelontong toko bangunan minimarket sembako' },
  uang: { name: 'Catatan uang', icon: 'wallet', words: 'keuangan pembukuan laporan bon utang hutang piutang pemasukan pengeluaran anggaran budget thr gaji' },
  panel: { name: 'Panel dan laporan', icon: 'layout-dashboard', words: 'dashboard dasbor admin data grafik statistik cabang monitoring' },
  cerita: { name: 'Cerita dan tokoh', icon: 'book-open', words: 'maskot buku film novel komik dongeng karakter' },
  gim: { name: 'Gim dan mainan', icon: 'gamepad-2', words: 'game games permainan retro anak' },
  ilmu: { name: 'Materi belajar', icon: 'lightbulb', words: 'edukasi museum sains ilmu pengetahuan infografis pembelajaran arsip' },
  gerak: { name: 'Animasi', icon: 'wand-sparkles', words: 'efek gerak motion animasi scroll parallax 3d' },
  nikah: { name: 'Pernikahan', icon: 'heart', words: 'nikah kawin wedding resepsi akad pengantin mempelai undangan nikahan manten' },
  ultah: { name: 'Ulang tahun', icon: 'cake', words: 'ultah birthday pesta anak undangan milad' },
  aqiqah: { name: 'Aqiqah', icon: 'baby', words: 'akikah akekah bayi kelahiran lahiran undangan tasyakuran' },
  khitan: { name: 'Khitanan', icon: 'gift', words: 'sunatan sunat khitan supitan tasyakuran undangan' },
  wisuda: { name: 'Wisuda', icon: 'graduation-cap', words: 'sarjana lulus kelulusan perpisahan sekolah toga undangan pelepasan' },
  syukuran: { name: 'Syukuran', icon: 'party-popper', words: 'selamatan rumah baru pindahan tasyakuran undangan kenduri slametan' },
  pengajian: { name: 'Pengajian', icon: 'moon-star', words: 'kajian majelis taklim maulid tabligh akbar masjid islami undangan haul yasinan' },
  ramadan: { name: 'Ramadan', icon: 'lamp-ceiling', words: 'puasa ramadhan lebaran imsak imsakiyah buka sahur tarawih salat sholat' },
  jurnal: { name: 'Jurnal dan catatan', icon: 'notebook', words: 'journal diary planner buku harian catatan agenda keluarga momen stiker' },
  berkas: { name: 'Dokumen', icon: 'file-text', words: 'pdf word file format ubah convert konversi scan terjemah translate penerjemah bahasa komik' },
} as const satisfies Record<string, Tag>;
export type TagId = keyof typeof TAGS;
export const isTag = (id: unknown): id is TagId => typeof id === 'string' && Object.hasOwn(TAGS, id);

/** First what the work is good for, most fitting first; then the words people search it with. */
type Topic = [tags: TagId[], words: string[]];
const MODEL_TOPICS: Record<string, Topic> = {
  'W-1': [['kuliner', 'roti', 'jajanan'], ['katering', 'nasi kotak', 'tumpeng', 'kue basah', 'warung makan', 'snack box']],
  'W-2': [['jasa', 'kendaraan', 'perusahaan'], ['servis pompa', 'servis AC', 'bengkel', 'tukang', 'mesin cuci', 'teknisi panggilan']],
  'W-3': [['acara', 'kursus', 'sekolah'], ['pelatihan', 'seminar', 'workshop', 'membatik', 'pendaftaran peserta', 'kegiatan sekolah']],
  'T-1': [['toko', 'pakaian', 'bazar'], ['katalog produk', 'kerajinan', 'batik', 'anyaman', 'tas rotan', 'oleh-oleh']],
  'T-2': [['kecantikan', 'toko', 'produkbaru'], ['skincare', 'sabun', 'kosmetik', 'lulur', 'produk herbal', 'parfum']],
  'W-4': [['cerita', 'gim', 'gerak'], ['maskot', 'buku cerita', 'film pendek', 'komik', 'dongeng', 'mercusuar']],
  'E-1': [['gerak', 'desain'], ['efek gerak', 'animasi website', 'parallax', 'scroll', 'sebelum sesudah']],
  'K-1': [['kasir', 'uang', 'toko'], ['kasir warung', 'toko kelontong', 'toko bangunan', 'stok barang', 'catatan bon', 'nota']],
  'S-1': [['guru', 'sekolah'], ['absensi siswa', 'presensi', 'wali kelas', 'rekap kehadiran', 'daftar hadir']],
  'W-5': [['kuliner', 'sewa', 'kopi'], ['restoran', 'warung nasi', 'masakan Padang', 'pesan meja', 'menu makan', 'rumah makan']],
  'W-6': [['roti', 'kopi', 'kursus'], ['bakery', 'kue ulang tahun', 'donat', 'kelas memasak', 'pastry', 'hampers']],
  'W-7': [['rambut', 'kecantikan', 'sewa'], ['potong rambut', 'pangkas', 'salon', 'booking barber', 'cukur']],
  'W-8': [['kendaraan', 'sewa', 'wisata'], ['rental mobil', 'sewa motor', 'sewa bus', 'lepas kunci', 'travel bandara', 'mobil pengantin']],
  'W-9': [['inap', 'properti', 'sewa'], ['kos putra', 'kos putri', 'kontrakan', 'homestay', 'asrama', 'kamar kosong']],
  'W-10': [['olahraga', 'sewa', 'komunitas'], ['mini soccer', 'futsal', 'badminton', 'padel', 'jadwal lapangan', 'gor']],
  'W-11': [['properti', 'bangunan', 'perusahaan'], ['jual rumah', 'tanah kavling', 'ruko', 'perumahan', 'simulasi KPR', 'agen properti']],
  'W-12': [['wisata', 'sewa', 'komunitas'], ['open trip', 'biro wisata', 'paket liburan', 'pendakian', 'study tour', 'umrah']],
  'W-13': [['sehat', 'kecantikan', 'perusahaan'], ['klinik gigi', 'dokter', 'bidan', 'fisioterapi', 'janji temu', 'praktik mandiri']],
  'W-14': [['sekolah', 'guru', 'kursus'], ['profil sekolah', 'PPDB', 'SPMB', 'madrasah', 'pesantren', 'TK dan PAUD']],
  'K-2': [['kasir', 'uang', 'panel'], ['pembukuan toko', 'laporan keuangan', 'laba rugi', 'stok', 'piutang']],
  'W-15': [['wisata', 'inap', 'kendaraan'], ['wisata Bali', 'pemandu wisata', 'vila', 'tour pribadi', 'agen perjalanan']],
  'W-16': [['gawai', 'produkbaru', 'teknologi'], ['peluncuran HP', 'landing page produk', 'elektronik', 'preorder', 'aksesoris HP']],
  'W-17': [['gawai', 'foto', 'produkbaru'], ['kamera', 'jam tangan', 'produk satuan', 'landing page', 'preorder']],
  'W-18': [['portofolio', 'desain', 'teknologi'], ['CV online', 'desainer website', 'pekerja lepas', 'freelancer', 'UI UX']],
  'W-19': [['kursus', 'sekolah', 'teknologi'], ['bimbel', 'tryout', 'CPNS', 'UTBK', 'les privat', 'persiapan tes']],
  'W-20': [['kebun', 'hewan', 'wisata'], ['peternakan', 'sapi perah', 'sayur organik', 'agrowisata', 'tanaman hias', 'wisata edukasi']],
  'W-21': [['teknologi', 'kirim', 'produkbaru'], ['aplikasi online', 'startup', 'SaaS', 'kirim file', 'langganan']],
  'W-22': [['olahraga', 'komunitas', 'acara'], ['klub lari', 'marathon', 'klub sepeda', 'pendakian', 'jadwal latihan']],
  'W-23': [['kopi', 'kuliner', 'toko'], ['kedai kopi', 'roastery', 'kafe', 'biji kopi', 'coffee shop']],
  'W-24': [['komunitas', 'desain', 'sewa'], ['coworking', 'ruang kerja', 'membership', 'kelas kreatif', 'anak muda']],
  'W-25': [['perusahaan', 'desain', 'teknologi'], ['agensi', 'branding', 'company profile', 'konsultan', 'studio desain']],
  'W-26': [['desain', 'perusahaan', 'foto'], ['gaya retro', 'vintage', 'usaha lawas', 'studio kreatif', 'percetakan']],
  'W-27': [['desain', 'perusahaan', 'acara'], ['stiker', 'merek anak muda', 'agensi kreatif', 'percetakan', 'event']],
  'W-28': [['kursus', 'desain', 'sekolah'], ['kursus desain', 'kelas malam', 'LPK', 'pelatihan kerja', 'pendaftaran kelas']],
  'W-29': [['properti', 'inap', 'bangunan'], ['rumah mewah', 'vila', 'villa', 'perumahan', 'agen properti']],
  'W-30': [['pakaian', 'toko', 'kecantikan'], ['butik', 'distro', 'hijab', 'konveksi', 'brand lokal', 'lookbook']],
  'W-31': [['hewan', 'toko', 'jasa'], ['petshop', 'adopsi kucing', 'grooming', 'dokter hewan', 'penitipan hewan']],
  'W-32': [['acara', 'bazar', 'wisata'], ['konser', 'festival', 'pameran seni', 'pentas seni', 'jadwal acara']],
  'S-2': [['kursus', 'sekolah', 'teknologi'], ['kelas online', 'e-learning', 'bimbel online', 'webinar', 'materi video']],
  'K-3': [['kirim', 'panel', 'kendaraan'], ['ekspedisi', 'lacak paket', 'armada', 'gudang', 'kurir']],
  'W-33': [['bazar', 'jajanan', 'kuliner', 'acara', 'gerak'], ['pasar malam', 'festival kuliner', 'food court', 'jajanan pasar', 'UMKM', 'street food', 'angkringan', 'wahana']],
  'W-34': [['gawai', 'gim', 'produkbaru'], ['konsol game', 'mainan', 'gadget', 'preorder', 'toko game']],
  'W-35': [['energi', 'ilmu', 'sekolah'], ['kincir angin', 'energi terbarukan', 'museum', 'infografis', 'tugas sekolah']],
  'W-36': [['foto', 'desain', 'toko'], ['foto produk', 'fotografer', 'studio foto', 'prewedding', 'videografer']],
  'W-37': [['kendaraan', 'wisata', 'produkbaru'], ['ATV', 'motor trail', 'offroad', 'jeep wisata', 'alat outdoor']],
  'W-38': [['portofolio', 'desain', 'cerita'], ['ilustrator', 'komikus', 'seniman', 'CV kreatif', 'neon']],
  'W-39': [['gerak', 'desain', 'teknologi'], ['motion graphic', 'poster digital', 'aplikasi kreatif', 'video editor']],
  'W-40': [['perusahaan', 'teknologi', 'desain'], ['agensi digital', 'jasa website', 'software house', 'company profile']],
  'W-41': [['portofolio', 'teknologi'], ['CV programmer', 'developer', 'lamaran kerja', 'freelancer', 'web developer']],
  'W-42': [['bangunan', 'perusahaan', 'properti'], ['arsitek', 'kontraktor', 'desain interior', 'renovasi rumah', 'company profile']],
  'W-43': [['energi', 'perusahaan', 'teknologi'], ['panel surya', 'listrik', 'perusahaan energi', 'internet provider', 'startup']],
  'W-44': [['pabrik', 'kursus', 'perusahaan'], ['pelatihan 5R', 'K3', 'keselamatan kerja', 'training karyawan', 'VR']],
  'W-45': [['energi', 'bangunan', 'jasa'], ['panel surya', 'PLTS atap', 'pompa air tenaga surya', 'instalasi listrik', 'solar panel', 'hemat listrik']],
  'W-46': [['bangunan', 'desain', 'properti'], ['desain interior', 'mebel jati', 'furnitur', 'kitchen set', 'arsitek', 'perajin kayu']],
  'W-47': [['perusahaan', 'jasa', 'uang'], ['asuransi jiwa', 'asuransi kesehatan', 'agen asuransi', 'perencana keuangan', 'klaim', 'company profile']],
  'W-48': [['perusahaan', 'jasa', 'kursus'], ['konsultan bisnis', 'pendamping UMKM', 'coach', 'pelatihan usaha', 'manajemen', 'company profile']],
  'W-49': [['uang', 'perusahaan', 'jasa'], ['akuntan', 'konsultan pajak', 'SPT', 'pembukuan', 'izin usaha', 'pendirian CV']],
  'W-50': [['bangunan', 'perusahaan', 'properti'], ['kontraktor', 'pemborong', 'renovasi', 'gudang baja', 'jalan cor', 'company profile']],
  'W-51': [['kirim', 'perusahaan', 'kendaraan'], ['kargo', 'ekspedisi', 'ekspor', 'forwarder', 'pindahan', 'lacak kiriman']],
  'W-52': [['perusahaan', 'jasa', 'berkas'], ['pengacara', 'notaris', 'kantor hukum', 'konsultan hukum', 'advokat', 'surat perjanjian']],
  'W-53': [['jasa', 'perusahaan'], ['cleaning service', 'jasa kebersihan', 'cuci karpet', 'office boy', 'bersih rumah', 'petugas kebersihan']],
  'W-54': [['acara', 'perusahaan', 'jasa'], ['event organizer', 'EO', 'seminar', 'acara kampus', 'peluncuran produk', 'dekorasi']],
  'W-55': [['sewa', 'bangunan', 'kendaraan'], ['rental alat berat', 'sewa excavator', 'crane', 'bulldozer', 'dump truck', 'gali tanah']],
  'W-56': [['kirim', 'jasa', 'kendaraan'], ['pindah rumah', 'pindah kos', 'pindah kantor', 'jasa angkut', 'sewa pikap', 'titip barang']],
  'W-57': [['sehat', 'jasa', 'perusahaan'], ['klinik', 'dokter umum', 'poli anak', 'laboratorium', 'bidan', 'antrean pasien']],
  'W-58': [['desain', 'toko', 'jasa'], ['percetakan', 'kartu nama', 'kemasan', 'brosur', 'cetak undangan', 'sablon']],
  'W-59': [['kursus', 'sekolah', 'perusahaan'], ['LPK', 'kerja di Jepang', 'kursus bahasa Jepang', 'magang', 'kerja luar negeri', 'BLK']],
  'W-60': [['desain', 'perusahaan', 'foto'], ['agensi iklan', 'kelola Instagram', 'video TikTok', 'digital marketing', 'content creator', 'iklan online']],
  'W-61': [['teknologi', 'jasa', 'perusahaan'], ['wifi desa', 'provider internet', 'RT RW net', 'voucher wifi', 'pasang CCTV', 'fiber optik']],
  'W-62': [['sekolah', 'jasa', 'kursus'], ['daycare', 'titip anak', 'PAUD', 'kelompok bermain', 'baby sitter', 'TK']],
  'W-63': [['hewan', 'sehat', 'jasa'], ['klinik hewan', 'vaksin kucing', 'steril kucing', 'grooming anjing', 'petshop', 'penitipan hewan']],
  'W-64': [['teknologi', 'produkbaru', 'kasir'], ['aplikasi Android', 'landing page aplikasi', 'startup', 'aplikasi kasir', 'SaaS', 'catatan warung']],
  'W-65': [['jasa', 'pakaian'], ['laundry kiloan', 'cuci sepatu', 'dry clean', 'setrika', 'antar jemput', 'cuci karpet']],
  'W-66': [['pakaian', 'jasa', 'nikah'], ['penjahit', 'jas pengantin', 'kebaya', 'taylor', 'butik', 'modiste']],
  'W-67': [['kecantikan', 'rambut', 'sewa'], ['spa', 'salon', 'pijat', 'lulur', 'creambath', 'rias pengantin']],
  'W-68': [['kendaraan', 'jasa'], ['bengkel mobil', 'servis berkala', 'spooring', 'ganti oli', 'cat mobil', 'AC mobil']],
  'W-69': [['kuliner', 'acara', 'nikah'], ['katering', 'nasi kotak', 'prasmanan', 'tumpeng', 'snack box', 'aqiqah']],
  'W-70': [['wisata', 'perusahaan', 'jasa'], ['umrah', 'haji', 'biro umrah', 'PPIU', 'travel umrah', 'wisata religi']],
  'W-71': [['komunitas', 'sekolah'], ['yayasan', 'donasi', 'panti asuhan', 'relawan', 'sedekah', 'galang dana']],
  'W-72': [['jasa', 'perusahaan'], ['satpam', 'security', 'BUJP', 'pengamanan acara', 'pantau CCTV', 'outsourcing']],
  'W-73': [['jasa', 'bangunan'], ['servis AC', 'tukang listrik', 'pipa bocor', 'tukang bangunan', 'servis kulkas', 'cat tembok']],
  'W-74': [['pakaian', 'pabrik', 'perusahaan'], ['konveksi', 'seragam sekolah', 'kaos sablon', 'bordir', 'jaket komunitas', 'maklon']],
  'W-75': [['olahraga', 'kursus', 'sewa'], ['gym', 'fitness', 'senam', 'personal trainer', 'zumba', 'muaythai']],
  'K-4': [['panel', 'kopi', 'kasir'], ['laporan cabang', 'franchise', 'waralaba', 'operasional kafe', 'omzet harian']],
  'K-5': [['panel', 'teknologi'], ['dashboard tim', 'project management', 'pantau aplikasi', 'tugas tim']],
  'K-6': [['panel', 'toko', 'sekolah'], ['panel admin', 'data pelanggan', 'kelola pesanan', 'data siswa', 'back office']],
};
/** By the name in the address of a work or product. */
const WORK_TOPICS: Record<string, Topic> = {
  'buku-nilai-kelas': [['guru', 'sekolah'], ['nilai harian', 'rekap rapor', 'excel', 'spreadsheet', 'katrol nilai']],
  '30-lentera': [['ramadan', 'jurnal', 'ilmu'], ['jurnal anak', 'mewarnai', 'kegiatan ramadan', 'puasa anak']],
  '30-prompt-guru-sd': [['guru', 'teknologi', 'sekolah'], ['prompt AI', 'ChatGPT', 'soal', 'modul ajar']],
  'rencana-uang-ramadan': [['uang', 'ramadan', 'jurnal'], ['THR', 'anggaran lebaran', 'mudik', 'belanja']],
  'capy-journal': [['jurnal', 'desain'], ['capybara', 'stiker', 'scrapbook', 'diary']],
  konverta: [['berkas', 'teknologi'], ['ubah format', 'kompres', 'mp3', 'jpg ke pdf', 'video']],
  artiin: [['berkas', 'cerita'], ['terjemahan', 'komik', 'manga', 'bahasa Inggris']],
  wovenote: [['jurnal'], ['catatan keluarga', 'kenangan', 'momen anak']],
  jaitke: [['pakaian', 'uang', 'toko'], ['penjahit', 'jahitan', 'taylor', 'modiste']],
  'pustaka-guru': [['guru', 'sekolah', 'gim'], ['bahan ajar', 'game kelas', 'templat administrasi', 'ide mengajar']],
  bedugin: [['ramadan', 'jurnal'], ['jadwal imsak', 'waktu salat', 'hitung mundur', 'planner']],
  'pustaka-repo': [['teknologi'], ['github', 'program gratis', 'open source', 'alat gratis']],
  lakubun: [['uang', 'kasir', 'jajanan'], ['catatan jualan', 'pedagang kecil', 'omzet', 'bon']],
};
const KIND_TOPICS: Record<string, TagId> = { nikah: 'nikah', 'ulang-tahun': 'ultah', aqiqah: 'aqiqah', khitanan: 'khitan', wisuda: 'wisuda', syukuran: 'syukuran', pengajian: 'pengajian' };

const NONE: Topic = [[], []];
export const modelTags = (code: string) => { const [tags, words] = MODEL_TOPICS[code] ?? NONE; return { tags, words }; };
export const workTags = (slug: string) => { const [tags, words] = WORK_TOPICS[slug] ?? NONE; return { tags, words }; };
export const kindTags = (kind: string) => ({ tags: KIND_TOPICS[kind] ? [KIND_TOPICS[kind]] : [], words: ['undangan digital', 'undangan online'] });

/** The models that share most with this one, the closest first. */
export function similarModels(code: string, count: number): string[] {
  const mine = modelTags(code).tags, order = Object.keys(MODEL_TOPICS), from = order.indexOf(code);
  const score = (other: string) => modelTags(other).tags.reduce((sum, tag, place) => { const at = mine.indexOf(tag); return at < 0 ? sum : sum + 6 / (1 + at) + 3 / (1 + place); }, 0);
  return order.filter((other) => other !== code).map((other, index) => ({ other, score: score(other), away: (index - from + order.length) % order.length })).sort((a, b) => b.score - a.score || a.away - b.away).slice(0, count).map((item) => item.other);
}

/** For works the site does not know: subjects read from their name and description. */
export function tagsFromText(text: string): TagId[] {
  const said = new Set(text.toLowerCase().split(/[^a-z0-9]+/));
  return (Object.keys(TAGS) as TagId[]).map((id) => ({ id, hits: `${TAGS[id].name} ${TAGS[id].words}`.toLowerCase().split(' ').filter((word) => word.length > 2 && said.has(word)).length })).filter((row) => row.hits > 0).sort((a, b) => b.hits - a.hits).slice(0, 3).map((row) => row.id);
}

/** Shown before anyone types. */
export const POPULAR: TagId[] = ['kuliner', 'toko', 'nikah', 'sekolah', 'perusahaan', 'wisata', 'jasa', 'portofolio', 'kasir', 'properti'];
