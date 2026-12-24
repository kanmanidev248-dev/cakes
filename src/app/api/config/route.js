import { json, route } from "../../../lib/server/api";
import { razorpayEnabled, razorpayKeyId } from "../../../lib/server/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Which payment methods the checkout can offer right now
export const GET = route(async () =>
  json({
    paymentMethods: ["cod", ...(razorpayEnabled() ? ["razorpay"] : [])],
    razorpayKeyId: razorpayEnabled() ? razorpayKeyId() : null,
  })
);
