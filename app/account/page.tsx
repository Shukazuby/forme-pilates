import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccountSignOut } from "../account-sign-out";
import { currentUser } from "../auth";
import { payments, type BookedSession, type Payment } from "../payment/records";
import { Photo } from "../photo";
import { lagos } from "../schedule";
import { AccountSignIn } from "./sign-in";
import styles from "./account.module.css";

export const metadata: Metadata = {
  title: "My account | FORMÉ Pilates",
  robots: { index: false, follow: false },
};

const classDate = new Intl.DateTimeFormat("en-NG", {
  weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: lagos,
});
const day = new Intl.DateTimeFormat("en-NG", { day: "numeric", timeZone: lagos });
const month = new Intl.DateTimeFormat("en-NG", { month: "short", timeZone: lagos });
const paymentAmount = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

function bookedSessions(order: Payment["order"]): BookedSession[] {
  if (order.sessions?.length) return order.sessions;
  if (order.kind === "booking" && order.date && order.time_wat) {
    return [{ item: order.item, date: order.date, time_wat: order.time_wat }];
  }
  return [];
}

function upcomingSessions(orders: Payment[], now = Date.now()) {
  return orders.flatMap(payment => bookedSessions(payment.order).map(session => ({
    ...session,
    key: `${payment._id}-${session.date}-${session.time_wat}`,
    startsAt: Date.parse(`${session.date}T${session.time_wat}:00+01:00`),
    sandbox: payment.sandbox,
  }))).filter(session => session.startsAt > now).sort((a, b) => a.startsAt - b.startsAt);
}

function PaymentHistory({ orders }: { orders: Payment[] }) {
  return <section id="history" className={styles.section} aria-labelledby="history-title">
    <h2 id="history-title">Booking history</h2>
    <p className={styles.sectionNote}>Confirmed class bookings and membership payments</p>
    {orders.length ? <ul className={styles.history}>
      {orders.map(({ _id, order, amount, sandbox, verifiedAt }) => {
        const sessions = bookedSessions(order);
        return <li key={_id}>
          <details>
            <summary>
              <span className={styles.orderName}>
                <strong>{order.item}</strong>
                <span>{verifiedAt ? `Confirmed ${classDate.format(verifiedAt)}` : "Confirmed"}</span>
              </span>
              <strong className={styles.amount}>{sandbox ? "No charge" : paymentAmount.format(Number(amount))}</strong>
            </summary>
            <div className={styles.orderDetails}>
              {sessions.length ? <ul>
                {sessions.map(session => <li key={`${session.date}-${session.time_wat}`}>
                  {session.item} · {classDate.format(new Date(session.date))} · {session.time_wat} WAT
                </li>)}
              </ul> : order.preferred_days ? <p>Preferred days · {order.preferred_days}</p> : <p>Checkout complete</p>}
            </div>
          </details>
        </li>;
      })}
    </ul> : <div className={styles.empty}><p>No confirmed payments yet.</p></div>}
  </section>;
}

async function AccountDashboard() {
  await connection();
  let user;
  let orders: Payment[] = [];
  try {
    user = await currentUser();
    if (user) {
      orders = await payments().find({ userId: user._id, status: "succeeded" })
        .sort({ verifiedAt: -1, _id: -1 }).toArray();
    }
  } catch {
    return <div className={styles.status}>
      <h1>My account</h1>
      <p role="alert">Your account is temporarily unavailable. Reload to try again.</p>
    </div>;
  }

  if (!user) return <section className={styles.signIn}>
    <div className={styles.signInPhoto}><Photo asset="hero-mobile" alt="" sizes="(max-width: 720px) 100vw, 48vw" /></div>
    <div className={styles.signInBody}>
      <h1>My account</h1>
      <AccountSignIn />
    </div>
  </section>;

  const upcoming = upcomingSessions(orders);

  return <>
    <section className={styles.hero} aria-labelledby="account-heading">
      <div className={styles.heroPhoto}><Photo asset="hero" alt="" sizes="(max-width: 720px) 100vw, 50vw" /></div>
      <div className={styles.welcome}>
        <p className={styles.eyebrow}>My account</p>
        <h1 id="account-heading">Welcome, {user.name.trim().split(/\s+/)[0]}.</h1>
        <Link className="button light" href="/#classes">Book a class <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <nav aria-label="Account navigation" className={styles.shortcuts}>
          <a href="#upcoming">Upcoming classes <span aria-hidden="true">↓</span></a>
          <a href="#history">Booking history <span aria-hidden="true">↓</span></a>
        </nav>
        <section className={styles.profile} aria-labelledby="profile-title">
          <h2 id="profile-title">Your profile</h2>
          <strong>{user.name}</strong>
          <p>{user.email}</p>
          <AccountSignOut />
        </section>
      </aside>
      <div className={styles.mainColumn}>
        <section id="upcoming" className={styles.section} aria-labelledby="upcoming-title">
          <h2 id="upcoming-title">Upcoming classes</h2>
          {upcoming.length ? <ul className={styles.upcoming}>
            {upcoming.map(session => <li key={session.key}>
              <time dateTime={`${session.date}T${session.time_wat}:00+01:00`} className={styles.date}>
                <span aria-hidden="true">{month.format(session.startsAt)}</span>
                <strong aria-hidden="true">{day.format(session.startsAt)}</strong>
                <span className={styles.srOnly}>{classDate.format(session.startsAt)}</span>
              </time>
              <div>
                <h3>{session.item}</h3>
                <p>{session.time_wat} WAT{session.sandbox && " · No charge"}</p>
              </div>
            </li>)}
          </ul> : <div className={styles.empty}>
            <p>You have no upcoming classes.</p>
            <Link href="/#classes" className="underlink">Explore the schedule</Link>
          </div>}
        </section>
        <PaymentHistory orders={orders} />
      </div>
    </div>
  </>;
}

export default function AccountPage() {
  return <main className={styles.page}>
    <header className={styles.header}>
      <Link className="wordmark" href="/" aria-label="FORMÉ Pilates home">FORMÉ<span>PILATES</span></Link>
      <Link className={styles.studioLink} href="/">Back to the studio <span aria-hidden="true">↗</span></Link>
    </header>
    <div className={styles.content}>
      <Suspense fallback={<div className={styles.status}><h1>My account</h1><p role="status">Loading your account…</p></div>}>
        <AccountDashboard />
      </Suspense>
    </div>
  </main>;
}
