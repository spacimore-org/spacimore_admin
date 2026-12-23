import { requirePermission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function escapePdfText(value: string) {
  return value
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function makePdf(lines: string[]) {
  const textLines = lines.flatMap((line) => {
    const clean = escapePdfText(line);
    const chunks: string[] = [];
    for (let index = 0; index < clean.length; index += 90) {
      chunks.push(clean.slice(index, index + 90));
    }
    return chunks.length ? chunks : [""];
  });

  const textCommands = textLines
    .map((line, index) => `${index === 0 ? "50 760 Td" : "T*"} (${line}) Tj`)
    .join("\n");
  const stream = `BT\n/F1 11 Tf\n${textCommands}\nET`;

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += object;
  }

  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index++) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, "ascii");
}

function safeFilename(value: string) {
  return value
    .trim()
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "vendor";
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await requirePermission("vendors.read");
  const { id } = await params;
  if (!uuidPattern.test(id)) return new Response("Vendor not found", { status: 404 });

  const supabase = await createClient();
  const { data: vendor, error } = await supabase
    .from("vendor_profiles")
    .select("*")
    .eq("user_id", id)
    .maybeSingle();

  if (error) throw error;
  if (!vendor || vendor.is_platform_store) return new Response("Vendor not found", { status: 404 });

  const details: Array<[string, unknown]> = [
    ["Vendor ID", vendor.user_id],
    ["Seller type", vendor.seller_type],
    ["Legal name", vendor.legal_full_name],
    ["Contact email", vendor.contact_email],
    ["Contact phone", vendor.contact_phone],
    ["Business name", vendor.business_name],
    ["Registration number", vendor.registration_number],
    ["Business type", vendor.business_type],
    ["Business category", vendor.business_category],
    ["Business address", vendor.business_address],
    ["Store name", vendor.store_name],
    ["Store category", vendor.store_category],
    ["Store address", vendor.store_address],
    ["Onboarding status", vendor.onboarding_status],
    ["Verification status", vendor.verification_status],
    ["Last review note", vendor.review_note],
  ];

  const populatedDetails = details.filter(([, value]) => typeof value === "string" && value.trim().length > 0);
  const title = String(vendor.business_name || vendor.store_name || vendor.legal_full_name || "Vendor");
  const filename = safeFilename(title);
  const format = new URL(request.url).searchParams.get("format");

  if (format === "pdf") {
    const lines = [
      "SPACIMORE VENDOR INFORMATION",
      "",
      ...populatedDetails.flatMap(([label, value]) => [`${label}: ${String(value)}`]),
    ];
    return new Response(makePdf(lines), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}-vendor-info.pdf"`,
      },
    });
  }

  if (format === "doc") {
    const rows = populatedDetails
      .map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(String(value))}</td></tr>`)
      .join("");
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)} - Vendor Information</title></head>
<body><h1>SpaciMore Vendor Information</h1><h2>${escapeHtml(title)}</h2>
<table border="1" cellpadding="8" cellspacing="0">${rows}</table></body></html>`;

    return new Response(html, {
      headers: {
        "Content-Type": "application/msword",
        "Content-Disposition": `attachment; filename="${filename}-vendor-info.doc"`,
      },
    });
  }

  return new Response("Format must be pdf or doc", { status: 400 });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
