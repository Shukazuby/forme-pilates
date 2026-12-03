export const classes = [
  { name: "The Reformer", summary: "Precision, resistance and a little room to surprise yourself. Work through controlled, full-body sequences on a spring-loaded reformer.", time: 50, level: "All levels", price: 30000, image: "movement-3", alt: "A Pilates practitioner in a controlled reformer lunge", tone: "#c7c9b5" },
  { name: "The Sculpt", summary: "A dynamic Pilates-inspired strength session with steady tempo, small props and plenty of time under tension.", time: 50, level: "Intermediate", price: 30000, image: "class-sculpt", alt: "A Nigerian woman doing a shallow squat with dumbbells", tone: "#dec5b8" },
  { name: "The Flow", summary: "A mat-based sequence that links breath, balance and movement in one continuous rhythm.", time: 45, level: "All levels", price: 25000, image: "class-flow", alt: "A Pilates practitioner in a seated mermaid stretch on a mat", tone: "#d5c5ae" },
  { name: "The Reset", summary: "Gentle mobility and unhurried stretches for the days you want to take things a little easier.", time: 45, level: "Gentle", price: 25000, image: "class-reset", alt: "A practitioner easing into a gentle stretch on a mat", tone: "#e0cec5" },
  { name: "The Foundation", summary: "Get to know the equipment, find your alignment and practise the essentials with time to ask questions.", time: 50, level: "Beginner", price: 25000, image: "studio-1", alt: "Timber reformers in the sunlit FORMÉ studio", tone: "#d8d2bb" },
  { name: "Private FORMÉ", summary: "A one-on-one session paced around your experience, preferences and movement goals.", time: 55, level: "Personalised", price: 45000, image: "hero", alt: "A woman practising on a timber reformer in the Lekki studio", tone: "#cdb9a7" },
];

export const instructors = [
  { name: "Amara Okafor", pronoun: "Lead instructor · Reformer", quote: "Give every movement a reason, and every breath some room.", bio: "Amara built FORMÉ around the quieter side of strength. Her reformer sessions use precise cues and a steady pace to make new movements feel familiar.", classes: "The Reformer · The Foundation · Private FORMÉ" },
  { name: "Tomi Adeyemi", pronoun: "Instructor · Strength", quote: "Small movements can ask quite a lot of you.", bio: "Tomi brings a strength training background to Pilates. She uses simple sequences, clear progressions and a dry sense of humour when things get spicy.", classes: "The Sculpt · The Reformer" },
  { name: "Zainab Bello", pronoun: "Instructor · Mat & mobility", quote: "Let your breath set the pace.", bio: "Zainab’s sessions draw on her love of dance and floor work. Expect thoughtful transitions and time to settle into each movement.", classes: "The Flow · The Reset" },
  { name: "Eniola Adebayo", pronoun: "Instructor · Foundations", quote: "There’s more than one way to find your balance.", bio: "Eniola makes the first class feel less like an audition. She offers variations throughout and encourages questions from the moment you walk in.", classes: "The Foundation · The Reset · Private FORMÉ" },
];

export const principles = [
  { name: "Breathe", copy: "Find stillness amidst the rhythm of Lagos." },
  { name: "Align", copy: "Make space for balance and move with intention." },
  { name: "Strengthen", copy: "Build controlled strength, one deliberate repetition at a time." },
  { name: "Flow", copy: "Bring breath, balance and coordination into the same rhythm." },
];

export const studio = [
  ["The reformer room", "Warm timber, soft daylight and space to move between each reformer."],
  ["Reception", "Check in, get to know the team and take a moment before class."],
  ["The changing room", "Private changing bays and timber lockers for everything you brought with you."],
  ["The lounge", "A little extra time to sit, have some water and ease back into your day."],
];

export const memberships = [
  ["The First Move", 25000, "One introductory studio session"],
  ["The Ritual", 90000, "Four studio sessions · valid for 30 days"],
  ["The Balance", 170000, "Eight studio sessions · valid for 45 days"],
  ["The FORMÉ Club", 240000, "Twelve studio sessions · 60 days · priority booking"],
  ["Private FORMÉ", 45000, "One personalised session · from"],
] as const;

export const products = [
  ["Studio Grip Socks", 15000, "Ribbed cotton-blend socks with a grippy sole for reformer sessions."],
  ["Everyday Mat", 55000, "A cushioned mat with a textured top and a carrying strap."],
  ["Resistance Bands", 18000, "A set of three woven bands with light, medium and firm resistance."],
  ["Lekki Studio Tote", 22000, "Heavyweight natural canvas with an inside pocket and room for a studio kit."],
  ["FORMÉ Bottle", 28000, "A 600 ml insulated bottle with a matte espresso finish."],
  ["Movement Set", 72000, "A soft, double-knit high-rise legging and coordinating studio top."],
] as const;

export const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
