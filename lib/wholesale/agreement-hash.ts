import "server-only";
import { createHash } from "node:crypto";

/** sha256 of the exact agreement text — stored with each signature. Server only. */
export const hashAgreement = (md: string) => createHash("sha256").update(md, "utf8").digest("hex");
