export interface NavItem {
  title: string;
  href: string;
}

export interface NavGroup {
  groupTitle: string;
  items: NavItem[];
}
