import { ArrowLeft } from "lucide-react";
import { LinkButton } from "@/components/ui/Button";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle("404 — Frame Not Found | Suman Samanta");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg-primary px-6 text-center text-text-primary">
      <p className="editorial-label">404</p>
      <h1 className="mt-4 font-serif text-5xl font-normal sm:text-6xl">
        Frame Not Found
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-text-secondary">
        The page or project you are looking for may have been moved, unpublished, or does not exist.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <LinkButton href="/" variant="primary" size="md">
          <ArrowLeft className="h-4 w-4" />
          Return Home
        </LinkButton>
        <LinkButton href="/work" variant="outline" size="md">
          Browse Work
        </LinkButton>
      </div>
    </div>
  );
}
