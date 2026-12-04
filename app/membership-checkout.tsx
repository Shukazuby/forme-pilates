"use client";

import { useState, type FormEvent } from "react";
import { memberships, naira } from "./content";

import { weekdays } from "./checkout-details";
import { PaymentButton } from "./payment-button";

export function MembershipCheckout({ initialPlan }: { initialPlan: number }) {
  const [plan, setPlan] = useState(initialPlan);
  const [days, setDays] = useState<string[]>([]);
  const [stage, setStage] = useState<"details" | "review">("details");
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

  return <>
    <p className="eyebrow">FORMÉ memberships</p>
    <h2 id="dialog-title">{stage === "details" ? "Make it a ritual." : "Review your membership"}</h2>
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
      <div className="checkout-total"><span>Total</span><strong>{total}</strong></div>
      <button className="button dark" type="submit">Review checkout</button>
    </form> : <>
      <div className="receipt">
        <h3>{name}</h3>
        <p><strong>Preferred days</strong><br />{preferredDays.join(", ")}</p>
        <div className="checkout-total"><span>Total</span><strong>{total}</strong></div>
      </div>
      <div className="actions">
        <PaymentButton order={{ kind: "membership", plan, preferredDays }} />
        <button className="text-button" onClick={() => setStage("details")}>Edit details</button>
      </div>
    </>}
  </>;
}
