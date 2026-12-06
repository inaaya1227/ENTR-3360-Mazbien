const BLOCKED = {
  sessions: "You can book sessions only after a consultant approves this assessment.",
  deposit: "You can pay a deposit only after a consultant approves this assessment.",
  bookingEmail: "You can email a booking confirmation only after a consultant approves this assessment.",
};

export function approvalBlock(status, kind) {
  if (status === "approved") return null;
  return { status: 409, error: BLOCKED[kind] };
}
