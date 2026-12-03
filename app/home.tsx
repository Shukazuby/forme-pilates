"use client";

import { useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { Booking } from "./booking";
import { MembershipCheckout } from "./membership-checkout";
import { classes, instructors, memberships, naira, principles, products, studio } from "./content";
import { HeroPhoto, Photo } from "./photo";

const nav = [["The Studio", "studio"], ["Classes", "classes"], ["Memberships", "memberships"], ["Visit", "visit"]];
const pad = (index: number) => String(index + 1).padStart(2, "0");

type Overlay = { kind: "booking" | "product" | "membership"; index: number } | { kind: "contact" | "instagram" };

function Modal({ children, close }: { children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const focus = document.activeElement;
    dialog?.showModal();
    document.body.classList.add("modal-open");
    return () => {
      dialog?.close();
      document.body.classList.remove("modal-open");
      if (focus instanceof HTMLElement) focus.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={ref} onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }} aria-labelledby="dialog-title">
    <div className="drawer">
      <button className="close" aria-label="Close panel" onClick={close}>×</button>
      {children}
    </div>
  </dialog>;
}

function Movement() {
  const area = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const element = area.current;
    if (!element) return;
    let frame = 0;
    function update() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const travel = Math.max(rect.height - window.innerHeight, 1);
        const progress = Math.max(0, Math.min(0.9999, -rect.top / travel));
        element.style.setProperty("--progress", String(progress));
        setActive(Math.floor(progress * principles.length));
      });
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function seek(index: number) {
    const element = area.current;
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const travel = element.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + travel * (index === 0 ? 0 : (index + 0.08) / principles.length), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  return <section className="movement" ref={area} id="movement" aria-labelledby="movement-title">
    <div className="movement-pin">
      <div className="movement-images" aria-hidden="true">
        {principles.map((item, index) => <div className={index === active ? "movement-image active" : "movement-image"} key={item.name}>
          <Photo asset={`movement-${index + 1}`} alt="" sizes="100vw" />
        </div>)}
      </div>
      <div className="movement-content">
        <h2 className="eyebrow" id="movement-title">The Art of Movement</h2>
        <div key={active} className="reveal movement-title"><span>{pad(active)} / 04</span><p>{principles[active].name}<em>.</em></p><div>{principles[active].copy}</div></div>
        <div className="movement-tabs">
          {principles.map((item, index) => <button key={item.name} aria-pressed={active === index} onClick={() => seek(index)}>{item.name}</button>)}
        </div>
      </div>
    </div>
  </section>;
}

function Finder({ book }: { book: (index: number) => void }) {
  const [result, setResult] = useState<number | null>(null);
  function recommend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const goal = data.get("goal");
    const intensity = data.get("intensity");
    const experience = data.get("experience");
    if (goal === "personal") setResult(5);
    else if (intensity === "gentle" || goal === "mobility") setResult(3);
    else if (experience === "first") setResult(4);
    else if (goal === "flow") setResult(2);
    else if (intensity === "strong" && experience === "regular") setResult(1);
    else setResult(0);
  }
  return <section className="finder wrap" id="finder">
    <div>
      <p className="eyebrow">A class for how you feel today</p>
      <h2>Find your <em>movement.</em></h2>
      <form onSubmit={recommend}>
        <label>Your goal<select name="goal"><option value="strength">Build strength</option><option value="mobility">Move with more ease</option><option value="flow">Find a steadier rhythm</option><option value="personal">Get individual guidance</option></select></label>
        <label>Your experience<select name="experience"><option value="first">Brand new</option><option value="some">A few classes</option><option value="regular">I practise regularly</option></select></label>
        <label>Your intensity<select name="intensity"><option value="steady">Steady</option><option value="gentle">Gentle</option><option value="strong">Challenging</option></select></label>
        <button className="button dark">Find my class</button>
      </form>
    </div>
    <div className="finder-result" aria-live="polite">
      <div className="photo finder-photo"><Photo asset={result === null ? "movement-4" : classes[result].image} alt={result === null ? "A quiet moment in the studio" : classes[result].alt} /></div>
      {result !== null && <div className="finder-card reveal" key={result}>
        <span className="eyebrow">Your match</span>
        <h3>{classes[result].name}</h3><p>{classes[result].summary}</p>
        <button className="text-button" onClick={() => book(result)}>View sessions</button>
      </div>}
    </div>
  </section>;
}

function LocalForm({ contact = false }: { contact?: boolean }) {
  const [status, setStatus] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (contact) {
      setStatus("Demo enquiry received. Your message stayed on this page.");
    } else {
      try {
        localStorage.setItem("forme-demo-newsletter", String(data.get("email")));
        setStatus("You’re on the demo list for this device.");
      } catch {
        setStatus("This browser has disabled local storage.");
      }
    }
    event.currentTarget.reset();
  }
  return <form className={contact ? "" : "newsletter-form"} onSubmit={submit}>
    {contact && <label>Name<input required autoComplete="name" name="name" /></label>}
    <label>Email address<input type="email" name="email" autoComplete="email" placeholder="you@example.com" required /></label>
    {contact && <label>Message<textarea required name="message" rows={4} /></label>}
    <button className={contact ? "button dark" : "button light"}>{contact ? "Submit demo enquiry" : "Join the list"}</button>
    <p className="form-note" role="status">{status}</p>
  </form>;
}

export function Home() {
  const [classIndex, setClassIndex] = useState(0);
  const [studioIndex, setStudioIndex] = useState(0);
  const [coachIndex, setCoachIndex] = useState(0);
  const [menu, setMenu] = useState(false);
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const touchStart = useRef(0);
  const productTrack = useRef<HTMLDivElement>(null);

  function browseProducts(direction: number) {
    const track = productTrack.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + 16) });
  }

  const course = classes[classIndex];
  const coach = instructors[coachIndex];
  const book = (index = -1) => { setMenu(false); setOverlay({ kind: "booking", index }); };

  function perspective(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${((event.clientX - rect.left) / rect.width - .5) * 14}px`);
    event.currentTarget.style.setProperty("--y", `${((event.clientY - rect.top) / rect.height - .5) * 10}px`);
  }

  const product = overlay?.kind === "product" ? products[overlay.index] : null;

  return <>
    <a className="skip-link" href="#content">Skip to content</a>
    <div className="intro" aria-hidden="true"><span>FORMÉ</span><i /></div>
    <header className="header">
      <a className="wordmark" href="#top" aria-label="FORMÉ Pilates home">FORMÉ<span>PILATES</span></a>
      <button className="mobile-menu" aria-expanded={menu} aria-controls="site-nav" onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
      <nav id="site-nav" aria-label="Main navigation" className={menu ? "open" : ""}>
        {nav.map(([name, id]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}>{name}</a>)}
      </nav>
      <button className="button light header-book" onClick={() => book()}>Book a class</button>
    </header>

    <main id="content">
      <section className="hero" id="top" onPointerMove={perspective} onPointerLeave={event => { event.currentTarget.style.removeProperty("--x"); event.currentTarget.style.removeProperty("--y"); }}>
        <div className="hero-image"><HeroPhoto /></div>
        <div className="hero-inner">
          <p className="eyebrow"><i /> Lekki Phase 1, Lagos</p>
          <h1><span>Stronger.</span><span>Softer.</span><span><em>More you.</em></span></h1>
          <p>A little stillness in the city that never slows down. Discover intentional movement at FORMÉ Pilates, Lagos.</p>
          <div className="actions"><button className="button light" onClick={() => book()}>Book your first class</button><a className="underlink" href="#studio">Explore the studio</a></div>
        </div>
        <a className="hero-caption" href="#philosophy"><span>↓</span> Find strength in softness</a>
        <span className="hero-edition">FORMÉ PILATES STUDIO<br />LEKKI, LAGOS</span>
      </section>

      <section className="philosophy wrap" id="philosophy">
        <div className="philosophy-copy">
          <p className="eyebrow">The FORMÉ philosophy</p>
          <h2>Lagos moves fast.<br /><em>You don’t have to.</em></h2>
          <p>Between the bridge, the back-to-backs and the plans that start when the day should end, it’s easy to forget how good it feels to slow down. FORMÉ is a boutique Pilates studio in Lekki for moving with care and making a little time for yourself.</p>
          <a className="underlink" href="#movement">Discover the art of movement</a>
        </div>
        <figure><div className="photo philosophy-photo"><Photo asset="cutout" alt="A Nigerian Pilates practitioner reaching overhead in a kneeling side stretch" sizes="(max-width: 760px) 85vw, 38vw" /></div><figcaption>Find strength in softness.</figcaption></figure>
      </section>

      <Movement />

      <section className="classes wrap" id="classes">
        <div className="section-heading"><div><p className="eyebrow">The FORMÉ method</p><h2>Move <em>your way.</em></h2></div><p>From your very first session to the practice you return to every week, find a class that feels right for you.</p></div>
        <div className="class-tabs" aria-label="Explore classes">
          {classes.map((item, index) => <button key={item.name} aria-pressed={classIndex === index} onClick={() => setClassIndex(index)}>{item.name}</button>)}
        </div>
        <article className="class-feature" style={{ backgroundColor: course.tone }} onTouchStart={event => { touchStart.current = event.touches[0].clientX; }} onTouchEnd={event => {
          const delta = event.changedTouches[0].clientX - touchStart.current;
          if (Math.abs(delta) > 65) setClassIndex((classIndex + (delta < 0 ? 1 : -1) + classes.length) % classes.length);
        }}>
          <div className="photo class-photo reveal" key={course.image}><Photo asset={course.image} alt={course.alt} /></div>
          <div className="class-copy reveal" key={course.name} aria-live="polite">
            <p className="eyebrow">{course.level} · {course.time} minutes</p><h3>{course.name}</h3><p>{course.summary}</p>
            <p className="class-price">{course.price === 45000 && "From "}{naira(course.price)}</p>
            <button className="button dark" onClick={() => book(classIndex)}>View class times</button>
          </div>
        </article>
      </section>

      <Finder book={book} />

      <section className="studio" id="studio">
        <div className="wrap section-heading"><div><p className="eyebrow">At home in Lekki</p><h2>Inside <em>FORMÉ.</em></h2></div><p>Timber, stone and sun. A quiet place to spend an hour in the middle of Lagos.</p></div>
        <div className="studio-stage">
          <div className="photo studio-photo reveal" key={studioIndex}><Photo asset={`studio-${studioIndex + 1}`} alt={studio[studioIndex][1]} sizes="100vw" /></div>
          <div className="studio-card" aria-live="polite"><h3>{studio[studioIndex][0]}</h3><p>{studio[studioIndex][1]}</p></div>
        </div>
        <div className="wrap studio-tabs">{studio.map(([title], index) => <button key={title} onClick={() => setStudioIndex(index)} aria-pressed={studioIndex === index}>{title}</button>)}</div>
      </section>

      <section className="instructors wrap" id="instructors">
        <p className="eyebrow">Meet your instructors</p><h2>In good <em>hands.</em></h2>
        <div className="coach-grid">
          <div className="photo coach-photo reveal" key={coachIndex}><Photo asset={`portraits-${coachIndex + 1}`} alt={`Portrait of ${coach.name}`} sizes="(max-width: 760px) 90vw, 40vw" /></div>
          <div className="coach-copy" aria-live="polite">
            <div key={coach.name} className="reveal"><p className="eyebrow">{coach.pronoun}</p><h3>{coach.name}</h3><blockquote>“{coach.quote}”</blockquote><p>{coach.bio}</p><p className="coach-classes">{coach.classes}</p></div>
            <div className="carousel-controls"><button aria-label="Previous instructor" onClick={() => setCoachIndex((coachIndex + instructors.length - 1) % instructors.length)}>‹</button><span>{pad(coachIndex)} / 04</span><button aria-label="Next instructor" onClick={() => setCoachIndex((coachIndex + 1) % instructors.length)}>›</button></div>
          </div>
        </div>
      </section>

      <section className="memberships" id="memberships"><div className="wrap">
        <div className="section-heading"><div><p className="eyebrow">Memberships & sessions</p><h2>Make it a <em>ritual.</em></h2></div><p>Start with a single class or make FORMÉ part of your week.</p></div>
        <ul>{memberships.map(([name, amount, detail], index) => <li key={name}>
          <div><h3>{name}</h3><p>{detail}</p></div>
          <div className="membership-action"><strong>{index === 4 && <small>From </small>}{naira(amount)}</strong>
            <button className="button light" aria-label={`Select ${name}`} onClick={() => setOverlay({ kind: "membership", index })}>Select plan</button>
          </div>
        </li>)}</ul>
        <button className="button light" onClick={() => book()}>Browse the weekly schedule</button>
      </div></section>

      <section className="essentials wrap" id="essentials">
        <div className="section-heading"><div><p className="eyebrow">The FORMÉ Essentials</p><h2>Made to <em>move.</em></h2></div><p>A few studio favourites to take with you when class is over.</p></div>
        <div className="product-track" ref={productTrack}>{products.map(([name, price], index) => <button className="product" onClick={() => setOverlay({ kind: "product", index })} key={name}>
          <div className="photo product-photo"><Photo asset={`products-${index + 1}`} alt={name} sizes="(max-width: 760px) 70vw, 28vw" /><span>Quick view</span></div>
          <span>{name}</span><small>{naira(price)}</small>
        </button>)}</div>
        <div className="carousel-controls"><button aria-label="Previous products" onClick={() => browseProducts(-1)}>‹</button><button aria-label="More products" onClick={() => browseProducts(1)}>›</button></div>
      </section>

      <section className="journal" id="journal">
        <div className="wrap section-heading"><div><p className="eyebrow">The studio journal</p><h2>A slower <em>look.</em></h2></div></div>
        <div className="journal-grid">
          <div className="photo"><Photo asset="movement-1" alt="A moment of stillness in the reformer room" sizes="50vw" /></div>
          <div className="photo"><Photo asset="studio-2" alt="Sunlight over the studio reception desk" sizes="45vw" /></div>
          <div className="photo"><Photo asset="products-4" alt="FORMÉ canvas studio tote" sizes="33vw" /></div>
        </div>
      </section>

      <section className="visit wrap" id="visit">
        <div><p className="eyebrow">Your first visit</p><h2>See you in <em>Lekki.</em></h2><address>Lekki Phase 1, Lagos, Nigeria<br />hello@forme-pilates.example</address><p>Monday–Friday · 07:00–20:00 WAT<br />Saturday–Sunday · 07:00–18:00 WAT</p><p className="form-note">Fictional studio and contact details.</p>
          <div className="actions"><button className="button dark" onClick={() => setOverlay({ kind: "contact" })}>WhatsApp enquiry</button><button className="text-button" onClick={() => setOverlay({ kind: "instagram" })}>Instagram</button></div>
        </div>
        <div className="faq"><h3>Before you arrive</h3>
          <details><summary>I’ve never done Pilates. Where do I start?</summary><p>Book The Foundation for a slower introduction to the reformer, basic positions and studio cues.</p></details>
          <details><summary>What should I bring?</summary><p>Wear comfortable activewear and bring water and grip socks. A pair is available at the studio if you forget yours.</p></details>
          <details><summary>When should I arrive?</summary><p>Come 10 minutes early to check in, use the locker room and let your instructor know about any movement preferences.</p></details>
          <details><summary>What is the studio etiquette?</summary><p>Silence your phone, give your neighbours room and wipe down your equipment after class. Ask before taking photos.</p></details>
          <details><summary>Is there parking?</summary><p>For this studio concept, a small on-site drop-off area is planned. Allow a little extra time for Lekki traffic.</p></details>
        </div>
      </section>
    </main>
    <footer className="footer">
      <div className="wrap"><div className="footer-top"><div><p className="eyebrow">The FORMÉ letter</p><h2>Studio notes.</h2><p>Class news, studio rituals and a little room to breathe.</p></div><LocalForm /></div>
      <div className="footer-brand"><a href="#top" aria-label="FORMÉ Pilates, back to top">FORMÉ</a><span>PILATES<br />LEKKI, LAGOS</span></div>
      <div className="footer-bottom"><span>© FORMÉ Pilates · Fictional studio concept</span><a href="#top">Back to top</a></div></div>
    </footer>
    <button className="button dark mobile-book" onClick={() => book()}>Book a class</button>
    {overlay && <Modal close={() => setOverlay(null)}>
      {overlay.kind === "booking" && <Booking initialClass={overlay.index} />}
      {overlay.kind === "membership" && <MembershipCheckout initialPlan={overlay.index} />}
      {overlay.kind === "product" && product && <>
        <div className="photo drawer-product"><Photo asset={`products-${overlay.index + 1}`} alt={product[0]} sizes="480px" /></div>
        <p className="eyebrow">FORMÉ Essentials</p><h2 id="dialog-title">{product[0]}</h2><p>{product[2]}</p><p className="class-price">{naira(product[1])}</p><p className="form-note">Fictional studio collection.</p>
      </>}
      {overlay.kind === "contact" && <><p className="eyebrow">Contact the studio</p><h2 id="dialog-title">WhatsApp enquiry</h2><p>Try the studio enquiry form below. This fictional studio has a demo inbox.</p><LocalForm contact /></>}
      {overlay.kind === "instagram" && <><p className="eyebrow">From the studio</p><h2 id="dialog-title">FORMÉ on Instagram</h2><p>Browse the campaign photography in our studio journal.</p><a className="button dark" href="#journal" onClick={() => setOverlay(null)}>Open studio journal</a></>}
    </Modal>}
  </>;
}
