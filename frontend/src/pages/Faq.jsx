import { ChevronDown } from "lucide-react";
import StaticPageLayout from "../components/StaticPageLayout.jsx";
import { FAQS } from "../data/faq.js";

export default function Faq() {
  return (
    <StaticPageLayout title="FAQ">
      <p className="pt-2 text-sm text-slate-600">
        Answers to common questions about coaches, pricing, and privacy. Can't find what you need?{" "}
        <a href="mailto:[contact@yourdomain.com]" className="font-semibold text-brand underline underline-offset-4">
          Contact us
        </a>
        .
      </p>

      <div className="space-y-3">
        {FAQS.map((item) => (
          <details key={item.q} className="group rounded-2xl bg-white p-4 shadow-sm">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                size={18}
                aria-hidden="true"
                className="shrink-0 text-slate-500 transition group-open:rotate-180"
              />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
          </details>
        ))}
      </div>
    </StaticPageLayout>
  );
}