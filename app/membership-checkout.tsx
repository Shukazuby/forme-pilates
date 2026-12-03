"use client";

import { useState, type FormEvent } from "react";
import { memberships, naira } from "./content";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const storageKey = "forme-demo-membership";

export function MembershipCheckout({ initialPlan }: { initialPlan: number }) {
  const [plan, setPlan] = useState(initialPlan);
  const [days, setDays] = useState<string[]>([]);
  const [guest, setGuest] = useState({ name: "", email: "" });
  const [stage, setStage] = useState<"details" | "review" | "confirmed">("details");
  const [stored, setStored] = useState(false);
  const [dayError, setDayError] = useState(false);
  const [name, amount, detail] = memberships[plan];
  const preferredDays = weekdays.filter(day => days.includes(day));
  const total = naira(amount);

  function toggleDay(day: string) {
    setDays(current => current.includes(day) ? current.filter(item => item !== day) : [...current, day]);
    setDayError(false);
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!days.length) {
      setDayError(true);
      document.getElementById("membership-day-0")?.focus();
      return;
    }
    setStage("review");
  }

  function confirm() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ plan: name, preferredDays, amount, currency: "NGN" }));
      setStored(true);
    } catch {
      setStored(false);
    }
    setStage("confirmed");
  }

  return <>
    <p className="eyebrow">FORMÉ memberships · Demo checkout</p>
    <h2 id="dialog-title">{stage === "details" ? "Make it a ritual." : stage === "review" ? "Review your membership" : "Membership confirmed."}</h2>
    {stage === "details" ? <form onSubmit={review}>
      <label>Membership plan
        <select value={plan} onChange={event => setPlan(Number(event.target.value))}>
          {memberships.map(([planName, price], index) => <option value={index} key={planName}>{planName} · {naira(price)}</option>)}
        </select>
      </label>
      <p className="form-note">{detail}.</p>
      <fieldset className="membership-days" aria-describedby={dayError ? "membership-day-help membership-day-error" : "membership-day-help"}>
        <legend>Preferred days</legend>
        <p className="form-note" id="membership-day-help">Choose the days that usually suit you. Reserve individual sessions through the class schedule.</p>
        <div>
          {weekdays.map((day, index) => <label className="membership-day" key={day}>
            <input id={`membership-day-${index}`} type="checkbox" checked={days.includes(day)} onChange={() => toggleDay(day)} />
            <span>{day}</span>
          </label>)}
        </div>
        {dayError && <p className="form-note" id="membership-day-error" role="alert">Choose at least one preferred day.</p>}
      </fieldset>
      <label>Your name<input autoComplete="name" required value={guest.name} onChange={event => setGuest({ ...guest, name: event.target.value })} /></label>
      <label>Email address<input autoComplete="email" type="email" required value={guest.email} onChange={event => setGuest({ ...guest, email: event.target.value })} /></label>
      <div className="checkout-total"><span>Demo total</span><strong>{total}</strong></div>
      <button className="button dark" type="submit">Review checkout</button>
    </form> : <>
      <div className="receipt" role={stage === "confirmed" ? "status" : undefined}>
        {stage === "confirmed" && <p>{stored ? "Your demo membership and preferred days were saved on this device." : "Your demo membership is confirmed for this visit."}</p>}
        <h3>{name}</h3>
        <p><strong>Preferred days</strong><br />{preferredDays.join(", ")}</p>
        <p>{guest.name}<br />{guest.email}</p>
        <div className="checkout-total"><span>Demo total</span><strong>{total}</strong></div>
      </div>
      <p className="form-note">{stage === "review" ? "This is a demo. No payment will be collected." : "No payment was collected."}</p>
      {stage === "review" && <div className="actions">
        <button className="button dark" onClick={confirm}>Confirm demo checkout</button>
        <button className="text-button" onClick={() => setStage("details")}>Edit details</button>
      </div>}
    </>}
  </>;
}
