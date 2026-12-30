import { notFound } from 'next/navigation';
import { PageLayout } from '@/components/page';
import { ProjectDetailClient } from '@/components/projects/ProjectDetailClient';
import { jakartaDate } from '@/lib/finance/format';
import { WEBSITE_URL } from '@/lib/finance/format';
import { mailsFor, projectReceipt } from '@/lib/mails/service';
import { getProjectTracking } from '@/lib/tracking/service';
import { getProject } from '@/lib/projects/service';
import { getQuotationById, getQuotationVersion } from '@/lib/sales/quotations-service';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const detail = await getProject(id);
  if (!detail.success) {
    if (detail.error.code === 'NOT_FOUND') notFound();
    return <PageLayout><p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 p-4 text-sm text-danger">Proyek gagal dimuat: {detail.error.message}</p></PageLayout>;
  }
  const { project } = detail.data;
  const [tracking, receipt] = await Promise.all([getProjectTracking(id), projectReceipt(id)]);
  const mail = receipt ? (await mailsFor([receipt.id]))[0] ?? null : null;
  const version = project.quotation_version_id ? await getQuotationVersion(project.quotation_version_id) : null;
  const quote = version?.success ? await getQuotationById(version.data.quotation_id) : null;
  return <PageLayout><ProjectDetailClient key={project.status} {...detail.data} receipt={receipt && { id: receipt.id, number: receipt.receipt_number, issuedAt: receipt.issued_at, practice: receipt.is_practice, mail }} today={jakartaDate()} siteUrl={WEBSITE_URL} tracking={tracking.success ? tracking.data : null} quotation={quote?.success ? { id: quote.data.id, number: quote.data.quotation_number ?? 'tanpa nomor' } : null} /></PageLayout>;
}
