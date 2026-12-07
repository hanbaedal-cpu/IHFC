import {
  SystemDocLayout,
  SystemDocSection,
} from "@/components/admin/system/SystemDocLayout";
import {
  getSystemManualDoc,
  resolveSectionVisual,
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
      accent={doc.accent}
      pdfHref={systemManualPdfHref(doc)}
    >
      {doc.sections.map((section, index) => {
        const visual = resolveSectionVisual(doc, section, index);
        return (
          <SystemDocSection
            key={section.heading}
            heading={section.heading}
            imageSrc={visual.imageSrc}
            imageCaption={visual.imageCaption}
            tone={visual.tone}
          >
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
          </SystemDocSection>
        );
      })}
    </SystemDocLayout>
  );
}
