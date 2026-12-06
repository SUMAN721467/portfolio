import { useDocumentTitle } from "@/hooks/useDocumentTitle";

export function PrivacyPage() {
  useDocumentTitle("Privacy Policy | Suman Samanta");

  return (
    <div className="bg-bg-primary pb-24 pt-32 lg:pb-32 lg:pt-40">
      <div className="editorial-container max-w-3xl">
        <p className="editorial-label">Legal</p>
        <h1 className="mt-3 font-serif text-4xl font-normal text-text-primary sm:text-5xl">
          Privacy Policy
        </h1>
        <p className="mt-4 text-xs text-text-secondary">Last updated: December 2026</p>

        <div className="mt-10 space-y-8 border-t border-border pt-8 text-sm leading-relaxed text-text-secondary">
          <section>
            <h2 className="font-serif text-2xl text-text-primary">
              1. Information Collected
            </h2>
            <p className="mt-2">
              When you submit a project enquiry through the contact form, we collect your name, email address, phone/WhatsApp number, project location, project details, and optional timeline or budget range solely to respond to your request.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-text-primary">
              2. How Information Is Used
            </h2>
            <p className="mt-2">
              Submitted details are stored securely in our database and reviewed exclusively by Suman Samanta to prepare project quotes, availability confirmations, and follow-up communication. We do not sell, rent, or distribute your contact information to third parties.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-text-primary">
              3. Security &amp; Abuse Prevention
            </h2>
            <p className="mt-2">
              Enquiry endpoints apply input validation and temporary IP-hash rate limiting to protect against automated spam submissions.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl text-text-primary">
              4. Data Removal Requests
            </h2>
            <p className="mt-2">
              If you would like your previously submitted enquiry details deleted, please reach out via the contact page.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
