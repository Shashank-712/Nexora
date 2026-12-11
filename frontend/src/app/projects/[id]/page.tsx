import { Suspense } from "react";
import { notFound } from "next/navigation";
import ProjectDetailsClient from "./ProjectDetailsClient";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ProjectDetails({ params }: PageProps) {
  const { id } = await params;
  const projectId = Number(id);

  if (!Number.isInteger(projectId) || projectId <= 0) {
    notFound();
  }

  return <ProjectDetailsClient projectId={projectId} />;
}

export default function ProjectDetailsPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#09090d] p-6 text-white sm:p-10">
          <div className="mx-auto max-w-6xl py-20 text-center text-zinc-500">
            Loading project...
          </div>
        </main>
      }
    >
      <ProjectDetails params={params} />
    </Suspense>
  );
}