import type { Metadata } from "next";
import Link from "next/link";
import TargetImageResizerWorkspace from "@/features/image/edit/TargetImageResizerWorkspace";

export const metadata: Metadata = {
  title: "Resize Image to 50KB Online Free",
  description:
    "Resize image to 50KB for online applications. Upload your photo, bring down the file size and download it free in a few steps.",
  alternates: {
    canonical: "/resize-image-to-50kb",
  },
  openGraph: {
    title: "Resize Image to 50KB Online Free",
    description:
      "Resize image to 50KB for online applications. Upload your photo, bring down the file size and download it free in a few steps.",
    url: "/resize-image-to-50kb",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Resize Image to 50KB Online Free",
    description:
      "Resize image to 50KB for online applications. Upload your photo, bring down the file size and download it free in a few steps.",
  },
};

const steps = [
  {
    number: "1",
    title: "Upload",
    description: "Upload your JPG, PNG or WebP image.",
  },
  {
    number: "2",
    title: "Set size",
    description: "Keep 50KB as the target size.",
  },
  {
    number: "3",
    title: "Choose format & compress",
    description: "Select JPG or WebP and click Compress to 50KB.",
  },
  {
    number: "4",
    title: "Download",
    description: "Check the compressed image and download it.",
  },
];

const tips = [
  {
    title: "Photo and signature fields can differ",
    description:
      "Check the minimum and maximum size, dimensions and format in the official instructions.",
  },
  {
    title: "Start with a good original",
    description:
      "Use a sharp, well-lit image and crop out extra background. Zoom in on the face or signature before you submit.",
  },
];

const faqs = [
  {
    question: "Will the file be exactly 50KB?",
    answer:
      "It may be slightly smaller. Check the final size before uploading.",
  },
  {
    question: "My form asks for 20KB to 50KB. Will this work?",
    answer: "Yes, if the final size falls within that range.",
  },
  {
    question: "Can I use it for a signature?",
    answer: "Yes. Use a clear scan or photo on plain white paper.",
  },
  {
    question: "Does resizing change pixel dimensions?",
    answer:
      "It can. Check width and height if your form specifies them.",
  },
];

export default function ResizeImageTo50KBPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Page Heading */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Resize Image to 50KB Online
          </h1>

          <p className="mx-auto mt-1 max-w-2xl text-xs text-slate-500 sm:text-sm">
            Reduce your photo or signature to 50KB or less for application forms
            and uploads.
          </p>
        </div>
      </section>

      {/* Image Resizer Workspace */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <TargetImageResizerWorkspace targetKB={50} />
      </section>

      {/* How to Resize */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900">
          How to resize an image to 50KB
        </h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <article
              key={step.number}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-700">
                {step.number}
              </div>

              <h3 className="font-bold text-slate-800">{step.title}</h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Form Rules */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Check your form&apos;s rules
          </h2>

          <div className="mt-6 grid gap-4">
            {tips.slice(0, 1).map((tip) => (
              <article
                key={tip.title}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <h3 className="font-bold text-slate-800">{tip.title}</h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {tip.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Image Clarity */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Keep your image clear
        </h2>

        <article className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-bold text-slate-800">{tips[1].title}</h3>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            {tips[1].description}
          </p>
        </article>
      </section>

      {/* FAQs */}
      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Frequently asked questions
          </h2>

          <div className="mt-6 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-teal-200"
              >
                <summary className="cursor-pointer list-none font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}

                    <span className="text-xl font-normal text-teal-600 transition group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>

                <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-7 text-slate-600">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Related Tools */}
      <section className="mx-auto max-w-5xl px-4 py-10 text-center sm:px-6">
        <h2 className="text-xl font-bold text-slate-900">
          Need another image size?
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Choose a different target size for your image.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/resize-image-to-20kb"
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
          >
            Resize to 20KB
          </Link>

          <Link
            href="/resize-image-to-100kb"
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
          >
            Resize to 100KB
          </Link>

          <Link
            href="/image/image-resizer"
            className="rounded-xl bg-slate-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-600"
          >
            Open Image Resizer
          </Link>
        </div>
      </section>
    </main>
  );
}
