import {
  ArrowLeftRight,
  Bell,
  ChartColumn,
  ChartPie,
  Footprints,
  CreditCard,
  DraftingCompass,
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
  MailOpen,
  MonitorPlay,
  PackageOpen,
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
  Tags,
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
      { title: 'Harga', href: '/sales/prices', icon: Tags },
      { title: 'BoxQu', href: '/sales/boxqu', icon: PackageOpen },
      { title: 'Undangan', href: '/sales/invitations', icon: MailOpen },
      { title: 'Demo', href: '/sales/demos', icon: MonitorPlay },
      { title: 'Rancangan', href: '/sales/briefs', icon: DraftingCompass },
      { title: 'Penawaran', href: '/sales/quotations', icon: FileText },
      { title: 'Pesanan', href: '/sales/orders', icon: ShoppingCart },
    ],
  },
  {
    groupTitle: 'Pekerjaan',
    items: [
      { title: 'Proyek', href: '/projects', icon: FolderKanban },
      { title: 'Tugas', href: '/projects/tasks', icon: ListChecks },
      { title: 'Karya', href: '/projects/portfolio', icon: Images },
      { title: 'Testimoni', href: '/projects/testimonials', icon: Quote },
      { title: 'Permintaan klien', href: '/projects/requests', icon: MessageSquareText },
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
      { title: 'Nota kredit', href: '/finance/credit-notes', icon: Undo2 },
      { title: 'Arus kas', href: '/finance/cash-flow', icon: ArrowLeftRight },
      { title: 'Laba proyek', href: '/finance/profitability', icon: ChartPie },
    ],
  },
  {
    groupTitle: 'Operasional',
    items: [
      { title: 'Produk', href: '/operations/products', icon: Package },
      { title: 'Kontrak', href: '/operations/contracts', icon: FileSignature },
      { title: 'Perawatan', href: '/operations/maintenance', icon: Wrench },
      { title: 'Penayangan', href: '/operations/deployments', icon: Rocket },
      { title: 'Gangguan', href: '/operations/incidents', icon: TriangleAlert },
      { title: 'Serah terima', href: '/operations/handovers', icon: Handshake },
      { title: 'Dokumen', href: '/operations/documents', icon: Files },
    ],
  },
  {
    groupTitle: 'Sistem',
    items: [
      { title: 'Laporan', href: '/reports', icon: ChartColumn },
      { title: 'Notifikasi', href: '/notifications', icon: Bell },
      { title: 'Riwayat aktivitas', href: '/activity', icon: History },
      { title: 'Pengaturan', href: '/settings', icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAVIGATION_DOMAINS.flatMap((group) => group.items);
/** Always visible: without these the owner could lose the way back. */
export const FIXED_MENUS = ['/dashboard', '/settings'];
/** Notifications is behind the bell already. */
export const DEFAULT_ARCHIVED = ['/notifications'];
export const MENU_COOKIE = 'rd_menu_archived_3';
/** Choices saved while some menus were still empty. Those menus were archived only for that reason, so they come back once. */
export const OLD_MENU_COOKIE = 'rd_menu_archived_2';
const ACTIVATED = ['/sales/orders', '/projects/requests', '/finance/credit-notes', '/operations/products', '/operations/contracts', '/operations/maintenance', '/operations/deployments', '/operations/incidents', '/operations/handovers', '/operations/documents', '/reports', '/activity'];
export const COMPACT_COOKIE = 'rd_menu_compact';

/** Reads the saved choice; anything unknown is ignored and fixed menus can never be archived. */
export function parseArchived(value: string | undefined, old?: string): string[] {
  if (value === undefined) return old === undefined ? DEFAULT_ARCHIVED : parseArchived(old).filter((href) => !ACTIVATED.includes(href));
  const saved = decodeURIComponent(value).split(',');
  return ALL_ITEMS.map((item) => item.href).filter((href) => saved.includes(href) && !FIXED_MENUS.includes(href));
}
