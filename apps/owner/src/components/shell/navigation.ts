import {
  ArrowLeftRight,
  Bell,
  ChartColumn,
  ChartPie,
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
  ReceiptText,
  Rocket,
  Settings,
  ShoppingCart,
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
      { title: 'Inbox', href: '/inbox', icon: Inbox },
    ],
  },
  {
    groupTitle: 'CRM',
    items: [
      { title: 'Clients', href: '/crm/clients', icon: Users },
      { title: 'Leads', href: '/crm/leads', icon: UserPlus },
    ],
  },
  {
    groupTitle: 'Sales',
    items: [
      { title: 'Services', href: '/sales/services', icon: Layers },
      { title: 'Quotations', href: '/sales/quotations', icon: FileText },
      { title: 'Orders', href: '/sales/orders', icon: ShoppingCart, upcoming: true },
    ],
  },
  {
    groupTitle: 'Projects',
    items: [
      { title: 'All Projects', href: '/projects', icon: FolderKanban },
      { title: 'Tasks', href: '/projects/tasks', icon: ListChecks },
      { title: 'Portfolio', href: '/projects/portfolio', icon: Images },
      { title: 'Requests', href: '/projects/requests', icon: MessageSquareText, upcoming: true },
    ],
  },
  {
    groupTitle: 'Finance',
    items: [
      { title: 'Overview', href: '/finance', icon: Landmark, upcoming: true },
      { title: 'Revenue', href: '/finance/revenue', icon: TrendingUp, upcoming: true },
      { title: 'Invoices', href: '/finance/invoices', icon: ReceiptText },
      { title: 'Payments', href: '/finance/payments', icon: CreditCard },
      { title: 'Expenses', href: '/finance/expenses', icon: Wallet, upcoming: true },
      { title: 'Credit Notes', href: '/finance/credit-notes', icon: Undo2, upcoming: true },
      { title: 'Cash Flow', href: '/finance/cash-flow', icon: ArrowLeftRight, upcoming: true },
      { title: 'Profitability', href: '/finance/profitability', icon: ChartPie, upcoming: true },
    ],
  },
  {
    groupTitle: 'Operations',
    items: [
      { title: 'Products', href: '/operations/products', icon: Package, upcoming: true },
      { title: 'Contracts', href: '/operations/contracts', icon: FileSignature, upcoming: true },
      { title: 'Maintenance', href: '/operations/maintenance', icon: Wrench, upcoming: true },
      { title: 'Deployments', href: '/operations/deployments', icon: Rocket, upcoming: true },
      { title: 'Incidents', href: '/operations/incidents', icon: TriangleAlert, upcoming: true },
      { title: 'Handovers', href: '/operations/handovers', icon: Handshake, upcoming: true },
      { title: 'Documents', href: '/operations/documents', icon: Files, upcoming: true },
    ],
  },
  {
    groupTitle: 'Sistem',
    items: [
      { title: 'Reports', href: '/reports', icon: ChartColumn, upcoming: true },
      { title: 'Notifications', href: '/notifications', icon: Bell },
      { title: 'Activity', href: '/activity', icon: History, upcoming: true },
      { title: 'Settings', href: '/settings', icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAVIGATION_DOMAINS.flatMap((group) => group.items);
/** Always visible: without these the owner could lose the way back. */
export const FIXED_MENUS = ['/dashboard', '/settings'];
/** Archived until the owner decides otherwise: unbuilt menus, and Notifications, which the bell already opens. */
export const DEFAULT_ARCHIVED = ALL_ITEMS.filter((item) => item.upcoming || item.href === '/notifications').map((item) => item.href);
export const MENU_COOKIE = 'rd_menu_archived';
export const COMPACT_COOKIE = 'rd_menu_compact';

/** Reads the saved choice; anything unknown is ignored and fixed menus can never be archived. */
export function parseArchived(value: string | undefined): string[] {
  if (value === undefined) return DEFAULT_ARCHIVED;
  const saved = decodeURIComponent(value).split(',');
  return ALL_ITEMS.map((item) => item.href).filter((href) => saved.includes(href) && !FIXED_MENUS.includes(href));
}
