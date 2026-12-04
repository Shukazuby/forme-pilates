export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export type CheckoutOrder =
  | { kind: "membership"; plan: number; preferredDays: string[] }
  | { kind: "booking"; date: string; slot: number };
