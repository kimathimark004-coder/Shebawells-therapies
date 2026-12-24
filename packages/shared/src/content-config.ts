export type ContentStatus = "APPROVED" | "DRAFT" | "PENDING";

export interface ContentItem<T> {
  status: ContentStatus;
  value: T;
}

export interface JournalBlock {
  type: "paragraph" | "heading";
  text: string;
}

export interface ConfiguredJournalArticle {
  slug: string;
  topic: string;
  title: string;
  excerpt: string;
  authorDisplayName: string;
  publishedAt: string;
  sourceName: string;
  sourceUrl: string;
  body: { blocks: JournalBlock[] };
}

export interface FaqEntry {
  id: "confidentiality" | "formats" | "fees" | "request" | "who" | "emergency";
  question: string;
  answer: string;
}

export const DELIVERY_COPY =
  "In-person sessions in Nairobi, online sessions available across Kenya" as const;

export const siteContent = {
  identity: {
    name: { status: "APPROVED", value: "Shebawells Therapies" },
    alternateName: { status: "APPROVED", value: "Shebawells" },
    legalName: { status: "APPROVED", value: "Shebawells Therapies" },
    practitioner: { status: "APPROVED", value: "Dorcas Marangu" },
    title: {
      status: "APPROVED",
      value: "Counseling Psychologist · Marriage & Family Therapist",
    },
    tagline: {
      status: "APPROVED",
      value: "Healing Minds, Transforming Destinies",
    },
    experienceYears: { status: "APPROVED", value: 9 },
    languages: { status: "APPROVED", value: ["English", "Kiswahili"] },
    faithApproach: {
      status: "APPROVED",
      value: "Christian / spiritual approach available",
    },
    verification: {
      status: "APPROVED",
      value: {
        label: "Verified by Hona",
        url: "https://hona.africa/professionals/35d71685-555f-4806-ae59-bc20c6b919bf",
      },
    },
    registration: {
      status: "PENDING",
      value: "",
    },
    location: { status: "APPROVED", value: "Nairobi, Kenya" },
    delivery: { status: "APPROVED", value: DELIVERY_COPY },
    sessionLengthMinutes: { status: "APPROVED", value: 60 },
    sessionFormats: { status: "APPROVED", value: ["In person", "Online"] },
  },
  approach: {
    publicDescription: {
      status: "APPROVED",
      value:
        "Every session is shaped around you — with practical coping tools, clearer communication, and healthier relationships, at a pace that feels right.",
    },
    practitionerWords: {
      status: "APPROVED",
      value:
        "A seasoned Psychotherapist and Marriage & Family Therapist passionate about mental wellness, healthy relationships, and empowering individuals, couples, and families with 9 years of experience in counseling, training, and consultancy.",
    },
    whoWeSupport: {
      status: "APPROVED",
      value:
        "Teenagers, young adults, traumatized individuals, couples, families, professionals, and religious leaders.",
    },
  },
  home: {
    approvedIntroduction: {
      status: "APPROVED",
      value: {
        eyebrow: "Nairobi, Kenya",
        heading: "A calm, confidential space to be heard, understood and supported.",
        description:
          "Private individual (60 min) and couples (2 hr) therapy. In-person sessions in Nairobi, online sessions available across Kenya, in English or Kiswahili.",
      },
    },
  },
  concerns: {
    support: {
      status: "APPROVED",
      value: [
        "Relationships",
        "Family conflict",
        "Adolescent counselling",
        "Anxiety & stress",
        "Depression",
        "Trauma counselling",
        "Grief & loss",
        "Life transitions",
        "Stress & burnout",
      ],
    },
    difficultExperiences: {
      status: "APPROVED",
      value: "Support for people coping with the effects of trauma and difficult experiences.",
    },
  },
  services: [
    {
      status: "APPROVED",
      value: {
        name: "Individual Therapy",
        slug: "individual-therapy",
        summary:
          "A private, unhurried 60-minute space to work through what is weighing on you, at your pace.",
        description:
          "A private, unhurried space shaped around you. Whether you are navigating anxiety and stress, depression, trauma, grief and loss, or life transitions, you do not need to have it all figured out before you arrive. Together we build practical coping tools and steady clarity.",
        durationMinutes: 60,
        durationLabel: "60 minutes",
        delivery: DELIVERY_COPY,
        formats: ["In person", "Online"],
        feeLabel: "KSh 3,000 per session",
        bookableOnline: true,
      },
    },
    {
      status: "APPROVED",
      value: {
        name: "Couples Counselling",
        slug: "couples-counselling",
        summary:
          "A spacious 2-hour session for partners who want clearer communication, deeper trust and healthier patterns.",
        description:
          "A calm, balanced 2-hour space for partners navigating communication challenges, recurring conflict, trust, family pressures, or major life transitions. With more breathing room than an individual hour, both voices can be heard fully as we work toward practical steps together.",
        durationMinutes: 120,
        durationLabel: "2 hours",
        delivery: DELIVERY_COPY,
        formats: ["In person", "Online"],
        feeLabel: "KSh 6,000 per 2-hour session",
        bookableOnline: true,
      },
    },
    {
      status: "APPROVED",
      value: {
        name: "Group Sessions",
        slug: "group-sessions",
        summary: "Facilitated sessions where people can feel less alone.",
        description:
          "Facilitated sessions where people can feel less alone and learn from one another. Contact us to ask about upcoming groups.",
        durationMinutes: 60,
        durationLabel: "Duration to be confirmed",
        delivery: DELIVERY_COPY,
        formats: ["In person", "Online"],
        feeLabel: null,
        bookableOnline: false,
        details: {
          topic: { status: "PENDING", value: null },
          size: { status: "PENDING", value: null },
          schedule: { status: "PENDING", value: null },
          format: { status: "PENDING", value: null },
        },
      },
    },
  ] satisfies Array<
    ContentItem<{
      name: string;
      slug: string;
      summary: string;
      description: string;
      durationMinutes: number;
      durationLabel: string;
      delivery: string;
      formats: string[] | null;
      feeLabel: string | null;
      bookableOnline: boolean;
      details?: Record<string, ContentItem<string | null>>;
    }>
  >,
  serviceFeeNotice: {
    status: "APPROVED",
    value:
      "Individual Therapy: KSh 3,000 (60 minutes) · Couples Counselling: KSh 6,000 (2 hours) — Group Sessions: Contact us for dates and fees.",
  },
  whatToExpect: {
    status: "APPROVED",
    value: [
      "Reach out by phone, WhatsApp, email, or a quiet session request — there is no obligation.",
      "Your first session (60 minutes for individuals, 2 hours for couples) is an unhurried space to share what brings you and what feels manageable.",
      "You set the pace. You can ask questions, share only what you are ready for, or pause at any time.",
    ],
  },
  careNotice: {
    status: "APPROVED",
    value:
      "Therapy is confidential and supportive, but it is not a substitute for emergency or medical care.",
  },
  booking: {
    timezone: { status: "APPROVED", value: "Africa/Nairobi" },
    // Do NOT invent or auto-seed real hours in production.
    // Development-only TEST hours are gated explicitly by SEED_DEV_TEST_AVAILABILITY=true in seed.ts.
    weeklyHours: {
      status: "PENDING",
      value: [] as Array<{ weekday: number; start: string; end: string }>,
    },
    closures: { status: "PENDING", value: [] as string[] },
    bufferMinutes: { status: "DRAFT", value: 15 },
    minimumNoticeHours: { status: "PENDING", value: 24 },
    bookingWindowDays: { status: "PENDING", value: 60 },
    // Unconfirmed policies remain hidden from the public until therapist confirms via Admin Settings.
    requestResponse: {
      status: "PENDING",
      value: "",
    },
    cancellation: {
      status: "PENDING",
      value: "",
    },
  },
  contact: {
    publicDetails: {
      status: "APPROVED",
      value: {
        phones: ["0720 312 451"],
        email: "therapiessheba@gmail.com",
        youtube: "https://youtube.com/@shebawells",
      },
    },
    enquiryForm: { status: "APPROVED", value: true },
    responseTime: {
      status: "PENDING",
      value: "",
    },
  },
  urgentSupport: {
    status: "APPROVED",
    verified: true,
    message:
      "In immediate danger? Call 999 or 112, or go to your nearest emergency room. If you are carrying thoughts of harming yourself, you do not have to face this alone.",
    contacts: [
      { name: "Emergency services", number: "999 or 112", verified: true },
      {
        name: "Kenya Red Cross counselling line",
        number: "1199",
        verified: true,
      },
      {
        name: "Befrienders Kenya",
        number: "+254 722 178 177",
        verified: true,
      },
    ],
  },
  journal: {
    status: "DRAFT",
    articles: [
      {
        status: "DRAFT",
        value: {
          slug: "understanding-anxiety-and-gentle-ways-to-cope",
          topic: "Anxiety & stress",
          title: "Understanding anxiety — and gentle ways to steady yourself",
          excerpt:
            "Everyday worry is part of being human, yet persistent anxiety can quietly affect sleep, relationships, and work. This draft awaits review by Dorcas Marangu before publication.",
          authorDisplayName: "Shebawells Therapies",
          publishedAt: "2026-12-18T09:00:00.000Z",
          sourceName: "World Health Organization — Anxiety Disorders Fact Sheet",
          sourceUrl: "https://www.who.int/news-room/fact-sheets/detail/anxiety-disorders",
          body: {
            blocks: [
              {
                type: "paragraph",
                text: "Feeling nervous before an important conversation or worried during a difficult season is a normal human response. Anxiety becomes something heavier when fear and worry feel constant, hard to switch off, and begin to interrupt your rest, focus, work, or close relationships.",
              },
              {
                type: "paragraph",
                text: "The World Health Organization (WHO) notes that anxiety disorders are among the most common mental health conditions globally, and that effective psychological support is available (source: who.int/news-room/fact-sheets/detail/anxiety-disorders).",
              },
              { type: "heading", text: "What anxiety can feel like" },
              {
                type: "paragraph",
                text: "Anxiety shows up in both the mind and the body. People often notice persistent worry, restlessness or feeling on edge, difficulty concentrating, and trouble falling or staying asleep. Physically, it can bring a racing heartbeat, chest tightness, shortness of breath, dizziness, sweating, or muscle tension.",
              },
              { type: "heading", text: "Small, steady ways to care for yourself" },
              {
                type: "paragraph",
                text: "When anxious thoughts build up, slowing your breathing can help calm the body's alarm response. Gentle movement, regular meals and rest, limiting caffeine or alcohol, and talking with someone you trust can all make a difference.",
              },
            ],
          },
        },
      } satisfies ContentItem<ConfiguredJournalArticle>,
    ],
  },
  legal: {
    privacy: {
      status: "DRAFT",
      notice: "For Dorcas Marangu and legal counsel review before final publication.",
      unknown: "[TO BE CONFIRMED BY DORCAS]",
    },
    terms: {
      status: "DRAFT",
      notice: "For Dorcas Marangu and legal counsel review before final publication.",
      unknown: "[TO BE CONFIRMED BY DORCAS]",
    },
    cookieStatement: {
      status: "APPROVED",
      value: "This website does not use analytics, advertising, or marketing cookies. Only essential session storage is used for the private administrator workspace and your light/dark theme preference.",
    },
    jurisdiction: { status: "APPROVED", value: "Kenya" },
  },
  payment: {
    // DUMMY TEST NUMBER — hidden publicly until paymentConfirmed is set to true in Admin Settings.
    mpesaNumber: "0720 312451",
    confirmed: false,
  },
  location: {
    city: "Nairobi, Kenya",
    address: null as string | null,
    mapUrl: null as string | null,
  },
  whatsapp: {
    number: "0720 312 451",
  },
  builder: {
    // Hidden in footer whenever name is empty.
    name: "",
    tagline: "",
    url: "",
  },
  faq: [
    {
      id: "confidentiality",
      question: "Are sessions confidential?",
      answer:
        "Yes. Shebawells Therapies offers a calm, confidential space to talk openly. Please avoid sending sensitive health details through website forms — those are discussed privately in session.",
    },
    {
      id: "formats",
      question: "What session formats and languages are available?",
      answer:
        "In-person sessions in Nairobi, online sessions available across Kenya, in English or Kiswahili.",
    },
    {
      id: "fees",
      question: "How long are sessions and what are the fees?",
      answer:
        "Individual Therapy is 60 minutes at KSh 3,000 per session. Couples Counselling is 2 hours at KSh 6,000 per 2-hour session. For Group Sessions, contact us for dates and fees.",
    },
    {
      id: "request",
      question: "How do I request a session?",
      answer:
        "Choose Individual Therapy or Couples Counselling, pick a preferred date and open time on the Request a Session page, or reach out by phone, WhatsApp, or the enquiry form. Your request stays pending until confirmed directly with you.",
    },
    {
      id: "who",
      question: "Who does Dorcas Marangu work with?",
      answer:
        "Dorcas works with teenagers, young adults, traumatized individuals, couples, families, professionals, and religious leaders across relationships, family conflict, adolescent counselling, anxiety & stress, depression, trauma counselling, grief & loss, life transitions, and stress & burnout.",
    },
    {
      id: "emergency",
      question: "What if I need urgent or emergency help?",
      answer:
        "Therapy is not a substitute for emergency or medical care. In immediate danger in Kenya, call 999 or 112, or go to your nearest emergency room. You can also reach Kenya Red Cross on 1199 or Befrienders Kenya on +254 722 178 177.",
    },
  ] satisfies FaqEntry[],
  brandAssets: {
    logoMark: { status: "APPROVED", value: "/shebawells-mark.png" },
    portrait: { status: "APPROVED", value: "/images/dorcas-marangu-portrait.webp" },
    photography: { status: "APPROVED", value: "/images/therapy-room.webp" },
    fontFiles: { status: "PENDING", value: [] as string[] },
  },
} as const;

export function isContentVisible(status: ContentStatus, allowDraftPreview: boolean) {
  return status === "APPROVED" || (status === "DRAFT" && allowDraftPreview);
}

export function visibleServiceSlugs(allowDraftPreview: boolean) {
  return siteContent.services
    .filter((service) => isContentVisible(service.status, allowDraftPreview))
    .map((service) => service.value.slug);
}

export function bookableServiceSlugs(allowDraftPreview: boolean) {
  return siteContent.services
    .filter(
      (service) =>
        service.value.bookableOnline && isContentVisible(service.status, allowDraftPreview),
    )
    .map((service) => service.value.slug);
}

export function approvedJournalSlugs() {
  if (!isContentVisible(siteContent.journal.status, false)) return [];
  return siteContent.journal.articles
    .filter((article) => isContentVisible(article.status, false))
    .map((article) => article.value.slug);
}
