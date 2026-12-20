import { Link, useParams } from "react-router-dom";
import StaticPageLayout, { ContentCard } from "../components/StaticPageLayout.jsx";
import { LEGAL_DOCS, LAST_UPDATED } from "../data/legal.js";

export default function Legal() {
  const { slug } = useParams();
  const doc = LEGAL_DOCS[slug];

  if (!doc) {
    return (
      <StaticPageLayout title="Not found">
        <ContentCard>
          <p className="text-sm text-slate-600">This page doesn't exist.</p>
          <Link to="/" className="inline-flex min-h-[44px] items-center font-semibold text-brand">
            Back to home
          </Link>
        </ContentCard>
      </StaticPageLayout>
    );
  }

  return (
    <StaticPageLayout title={doc.title}>
      <p className="pt-2 text-xs text-slate-500">Last updated {LAST_UPDATED}</p>

      {doc.sections.map((section) => (
        <ContentCard key={section.heading} title={section.heading}>
          {section.body.map((paragraph, i) => (
            <p key={i} className="text-sm leading-relaxed text-slate-600">
              {paragraph}
            </p>
          ))}
        </ContentCard>
      ))}
    </StaticPageLayout>
  );
}