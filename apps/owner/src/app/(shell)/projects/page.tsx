import { PageLayout, PageHeader } from '@/components/page';

export default function ProjectsPage() {
  return (
    <PageLayout>
      <PageHeader
        eyebrow="PROJECTS"
        title="Projects"
        description="Pantau pekerjaan dan progres project."
      />
      <div className="text-sm text-muted-foreground">
        <p>Module foundation only.</p>
      </div>
    </PageLayout>
  );
}
