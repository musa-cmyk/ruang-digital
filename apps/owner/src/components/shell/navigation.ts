import {
  ArrowLeftRight,
  Bell,
  ChartColumn,
  ChartPie,
  Footprints,
  CreditCard,
  FileSignature,
  FileText,
  Files,
  FolderKanban,
  Handshake,
  History,
  Images,
  Inbox,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  MessageSquareText,
  Package,
  Quote,
  ReceiptText,
  Rocket,
  Settings,
  ShoppingCart,
  Store,
  TrendingUp,
  TriangleAlert,
  Undo2,
  UserPlus,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { NavGroup } from './types';

export const NAVIGATION_DOMAINS: NavGroup[] = [
  {
    groupTitle: 'Utama',
    items: [
      { title: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { title: 'Pesan masuk', href: '/inbox', icon: Inbox },
      { title: 'Pengunjung', href: '/visits', icon: Footprints },
    ],
  },
  {
    groupTitle: 'Orang',
    items: [
      { title: 'Klien', href: '/crm/clients', icon: Users },
      { title: 'Calon klien', href: '/crm/leads', icon: UserPlus },
    ],
  },
  {
    groupTitle: 'Penjualan',
    items: [
      { title: 'Layanan', href: '/sales/services', icon: Layers },
      { title: 'Etalase', href: '/sales/store', icon: Store },
      { title: 'Penawaran', href: '/sales/quotations', icon: FileText },
      { title: 'Pesanan', href: '/sales/orders', icon: ShoppingCart, upcoming: true },
    ],
  },
  {
    groupTitle: 'Pekerjaan',
    items: [
      { title: 'Proyek', href: '/projects', icon: FolderKanban },
      { title: 'Tugas', href: '/projects/tasks', icon: ListChecks },
      { title: 'Karya', href: '/projects/portfolio', icon: Images },
      { title: 'Testimoni', href: '/projects/testimonials', icon: Quote },
      { title: 'Permintaan klien', href: '/projects/requests', icon: MessageSquareText, upcoming: true },
    ],
  },
  {
    groupTitle: 'Keuangan',
    items: [
      { title: 'Ringkasan uang', href: '/finance', icon: Landmark },
      { title: 'Pendapatan', href: '/finance/revenue', icon: TrendingUp },
      { title: 'Invoice', href: '/finance/invoices', icon: ReceiptText },
      { title: 'Pembayaran', href: '/finance/payments', icon: CreditCard },
      { title: 'Pengeluaran', href: '/finance/expenses', icon: Wallet },
      { title: 'Nota kredit', href: '/finance/credit-notes', icon: Undo2, upcoming: true },
      { title: 'Arus kas', href: '/finance/cash-flow', icon: ArrowLeftRight },
      { title: 'Laba proyek', href: '/finance/profitability', icon: ChartPie },
    ],
  },
  {
    groupTitle: 'Operasional',
    items: [
      { title: 'Produk', href: '/operations/products', icon: Package, upcoming: true },
      { title: 'Kontrak', href: '/operations/contracts', icon: FileSignature, upcoming: true },
      { title: 'Perawatan', href: '/operations/maintenance', icon: Wrench, upcoming: true },
      { title: 'Penayangan', href: '/operations/deployments', icon: Rocket, upcoming: true },
      { title: 'Gangguan', href: '/operations/incidents', icon: TriangleAlert, upcoming: true },
      { title: 'Serah terima', href: '/operations/handovers', icon: Handshake, upcoming: true },
      { title: 'Dokumen', href: '/operations/documents', icon: Files, upcoming: true },
    ],
  },
  {
    groupTitle: 'Sistem',
    items: [
      { title: 'Laporan', href: '/reports', icon: ChartColumn, upcoming: true },
      { title: 'Notifikasi', href: '/notifications', icon: Bell },
      { title: 'Riwayat aktivitas', href: '/activity', icon: History, upcoming: true },
      { title: 'Pengaturan', href: '/settings', icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAVIGATION_DOMAINS.flatMap((group) => group.items);
/** Always visible: without these the owner could lose the way back. */
export const FIXED_MENUS = ['/dashboard', '/settings'];
/** Archived until the owner decides otherwise: unbuilt menus, and Notifications, which the bell already opens. */
export const DEFAULT_ARCHIVED = ALL_ITEMS.filter((item) => item.upcoming || item.href === '/notifications').map((item) => item.href);
export const MENU_COOKIE = 'rd_menu_archived_2';
/** Choices saved before the money menus worked. Those menus were archived only because they were empty, so they come back once. */
export const OLD_MENU_COOKIE = 'rd_menu_archived';
const ACTIVATED = ['/finance', '/finance/revenue', '/finance/expenses', '/finance/cash-flow', '/finance/profitability'];
export const COMPACT_COOKIE = 'rd_menu_compact';

/** Reads the saved choice; anything unknown is ignored and fixed menus can never be archived. */
export function parseArchived(value: string | undefined, old?: string): string[] {
  if (value === undefined) return old === undefined ? DEFAULT_ARCHIVED : parseArchived(old).filter((href) => !ACTIVATED.includes(href));
  const saved = decodeURIComponent(value).split(',');
  return ALL_ITEMS.map((item) => item.href).filter((href) => saved.includes(href) && !FIXED_MENUS.includes(href));
}
