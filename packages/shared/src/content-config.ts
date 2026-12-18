export type ContentStatus = "APPROVED" | "DRAFT" | "PENDING";

type ContentItem<T> = {
  status: ContentStatus;
  value: T;
};

export const siteContent = {
  identity: {
    name: { status: "APPROVED", value: "Shebawells Therapies" },
    practitioner: { status: "APPROVED", value: "Dorcas Marangu" },
    title: { status: "APPROVED", value: "Founder and Therapist" },
    registration: {
      status: "APPROVED",
      value:
        "Registered with the Counsellors and Psychologists Board. Reg. No. C&P/P/3207/2025. Authorised from 31 January 2025.",
    },
    location: { status: "APPROVED", value: "Nairobi, Kenya" },
    sessionLengthMinutes: { status: "APPROVED", value: 60 },
    sessionFormats: { status: "APPROVED", value: ["In person", "Online"] },
  },
  approach: {
    publicDescription: {
      status: "APPROVED",
      value:
        "An integrative approach that includes cognitive behavioural therapy (CBT). CBT looks at how our thoughts, feelings and actions affect each other.",
    },
    practitionerWords: {
      status: "DRAFT",
      value:
        "I work in an integrative way, which means we shape our sessions around you, your story and what you hope for, rather than following a fixed script. Cognitive behavioural therapy (CBT) is one of the tools we may draw on together.",
    },
  },
  home: {
    approvedIntroduction: {
      status: "APPROVED",
      value: {
        eyebrow: "Private therapy in Nairobi",
        heading: "A space to talk.",
        description:
          "60-minute sessions, in person or online, in Nairobi, Kenya.",
      },
    },
    welcome: {
      status: "DRAFT",
      value: {
        heading: "You do not have to work through this alone.",
        description:
          "Shebawells Therapies offers private, caring support in person and online, in Nairobi, Kenya.",
      },
    },
  },
  concerns: {
    support: {
      status: "APPROVED",
      value: [
        "Anxiety and panic",
        "Low mood and depression",
        "Grief and loss",
        "Relationships",
        "Life transitions",
      ],
    },
    difficultExperiences: {
      status: "PENDING",
      value: "Support for people coping with the effects of difficult experiences.",
    },
  },
  services: [
    {
      status: "DRAFT",
      value: {
        name: "Individual Therapy",
        slug: "individual-therapy",
        summary:
          "A private, unhurried space to talk through what is weighing on you.",
        description:
          "A private, unhurried space to talk through what is weighing on you. Many people come to us with anxiety or panic, low mood, grief, difficult relationships, or a major change in life. You do not need to have it all figured out before you arrive. We go at your pace.",
        durationMinutes: 60,
        formats: ["In person", "Online"],
      },
    },
    {
      status: "DRAFT",
      value: {
        name: "Couples Counselling",
        slug: "couples-counselling",
        summary: "A supportive space for partners who want to understand each other better.",
        description:
          "A supportive space for partners who want to understand each other better. Together we can look at communication, recurring conflict, trust and change, with respect for both of you.",
        durationMinutes: 60,
        formats: ["In person", "Online"],
      },
    },
    {
      status: "DRAFT",
      value: {
        name: "Group Sessions",
        slug: "group-sessions",
        summary: "Facilitated sessions where people can feel less alone.",
        description:
          "Facilitated sessions where people can feel less alone and learn from one another. Contact us to ask about upcoming groups.",
        durationMinutes: 60,
        formats: null,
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
    details?: Record<string, ContentItem<string | null>>;
  }>>,
  serviceFeeNotice: {
    status: "APPROVED",
    value: "Fees are shared on request, based on your needs. Get in touch and we will give you a clear quote.",
  },
  whatToExpect: {
    status: "DRAFT",
    value: [
      "First, get in touch with the practice.",
      "A first session is a chance to talk about what brings you.",
      "You can ask questions or pause at any time.",
    ],
  },
  careNotice: {
    status: "APPROVED",
    value: "Therapy is not a substitute for emergency or medical care.",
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
      status: "DRAFT",
      value:
        "Thank you for reaching out. We have received your request. It is not confirmed until we reply, which we aim to do within 1 business day.",
    },
    cancellation: {
      status: "DRAFT",
      value:
        "If you need to cancel or reschedule, please tell us at least 24 hours before your session. We understand that life and health can be unpredictable, so if something unexpected happens, please contact us and we will talk it through.",
    },
  },
  contact: {
    publicDetails: {
      status: "APPROVED",
      value: {
        phones: ["0785 431 142", "0720 312 451"],
        email: "therapiessheba@gmail.com",
        youtube: "https://youtube.com/@shebawells",
      },
    },
    enquiryForm: { status: "DRAFT", value: true },
    responseTime: {
      status: "DRAFT",
      value: "We aim to reply within 1 business day.",
    },
  },
  urgentSupport: {
    status: "PENDING",
    verified: false,
    message:
      "If you or someone near you is in immediate danger, please call emergency services now. If you are having thoughts of harming yourself, you deserve support right away. You do not have to carry this alone.",
    contacts: [
      { name: "Emergency services", number: "999 or 112", verified: false },
      {
        name: "Kenya Red Cross counselling line",
        number: "1199",
        verified: false,
      },
      {
        name: "Befrienders Kenya",
        number: "+254 722 178 177",
        verified: false,
      },
    ],
  },
  journal: {
    status: "DRAFT",
    articles: [
      { status: "DRAFT", value: { slug: "anxiety", topic: "Anxiety" } },
      { status: "DRAFT", value: { slug: "mindfulness", topic: "Mindfulness" } },
      { status: "DRAFT", value: { slug: "life-transitions", topic: "Life transitions" } },
      { status: "DRAFT", value: { slug: "boundaries", topic: "Boundaries" } },
      { status: "DRAFT", value: { slug: "difficult-experiences", topic: "Difficult experiences" } },
      { status: "DRAFT", value: { slug: "stress", topic: "Stress" } },
    ],
  },
  legal: {
    privacy: {
      status: "DRAFT",
      notice: "For counsel review. Not final legal text.",
      unknown: "[TO BE CONFIRMED BY COUNSEL]",
    },
    terms: {
      status: "DRAFT",
      notice: "For counsel review. Not final legal text.",
      unknown: "[TO BE CONFIRMED BY COUNSEL]",
    },
    cookieStatement: {
      status: "DRAFT",
      value: "This website does not use analytics or marketing cookies.",
    },
    jurisdiction: { status: "APPROVED", value: "Kenya" },
  },
  brandAssets: {
    logoMark: { status: "APPROVED", value: "/shebawells-mark.png" },
    portrait: { status: "PENDING", value: null as string | null },
    photography: { status: "PENDING", value: null as string | null },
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
