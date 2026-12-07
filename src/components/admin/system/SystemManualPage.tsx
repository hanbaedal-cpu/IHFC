import { SystemDocLayout } from "@/components/admin/system/SystemDocLayout";
import {
  getSystemManualDoc,
  systemManualPdfHref,
} from "@/lib/system-manuals";
import { notFound } from "next/navigation";

export function SystemManualPage({ slug }: { slug: string }) {
  const doc = getSystemManualDoc(slug);
  if (!doc) notFound();

  return (
    <SystemDocLayout
      title={doc.title}
      lead={doc.lead}
      imageSrc={doc.imageSrc}
      imageAlt={doc.title}
      pdfHref={systemManualPdfHref(doc)}
    >
      {doc.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {(section.paragraphs || []).map((p) => (
            <p key={p}>{p}</p>
          ))}
          {section.bullets?.length ? (
            <ul>
              {section.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </SystemDocLayout>
  );
}
