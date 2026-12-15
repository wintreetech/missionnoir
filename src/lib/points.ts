export const pointsPurchasePolicyVersion = "2026-12-14";

export function pointsOrderLabel(label: string) {
  return label === "Mission credit top-up" || label === "Mission Points top-up" ? "Mission Noir Points" : label;
}

export function pointsLedgerReason(reason: string) {
  const prefix = "Verified hosted payment · ";
  return reason.startsWith(prefix) ? prefix + pointsOrderLabel(reason.slice(prefix.length)) : reason;
}
