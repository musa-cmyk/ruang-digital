import type { NavGroup } from './types';

export const NAVIGATION_DOMAINS: NavGroup[] = [
  {
    groupTitle: 'Utama',
    items: [
      { title: 'Dashboard', href: '/dashboard' },
      { title: 'Inbox', href: '/inbox' },
    ],
  },
  {
    groupTitle: 'CRM',
    items: [
      { title: 'Clients', href: '/crm/clients' },
      { title: 'Leads', href: '/crm/leads' },
    ],
  },
  {
    groupTitle: 'Sales',
    items: [
      { title: 'Services', href: '/sales/services' },
      { title: 'Quotations', href: '/sales/quotations' },
      { title: 'Orders', href: '/sales/orders' },
    ],
  },
  {
    groupTitle: 'Projects',
    items: [
      { title: 'All Projects', href: '/projects' },
      { title: 'Tasks', href: '/projects/tasks' },
      { title: 'Requests', href: '/projects/requests' },
    ],
  },
  {
    groupTitle: 'Finance',
    items: [
      { title: 'Overview', href: '/finance' },
      { title: 'Revenue', href: '/finance/revenue' },
      { title: 'Invoices', href: '/finance/invoices' },
      { title: 'Payments', href: '/finance/payments' },
      { title: 'Expenses', href: '/finance/expenses' },
      { title: 'Credit Notes', href: '/finance/credit-notes' },
      { title: 'Cash Flow', href: '/finance/cash-flow' },
      { title: 'Profitability', href: '/finance/profitability' },
    ],
  },
  {
    groupTitle: 'Operations',
    items: [
      { title: 'Products', href: '/operations/products' },
      { title: 'Contracts', href: '/operations/contracts' },
      { title: 'Maintenance', href: '/operations/maintenance' },
      { title: 'Deployments', href: '/operations/deployments' },
      { title: 'Incidents', href: '/operations/incidents' },
      { title: 'Handovers', href: '/operations/handovers' },
      { title: 'Documents', href: '/operations/documents' },
    ],
  },
  {
    groupTitle: 'Sistem',
    items: [
      { title: 'Reports', href: '/reports' },
      { title: 'Notifications', href: '/notifications' },
      { title: 'Activity', href: '/activity' },
      { title: 'Settings', href: '/settings' },
    ],
  },
];
