import type { Metadata } from "next";
import Link from "next/link";
import TargetImageResizerWorkspace from "@/features/image/edit/TargetImageResizerWorkspace";

export const metadata: Metadata = {
    title: "Resize Image to 100KB Online Free",
    description:
        "Resize image to 100KB online for free. Upload your JPG or PNG, reduce the file size and download it for forms and uploads.",
    alternates: {
        canonical: "/resize-image-to-100kb",
    },
    openGraph: {
        title: "Resize Image to 100KB Online Free",
        description:
            "Resize image to 100KB online for free. Upload your JPG or PNG, reduce the file size and download it for forms and uploads.",
        url: "/resize-image-to-100kb",
        type: "website",
    },
    twitter: {
        card: "summary",
        title: "Resize Image to 100KB Online Free",
        description:
            "Resize image to 100KB online for free. Upload your JPG or PNG, reduce the file size and download it for forms and uploads.",
    },
};

const steps = [
    {
        number: "1",
        title: "Upload",
        description: "Select your JPG, PNG or WebP image.",
    },
    {
        number: "2",
        title: "Set size",
        description: "Keep 100KB as the target.",
    },
    {
        number: "3",
        title: "Choose format & compress",
        description: "Select JPG or WebP and click Compress to 100KB.",
    },
    {
        number: "4",
        title: "Download",
        description: "Check the result and save it.",
    },
];

const imageTips = [
    {
        title: "Photos",
        description:
            "Crop extra background so more of the file size goes to the subject.",
    },
    {
        title: "Scanned documents",
        description:
            "Scan straight in good light, then zoom in to check small text.",
    },
    {
        title: "JPG or WebP?",
        description:
            "JPG usually works everywhere for photos and forms. WebP can give smaller files with similar quality.",
    },
];

const faqs = [
    {
        question: "Can I compress a very large photo to 100KB?",
        answer:
            "Usually you can, but you may need smaller dimensions and some detail can be lost.",
    },
    {
        question: "Will the file be exactly 100KB?",
        answer:
            "It may be slightly smaller. Check the final size.",
    },
    {
        question: "Why does my scanned document look unclear?",
        answer:
            "Small text loses sharpness under heavy compression. Crop the margins and try again.",
    },
    {
        question: "My form allows only 50KB. What should I do?",
        answer:
            "Use 50KB as your target instead.",
    },
];

export default function ResizeImageTo100KBPage() {
    return (
        <main className="min-h-screen bg-slate-50 text-slate-800">
            {/* Page Heading */}
            <section className="border-b border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 py-4 text-center sm:px-6 lg:px-8">
                    <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                        Resize Image to 100KB Online
                    </h1>

                    <p className="mx-auto mt-1 max-w-2xl text-xs text-slate-500 sm:text-sm">
                        Bring large photos and scanned images down to 100KB or less while keeping the details you need.
                    </p>
                </div>
            </section>


            {/* Image Resizer Workspace */}
            <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
                <TargetImageResizerWorkspace targetKB={100} />
            </section>

            {/* How to Resize */}
            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <h2 className="text-2xl font-bold text-slate-900">
                    How to resize an image to 100KB
                </h2>

                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {steps.map((step) => (
                        <div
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
                        </div>
                    ))}
                </div>
            </section>

            {/* Image Quality Tips */}
            <section className="border-y border-slate-200 bg-white">
                <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                    <h2 className="text-2xl font-bold text-slate-900">
                        Keep text and faces readable
                    </h2>

                    <div className="mt-6 grid gap-4 md:grid-cols-3">
                        {imageTips.map((tip) => (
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

            {/* Before Upload */}
            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
                <h2 className="text-2xl font-bold text-slate-900">
                    Before you upload
                </h2>

                <article className="mt-5 rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="font-bold text-slate-800">
                        Check the form&apos;s rules
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                        Confirm the size limit, pixel dimensions and accepted
                        format in the official instructions.
                    </p>
                </article>
            </section>

            {/* Frequently Asked Questions */}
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
                        href="/resize-image-to-20kb"
                        className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
                    >
                        Resize to 20KB
                    </Link>

                    <Link
                        href="/resize-image-to-50kb"
                        className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700"
                    >
                        Resize to 50KB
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
