import mongoose from "mongoose";
import { gatewayConfig, gatewayVerificationReady } from "@/lib/payments/transactworld/config";
import { database } from "@/server/db";
import { PaymentOrder } from "@/server/models";
import { reconcilePayment } from "@/server/payments";

async function main() {
  const config = gatewayConfig();
  if (!gatewayVerificationReady(config)) throw new Error("Payment gateway verification settings are incomplete.");
  await database();
  const orders = await PaymentOrder.find({
    environment: config.environment, gatewayOrigin: { $in: [null, config.apiOrigin] }, paymentId: { $type: "string" },
    createdAt: { $gt: new Date(Date.now() - 90 * 24 * 60 * 60_000) },
    $or: [{ lastCheckedAt: { $exists: false } }, { lastCheckedAt: { $lt: new Date(Date.now() - 60_000) } }],
  }).sort({ lastCheckedAt: 1, createdAt: 1 }).limit(100);
  let errors = 0;
  for (const order of orders) {
    await PaymentOrder.updateOne({ _id: order._id }, { $set: { lastCheckedAt: new Date() } });
    await reconcilePayment(order).catch(() => { errors += 1; console.error("Reconciliation needs retry", order.reference); });
  }
  console.info(`Checked ${orders.length} payment orders. ${errors} need another attempt.`);
  if (errors) process.exitCode = 1;
}

main().catch(error => { console.error(error instanceof Error ? error.message : "Reconciliation failed."); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
