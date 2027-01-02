const PYTHON_SERVICE_URL = (
  process.env.PYTHON_SERVICE_URL?.trim() || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const DOCX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

function attachmentFilename(originalName: string) {
  const basename = originalName.replace(/^.*[\\/]/, "");
  const stem = basename.replace(/\.pdf$/i, "") || "converted";
  const docxName = `${stem}.docx`;
  const asciiFallback = docxName
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "_")
    .replace(/["\\]/g, "_");
  const encodedName = encodeURIComponent(docxName).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );

  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`;
}

async function upstreamErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const body = (await response.json()) as { detail?: unknown };
      if (typeof body.detail === "string") return body.detail;
    } catch {
      // Fall back to a status-based message for malformed JSON responses.
    }
  }

  return `The conversion service returned an error (${response.status}).`;
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Please upload a valid PDF file." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".pdf")) {
    return Response.json({ error: "Please upload a valid PDF file." }, { status: 400 });
  }
  if (file.size === 0) {
    return Response.json({ error: "The uploaded PDF is empty." }, { status: 400 });
  }
  if (file.size > 25 * 1024 * 1024) {
    return Response.json({ error: "PDF size must be below 25 MB." }, { status: 400 });
  }

  const pythonForm = new FormData();
  pythonForm.append("file", file, file.name);

  let upstream: Response;
  try {
    upstream = await fetch(`${PYTHON_SERVICE_URL}/pdf/convert`, {
      method: "POST",
      body: pythonForm,
      cache: "no-store",
    });
  } catch {
    return Response.json(
      {
        error:
          "The PDF conversion service is unavailable. Start the Python service and try again.",
      },
      { status: 503 }
    );
  }

  if (!upstream.ok) {
    const error = await upstreamErrorMessage(upstream);
    return Response.json({ error }, { status: upstream.status });
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  if (!contentType.includes(DOCX_CONTENT_TYPE) || !upstream.body) {
    return Response.json(
      { error: "The conversion service returned an invalid Word document." },
      { status: 502 }
    );
  }

  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": DOCX_CONTENT_TYPE,
      "Content-Disposition": attachmentFilename(file.name),
      "Cache-Control": "no-store",
    },
  });
}
