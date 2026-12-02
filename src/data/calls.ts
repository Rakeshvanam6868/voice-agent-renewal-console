export type Speaker = "agent" | "customer";
export type Stage = "placed" | "connected" | "intent" | "link" | "renewed";
export type Outcome = "in-progress" | "renewed" | "escalated" | "callback";

export type Step =
  | { kind: "say"; speaker: Speaker; text: string; sentiment?: number }
  | { kind: "check"; label: string }
  | { kind: "stage"; stage: Stage }
  | { kind: "end"; outcome: Exclude<Outcome, "in-progress">; note: string };

export type CallScript = {
  id: string;
  customer: string;
  policy: string;
  premium: number;
  dueInDays: number;
  language: "English" | "Hindi" | "Kannada";
  steps: Step[];
};

// Scripted calls for the demo. A real console would receive these events from the
// voice agent backend over SSE; here a mock server streams them (see mockServer.ts).
export const calls: CallScript[] = [
  {
    id: "CL-2481",
    customer: "Priya Nair",
    policy: "Term Life · TL-88213",
    premium: 18450,
    dueInDays: 6,
    language: "English",
    steps: [
      { kind: "stage", stage: "placed" },
      { kind: "say", speaker: "agent", text: "Hello, am I speaking with Priya Nair? This is an automated assistant calling on behalf of Suraksha Life about your term policy." },
      { kind: "check", label: "AI disclosure read" },
      { kind: "stage", stage: "connected" },
      { kind: "say", speaker: "customer", text: "Yes, this is Priya. Is everything okay with the policy?", sentiment: 0.1 },
      { kind: "say", speaker: "agent", text: "Everything is fine. This call is recorded for quality and compliance. Your premium of ₹18,450 is due in 6 days. Would you like to renew today?" },
      { kind: "check", label: "Recording consent informed" },
      { kind: "say", speaker: "customer", text: "Oh, I almost forgot. Yes, I'd like to renew. Can I pay by UPI?", sentiment: 0.6 },
      { kind: "stage", stage: "intent" },
      { kind: "say", speaker: "agent", text: "Of course. I've sent a secure UPI payment link to your registered number ending 4471. It stays valid for 24 hours." },
      { kind: "check", label: "Identity verified (registered mobile)" },
      { kind: "stage", stage: "link" },
      { kind: "say", speaker: "customer", text: "Got it, paying now... done.", sentiment: 0.8 },
      { kind: "say", speaker: "agent", text: "Payment received. Your policy is renewed until December 2027, and a receipt is on its way by email. Anything else I can help with?" },
      { kind: "stage", stage: "renewed" },
      { kind: "say", speaker: "customer", text: "No, that's all. Thank you!", sentiment: 0.9 },
      { kind: "end", outcome: "renewed", note: "Renewed via UPI in 2m 41s" },
    ],
  },
  {
    id: "CL-2482",
    customer: "Rajesh Kumar",
    policy: "Health Plus · HP-40917",
    premium: 26300,
    dueInDays: 2,
    language: "Hindi",
    steps: [
      { kind: "stage", stage: "placed" },
      { kind: "say", speaker: "agent", text: "Namaste, kya main Rajesh Kumar ji se baat kar raha hoon? Main Suraksha Health ki taraf se ek automated assistant hoon." },
      { kind: "check", label: "AI disclosure read" },
      { kind: "stage", stage: "connected" },
      { kind: "say", speaker: "customer", text: "Haan, boliye. Premium ke baare mein hai kya?", sentiment: 0 },
      { kind: "say", speaker: "agent", text: "Ji haan. Yeh call quality ke liye record ho rahi hai. Aapka ₹26,300 premium 2 din mein due hai. Kya aap aaj renew karna chahenge?" },
      { kind: "check", label: "Recording consent informed" },
      { kind: "say", speaker: "customer", text: "Pichhle saal claim mein bahut problem hui thi. Pehle us baare mein kisi insaan se baat karni hai.", sentiment: -0.6 },
      { kind: "stage", stage: "intent" },
      { kind: "say", speaker: "agent", text: "Main samajh sakta hoon. Main aapko abhi hamare claims specialist se jod raha hoon, aur aapki renewal date bhi unke saath note kar di hai." },
      { kind: "check", label: "Escalation rule: unresolved complaint → human" },
      { kind: "end", outcome: "escalated", note: "Escalated to claims desk, complaint flagged" },
    ],
  },
  {
    id: "CL-2483",
    customer: "Ananya Rao",
    policy: "Motor Comprehensive · MC-77320",
    premium: 9800,
    dueInDays: 11,
    language: "Kannada",
    steps: [
      { kind: "stage", stage: "placed" },
      { kind: "say", speaker: "agent", text: "Namaskara, Ananya Rao avare? Naanu Suraksha Motor kadeyinda automated assistant." },
      { kind: "check", label: "AI disclosure read" },
      { kind: "stage", stage: "connected" },
      { kind: "say", speaker: "customer", text: "Haudu. Eega driving maadtha idini, aamele call maadi.", sentiment: -0.1 },
      { kind: "say", speaker: "agent", text: "Khanditha. Naalé sanje 6 gantege matte call maadtini. Surakshitavagi drive maadi!" },
      { kind: "check", label: "Callback scheduled (customer request)" },
      { kind: "end", outcome: "callback", note: "Callback booked for tomorrow, 6:00 PM" },
    ],
  },
];
