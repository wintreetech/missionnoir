import { NextResponse } from "next/server";
import { AppError, assert, failure } from "./errors";
import { receiveCallback } from "./payments";
import { readBody, siteUrl } from "./security";

export function paymentReturn(reference: string) {
  const path = /^a6e17a017[a-f0-9]{55}$/.test(reference) ? `/hq/points/payment/${reference}` : "/hq/points";
  const url = new URL(path, siteUrl());
  return NextResponse.redirect(url, { status: 303, headers: { "Cache-Control": "no-store" } });
}

export async function paymentCallback(kind: "return" | "notification", request: Request, reference: string) {
  try {
    assert(request.headers.get("content-type")?.split(";")[0] === "application/x-www-form-urlencoded", 415, "Expected a gateway form.");
    const params = new URLSearchParams(await readBody(request, 65536));
    const permitted = ["paymentId", "merchantTransactionId", "amount", "currency", "status", "transactionStatus", "checksum"];
    const fields = Object.fromEntries(permitted.filter(key => params.has(key)).map(key => {
      const values = params.getAll(key);
      assert(values.length === 1, 400, "A gateway field was repeated.");
      return [key, values[0]];
    }));
    await receiveCallback(kind, reference, fields);
    return kind === "return" ? paymentReturn(reference) : Response.json({ received: true });
  } catch (error) {
    if (kind === "return" && error instanceof AppError && error.status === 503) return paymentReturn(reference);
    return failure(error);
  }
}
