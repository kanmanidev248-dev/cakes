import { json, route } from "../../../lib/server/api";
import { razorpayEnabled, razorpayKeyId } from "../../../lib/server/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Which payment methods the checkout can take right now. Both are always
// listed, in the old site's order; Razorpay can be chosen once its keys are set.
export const GET = route(async () =>
  json({
    paymentMethods: ["cod", ...(razorpayEnabled() ? ["razorpay"] : [])],
    razorpayReady: razorpayEnabled(),
    razorpayKeyId: razorpayEnabled() ? razorpayKeyId() : null,
  })
);
