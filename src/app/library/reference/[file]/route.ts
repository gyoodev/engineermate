import { downloadReference } from "@/lib/reference-storage";

// Next's production static-file index does not include runtime uploads.
export const dynamic = "force-dynamic";
export function GET(_: Request, { params }: { params: { file: string } }) {
  return downloadReference(params.file, true);
}
