import { NextResponse } from "next/server";
import { HttpError } from "./auth";
import { StoreUnavailableError } from "./store";

export function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

// Wraps an API route: known errors become clear JSON messages, anything
// else is logged and answered with a generic message.
export function route(handler) {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      if (err instanceof StoreUnavailableError) return json({ error: err.message }, 503);
      console.error("[api]", err);
      return json({ error: "Something went wrong. Please try again, or call us." }, 500);
    }
  };
}
