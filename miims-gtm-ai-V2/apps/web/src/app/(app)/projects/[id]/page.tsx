// Redirect /projects/[id] to /projects/[id]/knowledge
import { redirect } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectRootPage({ params }: PageProps) {
  const { id } = await params;
  redirect(`/projects/${id}/knowledge`);
}
