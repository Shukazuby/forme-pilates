"use client";

import { useState, type FormEvent } from "react";
import { classes, instructors, naira } from "./content";

const lagos = "Africa/Lagos";
const dayLabel = new Intl.DateTimeFormat("en-NG", { weekday: "short", day: "numeric", month: "short", timeZone: lagos });
const fullLabel = new Intl.DateTimeFormat("en-NG", { dateStyle: "full", timeZone: lagos });
const weekdayTimes = ["07:00", "12:30", "18:00"];
const weekendTimes = ["08:00", "12:30", "16:30"];
const coaches = [0, 1, 2, 2, 3, 0];
const timetable = [[0, 4, 2], [3, 5, 1], [4, 2, 0], [1, 3, 5], [0, 4, 2], [1, 5, 3], [4, 0, 2]];
const storageKey = "forme-demo-reservation";

function lagosToday() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: lagos, year: "numeric", month: "numeric", day: "numeric" })
    .formatToParts(new Date());
  const get = (name: string) => Number(parts.find(part => part.type === name)?.value);
  return Date.UTC(get("year"), get("month") - 1, get("day"));
}

export function Booking({ initialClass }: { initialClass: number }) {
  const [today] = useState(lagosToday);
  const [week, setWeek] = useState(0);
  const [day, setDay] = useState(0);
  const [filter, setFilter] = useState(initialClass);
  const [slot, setSlot] = useState<number | null>(null);
  const [guest, setGuest] = useState({ name: "", email: "" });
  const [stage, setStage] = useState<"choose" | "review" | "saved">("choose");
  const dates = Array.from({ length: 7 }, (_, i) => new Date(today + (week * 7 + i) * 86400000));
  const date = dates[day];
  const weekday = date.getUTCDay();
  const times = weekday === 0 || weekday === 6 ? weekendTimes : weekdayTimes;
  const timeNow = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: lagos,
  }).format(new Date());
  const sessions = timetable[(weekday + 6) % 7];
  const isAvailable = (index: number) => date.getTime() !== today || times[index] > timeNow;
  const course = slot === null ? null : classes[sessions[slot]];
  const coach = slot === null ? null : instructors[coaches[sessions[slot]]];
  const [stored, setStored] = useState(true);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (course) setStage("review");
  }

  function save() {
    if (!course || slot === null) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ className: course.name, date: fullLabel.format(date), time: times[slot] }));
    } catch {
      setStored(false);
    }
    setStage("saved");
  }

  return <>
    <p className="eyebrow">Lagos time · WAT</p>
    <h2 id="dialog-title">{stage === "saved" ? "You’re all set." : stage === "review" ? "Review your visit" : "Book a class"}</h2>
    <p className="form-note">Demonstration booking for a fictional studio.</p>
    {stage === "choose" ? <>
      <label>Filter by class<select value={filter} onChange={event => { setFilter(Number(event.target.value)); setSlot(null); }}>
        <option value={-1}>All classes</option>
        {classes.map((item, index) => <option key={item.name} value={index}>{item.name}</option>)}
      </select></label>
      <div className="week-controls">
        <button type="button" disabled={week === 0} onClick={() => { setWeek(week - 1); setSlot(null); }}>Previous week</button>
        <button type="button" onClick={() => { setWeek(week + 1); setSlot(null); }}>Next week</button>
      </div>
      <div className="dates" aria-label="Select a date">
        {dates.map((item, index) => <button key={item.toISOString()} aria-pressed={index === day} onClick={() => { setDay(index); setSlot(null); }}>{dayLabel.format(item)}</button>)}
      </div>
      <div className="sessions" aria-label="Available sessions">
        {sessions.map((classIndex, index) => {
          if (!isAvailable(index) || (filter !== -1 && filter !== classIndex)) return null;
          const item = classes[classIndex];
          const teacher = instructors[coaches[classIndex]];
          return <button key={index} aria-pressed={slot === index} onClick={() => setSlot(index)}>
            <span>{times[index]} · {item.name}<small>{teacher.name} · {teacher.pronoun}</small></span>
            <span>{naira(item.price)}</span>
          </button>;
        })}
        {!sessions.some((item, index) => isAvailable(index) && (filter === -1 || item === filter)) && <p role="status">There are no matching sessions left on this date. Try another day.</p>}
      </div>
      {course && <form onSubmit={review}>
        <details><summary>About {coach?.name}</summary><p>{coach?.bio}</p></details>
        <label>Your name<input autoComplete="name" required value={guest.name} onChange={event => setGuest({ ...guest, name: event.target.value })} /></label>
        <label>Email address<input autoComplete="email" type="email" required value={guest.email} onChange={event => setGuest({ ...guest, email: event.target.value })} /></label>
        <button className="button dark" type="submit">Review reservation</button>
      </form>}
    </> : <>
      <div className="receipt" role={stage === "saved" ? "status" : undefined}>
        <h3>{course?.name}</h3>
        <p>{fullLabel.format(date)} · {slot !== null && times[slot]} WAT<br />With {coach?.name} · {course?.time} minutes</p>
        <p>{guest.name}<br />{guest.email}</p>
        <strong>{course && naira(course.price)}</strong>
      </div>
      {stage === "review" ? <div className="actions">
        <button className="button dark" onClick={save}>Confirm demo reservation</button>
        <button className="text-button" onClick={() => setStage("choose")}>Edit reservation</button>
      </div> : <p>{stored ? "Your demo session has been saved on this device." : "Your demo session is confirmed for this visit."}</p>}
    </>}
  </>;
}
