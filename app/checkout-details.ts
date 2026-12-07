export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const maxBookingSessions = 20;
export type BookingSelection = { date: string; slot: number };

export type CheckoutOrder =
  | { kind: "membership"; plan: number; preferredDays: string[] }
  | { kind: "booking"; sessions: BookingSelection[] };
