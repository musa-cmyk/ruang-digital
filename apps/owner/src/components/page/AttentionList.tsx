import Link from 'next/link';
import { ChevronRight, DraftingCompass, FileText, FolderKanban, Inbox, Lightbulb, ListChecks, MailOpen, MailWarning, MonitorPlay, Quote, ReceiptText, ShoppingBag, UserPlus, Wrench } from 'lucide-react';
import type { AttentionItem, AttentionKind } from '@/lib/dashboard/attention';
import { rupiah } from '@/lib/finance/format';

const ICONS: Record<AttentionKind, typeof Inbox> = { invoice: ReceiptText, inbox: Inbox, lead: UserPlus, quotation: FileText, project: FolderKanban, task: ListChecks, testimonial: Quote, record: Wrench, brief: DraftingCompass, feedback: Lightbulb, invitation: MailOpen, purchase: ShoppingBag, mail: MailWarning, demo: MonitorPlay };

export function AttentionList({ items }: { items: AttentionItem[] }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
      {items.map((item) => {
        const Icon = ICONS[item.kind];
        return (
          <li key={`${item.kind}-${item.id}`}><Link href={item.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-elevated sm:px-5">
            <Icon className={`size-5 shrink-0 ${item.late ? 'text-danger' : 'text-muted-foreground'}`} aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block font-semibold text-foreground">{item.title}</span><span className={`block text-sm ${item.late ? 'text-danger' : 'text-muted-foreground'}`}>{item.detail}</span></span>
            {item.amount !== undefined && <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{rupiah(item.amount)}</span>}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link></li>
        );
      })}
    </ul>
  );
}
