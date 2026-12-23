import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  /** The module has a menu entry but no features yet. */
  upcoming?: boolean;
}

export interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}
