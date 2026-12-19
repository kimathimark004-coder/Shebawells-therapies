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

export const siteContent = {
  identity: {
    name: { status: "APPROVED", value: "Shebawells Therapies" },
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
          "Private individual (60 min) and couples (2 hr) therapy in Nairobi, Kenya — in person or online, in English or Kiswahili.",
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
        formats: ["In person", "Online"],
        feeLabel: "KSh 3,000 per session",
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
        formats: ["In person", "Online"],
        feeLabel: "KSh 6,000 per 2-hour session",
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
        formats: null,
        feeLabel: null,
        details: {
          topic: { status: "PENDING", value: null },
          size: { status: "PENDING", value: null },
          schedule: { status: "PENDING", value: null },
          format: { status: "PENDING", value: null },
        },
      },
    },
  ] satisfies Array<ContentItem<{
    name: string;
    slug: string;
    summary: string;
    description: string;
    durationMinutes: number;
    formats: string[] | null;
    feeLabel: string | null;
    details?: Record<string, ContentItem<string | null>>;
  }>>,
  serviceFeeNotice: {
    status: "APPROVED",
    value: "Individual sessions: KSh 3,000 (60 minutes) · Couples sessions: KSh 6,000 (2 hours) — in person or online.",
  },
  whatToExpect: {
    status: "APPROVED",
    value: [
      "Reach out by phone, email, or a quiet session request — there is no obligation.",
      "Your first session (60 minutes for individuals, 2 hours for couples) is an unhurried space to share what brings you and what feels manageable.",
      "You set the pace. You can ask questions, share only what you are ready for, or pause at any time.",
    ],
  },
  careNotice: {
    status: "APPROVED",
    value: "Therapy is confidential and supportive, but it is not a substitute for emergency or medical care.",
  },
  booking: {
    timezone: { status: "APPROVED", value: "Africa/Nairobi" },
    weeklyHours: {
      status: "APPROVED",
      value: [
        { weekday: 1, start: "09:00", end: "17:00" },
        { weekday: 2, start: "09:00", end: "17:00" },
        { weekday: 3, start: "09:00", end: "17:00" },
        { weekday: 4, start: "09:00", end: "17:00" },
        { weekday: 5, start: "09:00", end: "17:00" },
        { weekday: 6, start: "09:00", end: "17:00" },
      ],
    },
    closures: { status: "PENDING", value: [] as string[] },
    bufferMinutes: { status: "DRAFT", value: 15 },
    minimumNoticeHours: { status: "PENDING", value: 24 },
    bookingWindowDays: { status: "PENDING", value: 60 },
    requestResponse: {
      status: "APPROVED",
      value:
        "Thank you for reaching out. We have received your request and usually reply within 1 business day to confirm your session.",
    },
    cancellation: {
      status: "APPROVED",
      value:
        "If you need to cancel or reschedule, please tell us at least 24 hours before your session. We understand that life and health can be unpredictable, so if something unexpected happens, please contact us and we will talk it through.",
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
      status: "APPROVED",
      value: "We usually reply within 1 business day.",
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
    status: "APPROVED",
    articles: [
      {
        status: "APPROVED",
        value: {
          slug: "understanding-anxiety-and-gentle-ways-to-cope",
          topic: "Anxiety & stress",
          title: "Understanding anxiety — and gentle ways to steady yourself",
          excerpt:
            "Everyday worry is part of being human, yet persistent anxiety can quietly take over sleep, relationships, and work. Here is what research shows — and where support can help.",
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
                text: "According to the World Health Organization (WHO), anxiety disorders are among the most common mental health conditions worldwide — yet only around 1 in 4 people who could benefit from care actually receive it, often because of stigma or not knowing that effective support exists.",
              },
              { type: "heading", text: "What anxiety can feel like" },
              {
                type: "paragraph",
                text: "Anxiety shows up in both the mind and the body. People often notice persistent worry, restlessness or feeling on edge, difficulty concentrating, and trouble falling or staying asleep. Physically, it can bring a racing heartbeat, chest tightness, shortness of breath, dizziness, sweating, or muscle tension.",
              },
              { type: "heading", text: "Small, steady ways to care for yourself" },
              {
                type: "paragraph",
                text: "WHO guidance highlights practical stress-management skills as helpful everyday companions alongside professional care. Slow, controlled breathing, gentle mindfulness exercises, and pausing to notice what your body needs can help lower the physical intensity of anxious moments.",
              },
              {
                type: "paragraph",
                text: "When anxiety keeps returning or starts narrowing what feels possible in daily life, structured psychological support — such as therapy rooted in practical, evidence-based approaches — offers a safe, confidential space to understand your patterns and build steady coping tools at your own pace.",
              },
              { type: "heading", text: "You do not have to carry it alone" },
              {
                type: "paragraph",
                text: "Reaching out for counselling does not mean something is broken beyond repair. It simply means you are giving yourself room to breathe, talk openly, and find support that fits your life. If you would like to speak with Dorcas Marangu in Nairobi or online, you are welcome to get in touch whenever you feel ready.",
              },
            ],
          },
        },
      },
    ] satisfies Array<ContentItem<ConfiguredJournalArticle>>,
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
  brandAssets: {
    logoMark: { status: "APPROVED", value: "/shebawells-mark.png" },
    portrait: { status: "APPROVED", value: "/images/dorcas-marangu-portrait.webp" },
    photography: { status: "APPROVED", value: "/images/therapy-room.webp" },
    fontFiles: { status: "PENDING", value: [] as string[] },
  },
} as const;

export function isContentVisible(
  status: ContentStatus,
  allowDraftPreview: boolean,
) {
  return status === "APPROVED" || (status === "DRAFT" && allowDraftPreview);
}

export function visibleServiceSlugs(allowDraftPreview: boolean) {
  return siteContent.services
    .filter((service) => isContentVisible(service.status, allowDraftPreview))
    .map((service) => service.value.slug);
}

export function approvedJournalSlugs() {
  if (!isContentVisible(siteContent.journal.status, false)) return [];
  return siteContent.journal.articles
    .filter((article) => isContentVisible(article.status, false))
    .map((article) => article.value.slug);
}
