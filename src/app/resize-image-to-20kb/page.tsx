import type { Metadata } from "next";
import Link from "next/link";
import TargetImageResizerWorkspace from "@/features/image/edit/TargetImageResizerWorkspace";

export const metadata: Metadata = {
  title: "Resize Image to 20KB Online Free",
  description:
    "Resize image to 20KB for job, exam and ID forms. Upload your JPG or PNG, adjust the size and download the smaller file for free.",
  alternates: {
    canonical: "/resize-image-to-20kb",
  },
  openGraph: {
    title: "Resize Image to 20KB Online Free",
    description:
      "Resize image to 20KB for job, exam and ID forms. Upload your JPG or PNG, adjust the size and download the smaller file for free.",
    url: "/resize-image-to-20kb",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Resize Image to 20KB Online Free",
    description:
      "Resize image to 20KB for job, exam and ID forms. Upload your JPG or PNG, adjust the size and download the smaller file for free.",
  },
};

const steps = [
  {
    number: "1",
    title: "Upload image",
    description: "Select the photo or signature from your device.",
  },
  {
    number: "2",
    title: "Set target size",
    description: "The workspace is configured for a 20KB target.",
  },
  {
    number: "3",
    title: "Choose format & compress",
    description: "Select JPG or WebP and click Compress to 20KB.",
  },
  {
    number: "4",
    title: "Download",
    description: "Review the compressed image and save it.",
  },
];

const tips = [
  {
    title: "Use a clean original",
    description:
      "Start with a sharp image, good lighting and a simple background. Avoid repeatedly compressing an already compressed image.",
  },
  {
    title: "Check small details",
    description:
      "At a very small file size, fine text, signatures and facial details can lose clarity. Zoom in and review the result before submitting.",
  },
  {
    title: "Follow the application rules",
    description:
      "Check the required dimensions, accepted image format and file-size range in the official application instructions.",
  },
];

const faqs = [
  {
    question: "Can I reduce any image to 20KB?",
    answer:
      "Many images can be reduced to 20KB, but very detailed or large images may lose noticeable quality. The result depends on the original image.",
  },
  {
    question: "Will my image be exactly 20KB?",
    answer:
      "The compressor aims for 20KB or less. The final file may be smaller than 20KB.",
  },
  {
    question: "Can I use this for a signature?",
    answer:
      "Yes. Upload a clear signature image and check that the final signature remains readable.",
  },
  {
    question: "Why does my image look blurry after compression?",
    answer:
      "A very small file-size target requires stronger compression or smaller dimensions. Try a cleaner original image and review the result.",
  },
];

export default function ResizeImageTo20KBPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      {/* Page Heading */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-4 text-center sm:px-6 lg:px-8">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Resize Image to 20KB Online
          </h1>

          <p className="mx-auto mt-1 max-w-2xl text-xs text-slate-500 sm:text-sm">
            Compress photos and signatures to 20KB or less for
            online application forms and image uploads.
          </p>
        </div>
      </section>

      {/* Image Resizer Workspace */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <TargetImageResizerWorkspace targetKB={20} />
      </section>

      {/* How to Resize */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900">
          How to resize an image to 20KB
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

              <h3 className="font-bold text-slate-800">
                {step.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                {step.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Quality Tips */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900">
            Tips for a clearer 20KB image
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {tips.map((tip) => (
              <article
                key={tip.title}
                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <h3 className="font-bold text-slate-800">
                  {tip.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {tip.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Important Information */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Before submitting your image
        </h2>

        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm leading-7 text-slate-600">
            A small file size does not automatically mean that an
            image meets every application requirement. Always check
            the official instructions for image dimensions, file
            format, file-size limits and image clarity.
          </p>
        </div>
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
          Need a different image size?
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Choose another target size for your image.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link
            href="/resize-image-to-50kb"
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
          >
            Resize to 50KB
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
