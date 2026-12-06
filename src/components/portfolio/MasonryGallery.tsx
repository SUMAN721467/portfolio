import type { Project } from "@/types/database";
import { ProjectCard } from "@/components/portfolio/ProjectCard";

interface MasonryGalleryProps {
  projects: Project[];
}

export function MasonryGallery({ projects }: MasonryGalleryProps) {
  if (projects.length === 0) {
    return (
      <div className="border border-border bg-bg-card p-10 text-center">
        <p className="font-serif text-2xl text-text-primary">No projects found</p>
        <p className="mt-2 text-sm text-text-secondary">
          Try clearing your search filter or selecting another category.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1040px] columns-2 gap-3 sm:gap-5 lg:columns-3">
      {projects.map((project, idx) => (
        <ProjectCard key={project.id} project={project} priority={idx < 3} />
      ))}
    </div>
  );
}
