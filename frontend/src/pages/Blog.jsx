import { BookOpen } from "lucide-react";
import StaticPageLayout, { ContentCard } from "../components/StaticPageLayout.jsx";
import { POSTS, TOPICS } from "../data/posts.js";

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export default function Blog() {
  return (
    <StaticPageLayout title="Blog">
      <section className="pt-2">
        <h2 className="text-2xl font-semibold leading-tight text-slate-900">Money guides and coaching tips</h2>
        <p className="mt-2 text-sm text-slate-600">Practical articles on the topics coaches help with most.</p>
      </section>

      {/* Topic row: visual only until topic pages exist */}
      <ul aria-label="Topics" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
        {TOPICS.map((topic) => (
          <li
            key={topic}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            {topic}
          </li>
        ))}
      </ul>

      {POSTS.length === 0 ? (
        <ContentCard>
          <div className="flex flex-col items-center py-6 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
              <BookOpen size={26} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-semibold text-slate-900">First articles coming soon</h2>
            <p className="mt-1 text-sm text-slate-500">
              We're writing guides on debt, budgeting, investing, and retirement. Check back soon.
            </p>
          </div>
        </ContentCard>
      ) : (
        <ul className="space-y-4">
          {POSTS.map((post) => (
            <li key={post.slug}>
              <article className="space-y-2 rounded-2xl bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand">{post.category}</p>
                <h2 className="font-semibold leading-snug text-slate-900">{post.title}</h2>
                <p className="text-sm text-slate-600">{post.excerpt}</p>
                <time dateTime={post.date} className="block text-xs text-slate-500">
                  {formatDate(post.date)}
                </time>
              </article>
            </li>
          ))}
        </ul>
      )}
    </StaticPageLayout>
  );
}