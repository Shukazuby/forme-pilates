"use client";

import { useState } from "react";
import { classes, instructors, naira } from "./content";

import { lagos, lagosToday, timetable, weekdayTimes, weekendTimes } from "./schedule";
import { maxBookingSessions, type BookingSelection } from "./checkout-details";
import { PaymentButton } from "./payment-button";

const dayLabel = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: lagos });
const fullLabel = new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeZone: lagos });
const coaches = [0, 1, 2, 2, 3, 0];

export function Booking({ initialClass }: { initialClass: number }) {
  const [today] = useState(lagosToday);
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState(initialClass);
  const [selected, setSelected] = useState<BookingSelection[]>([]);
  const [stage, setStage] = useState<"choose" | "review">("choose");
  const dates = Array.from({ length: 7 }, (_, i) => new Date(today + (week * 7 + i) * 86400000));
  const date = dates[day];
  const dateKey = date.toISOString().slice(0, 10);
  const weekday = date.getUTCDay();
  const times = weekday === 0 || weekday === 6 ? weekendTimes : weekdayTimes;
  const timeNow = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: lagos,
  }).format(new Date());
  const sessions = timetable[(weekday + 6) % 7];
  const isAvailable = (index: number) => date.getTime() !== today || times[index] > timeNow;
  const selection = selected.map(session => {
    const day = new Date(session.date).getUTCDay();
    const classIndex = timetable[(day + 6) % 7][session.slot];
    const time = (day === 0 || day === 6 ? weekendTimes : weekdayTimes)[session.slot];
    return { ...session, time, course: classes[classIndex], coach: instructors[coaches[classIndex]] };
  });
  const total = selection.reduce((sum, session) => sum + session.course.price, 0);

  function toggleSession(date: string, slot: number) {
    setSelected(current => {
      const exists = current.some(item => item.date === date && item.slot === slot);
      if (exists) return current.filter(item => item.date !== date || item.slot !== slot);
      if (current.length >= maxBookingSessions) return current;
      return [...current, { date, slot }].sort((a, b) => a.date.localeCompare(b.date) || a.slot - b.slot);
    });
  }

  return <>
    <p className="eyebrow">Lagos time · WAT</p>
    <h2 id="dialog-title">{stage === "review" ? "Review your classes" : "Book classes"}</h2>
    {stage === "choose" ? <>
      <label>Filter by class<select value={filter} onChange={event => setFilter(Number(event.target.value))}>
        <option value={-1}>All classes</option>
        {classes.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
      </select></label>
      <div className="week-controls">
        <button type="button" disabled={week === 0} onClick={() => setWeek(week - 1)}>Previous week</button>
        <button type="button" onClick={() => setWeek(week + 1)}>Next week</button>
      </div>
      <div className="dates" aria-label="Select a date">
        {dates.map((item, index) => <button key={item.toISOString()} aria-pressed={index === day} onClick={() => setDay(index)}>
          {dayLabel.format(item)}{selected.some(session => session.date === item.toISOString().slice(0, 10)) && " •"}
        </button>)}
      </div>
      <div className="sessions" aria-label="Available sessions">
        {sessions.map((classIndex, index) => {
          if (!isAvailable(index) || (filter !== -1 && filter !== classIndex)) return null;
          const item = classes[classIndex];
          const teacher = instructors[coaches[classIndex]];
          const picked = selected.some(session => session.date === dateKey && session.slot === index);
          return <button type="button" key={index} aria-pressed={picked}
            disabled={!picked && selected.length >= maxBookingSessions} onClick={() => toggleSession(dateKey, index)}>
            <span>{times[index]} · {item.name}<small>{teacher.name} · {teacher.pronoun}</small></span>
            <span>{naira(item.price)}</span>
          </button>;
        })}
        {!sessions.some((item, index) => isAvailable(index) && (filter === -1 || item === filter)) && <p role="status">There are no matching sessions left on this date. Try another day.</p>}
      </div>
    </> : null}
    {selection.length > 0 && <div className="receipt">
      <h3>{selection.length} {selection.length === 1 ? "class" : "classes"} selected</h3>
      <ul className="booking-selection">
        {selection.map(session => <li key={`${session.date}-${session.slot}`}>
          <strong>{session.course.name}</strong>
          <p>{fullLabel.format(new Date(session.date))} · {session.time} WAT · {naira(session.course.price)}</p>
          {stage === "choose" ? <button className="text-button" type="button"
            aria-label={`Remove ${session.course.name} on ${session.date} at ${session.time}`}
            onClick={() => toggleSession(session.date, session.slot)}>Remove</button>
            : <details><summary>With {session.coach.name} · {session.course.time} minutes</summary><p>{session.coach.bio}</p></details>}
        </li>)}
      </ul>
      <strong>Total {naira(total)}</strong>
    </div>}
    {stage === "review" ? <div className="actions">
      <PaymentButton order={{ kind: "booking", sessions: selected }} />
      <button className="text-button" type="button" onClick={() => setStage("choose")}>Edit selection</button>
    </div> : <>
      {selected.length === maxBookingSessions && <p role="status">You can book up to {maxBookingSessions} classes per payment.</p>}
      <button className="button dark" type="button" disabled={!selected.length} onClick={() => setStage("review")}>
        Review selection
      </button>
    </>}
  </>;
}
