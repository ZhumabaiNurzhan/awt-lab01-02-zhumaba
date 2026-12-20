import AssistantForm from "@/components/AssistantForm";

export default function AssistantPage() {
  return <section className="mx-auto max-w-3xl space-y-4">
    <h1 className="text-3xl font-bold">Catalog assistant</h1>
    <p>Explore courses by topic or ask a question about the catalog.</p>
    <AssistantForm />
  </section>;
}
