import type { KnowledgeCheck } from "@/types/generator";

/**
 * Static landing samples. These are not reader courses and never hit the API.
 * Replace titles, and later the placeholder copy, in this file only.
 */
export const SAMPLE_PLACEHOLDER = "This passage will be added with the course.";

export const sampleKnowledgeCheck: KnowledgeCheck = {
  questions: [
    {
      question: "Sample question",
      options: [
        {
          text: "Sample answer",
          is_correct: true,
          explanation: "Sample note.",
        },
        {
          text: "Another answer",
          is_correct: false,
          explanation: "Sample note.",
        },
      ],
      assessed_concepts: ["Sample concept"],
      related_lesson_titles: ["Sample lesson"],
    },
  ],
};

export type SampleLesson = {
  slug: string;
  index: number;
  title: string;
};

export type SampleModule = {
  slug: string;
  index: number;
  title: string;
  lessons: SampleLesson[];
};

export type SampleCourse = {
  slug: string;
  tab: string;
  number: string;
  title: string;
  subtitle: string;
  color: string;
  /** Light folder: dark ink, same as the reader’s `claro` swatch. */
  claro: boolean;
  sheets: string[];
  modules: SampleModule[];
};

export const SAMPLE_COLLECTION_HREF = "/?view=landing#courses";

export function sampleCourseHref(slug: string): string {
  return `/samples/${slug}`;
}

export function sampleModuleHref(courseSlug: string, moduleSlug: string): string {
  return `/samples/${courseSlug}/modules/${moduleSlug}`;
}

export function sampleLessonHref(
  courseSlug: string,
  moduleSlug: string,
  lessonSlug: string,
): string {
  return `/samples/${courseSlug}/modules/${moduleSlug}/lessons/${lessonSlug}`;
}

export function sampleSynthesisHref(courseSlug: string, moduleSlug: string): string {
  return `/samples/${courseSlug}/modules/${moduleSlug}/synthesis`;
}

export function sampleSourcesHref(courseSlug: string, moduleSlug: string): string {
  return `/samples/${courseSlug}/modules/${moduleSlug}/sources`;
}

export function sampleQuizHref(courseSlug: string, moduleSlug: string): string {
  return `/samples/${courseSlug}/modules/${moduleSlug}/knowledge-check`;
}

export function padIndex(index: number): string {
  return String(index).padStart(2, "0");
}

export function sampleFolderLine(course: SampleCourse): string {
  const modules = course.modules.length;
  const lessons = course.modules.reduce((sum, module) => sum + module.lessons.length, 0);
  const moduleWord = modules === 1 ? "module" : "modules";
  const lessonWord = lessons === 1 ? "lesson" : "lessons";
  return `${modules} ${moduleWord} · ${lessons} ${lessonWord}`;
}

export function findSampleCourse(slug: string): SampleCourse | undefined {
  return sampleCourses.find((course) => course.slug === slug);
}

export function findSampleModule(
  course: SampleCourse,
  moduleSlug: string,
): SampleModule | undefined {
  return course.modules.find((module) => module.slug === moduleSlug);
}

export function findSampleLesson(
  module: SampleModule,
  lessonSlug: string,
): SampleLesson | undefined {
  return module.lessons.find((lesson) => lesson.slug === lessonSlug);
}

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
}

function moduleOf(index: number, title: string, lessonTitles: string[]): SampleModule {
  return {
    slug: slugify(title),
    index,
    title,
    lessons: lessonTitles.map((lessonTitle, lessonIndex) => ({
      slug: `lesson-${padIndex(lessonIndex + 1)}`,
      index: lessonIndex + 1,
      title: lessonTitle,
    })),
  };
}

export const sampleCourses: SampleCourse[] = [
  {
    slug: "writing-the-city",
    tab: "Writing",
    number: "No. 01",
    title: "Writing the city",
    subtitle:
      "From Arlt to Caparrós: writing a city by walking it, noticing its details, and choosing what to leave unsaid.",
    color: "#c6d4df",
    claro: true,
    sheets: ["Walking to write", "Finding the right distance", "The detail that holds the whole", "What goes unsaid"],
    modules: [
      moduleOf(1, "Walking to write", ["A block in motion"]),
      moduleOf(2, "Finding the right distance", ["Change your distance"]),
      moduleOf(3, "The detail that holds the whole", ["Follow one detail"]),
      moduleOf(4, "What goes unsaid", ["Leave room for doubt"]),
    ],
  },
  {
    slug: "what-a-photograph-reveals",
    tab: "Photography",
    number: "No. 02",
    title: "What a photograph reveals",
    subtitle:
      "Read a photograph as both a document and a decision: framing, light, time, and everything outside the frame.",
    color: "#481719",
    claro: false,
    sheets: [
      "The frame and what it leaves out",
      "Light and time",
      "Document or fiction",
      "The everyday photograph",
    ],
    modules: [
      moduleOf(1, "The frame and what it leaves out", ["Read the edges"]),
      moduleOf(2, "Light and time", ["Two versions of noon"]),
      moduleOf(3, "Document or fiction", ["Test the caption"]),
      moduleOf(4, "The everyday photograph", ["Build a phone essay"]),
    ],
  },
  {
    slug: "the-economics-of-a-cup-of-coffee",
    tab: "Economics",
    number: "No. 03",
    title: "The economics of a cup of coffee",
    subtitle:
      "Everything between the bean and the cup: prices, margins, labor, and why coffee costs what it does.",
    color: "#d9d2c7",
    claro: true,
    sheets: ["From the bean to the port", "Roast, grind, sell", "Price isn't cost", "The cost of serving"],
    modules: [
      moduleOf(1, "From the bean to the port", ["Follow a shipment"]),
      moduleOf(2, "Roast, grind, sell", ["Cost a roast"]),
      moduleOf(3, "Price isn't cost", ["Compare two counters"]),
      moduleOf(4, "The cost of serving", ["Measure a morning"]),
    ],
  },
  {
    slug: "listening-to-a-film",
    tab: "Film",
    number: "No. 04",
    title: "Listening to a film",
    subtitle: "Follow a scene with your ears and build a soundtrack for a room you know.",
    color: "#222b42",
    claro: false,
    sheets: ["Sound beyond the frame", "Cutting with sound"],
    modules: [
      moduleOf(1, "Sound beyond the frame", [
        "An entrance you hear first",
        "Where the listener stands",
      ]),
      moduleOf(2, "Cutting with sound", [
        "A cut you can hear coming",
        "Build a room from three sounds",
      ]),
    ],
  },
  {
    slug: "type-in-the-street",
    tab: "Typography",
    number: "No. 05",
    title: "Type in the street",
    subtitle: "Read lettering on street corners and use what you notice to design a sign of your own.",
    color: "#c7c3b8",
    claro: true,
    sheets: ["Reading at a distance", "Giving words an order"],
    modules: [
      moduleOf(1, "Reading at a distance", [
        "A sign across the road",
        "The gaps inside letters",
      ]),
      moduleOf(2, "Giving words an order", [
        "Which line gets read first?",
        "Editing a corner sign",
      ]),
    ],
  },
  {
    slug: "how-a-song-takes-shape",
    tab: "Music",
    number: "No. 06",
    title: "How a song takes shape",
    subtitle: "Hear how layers, repetition and silence give a song its shape.",
    color: "#463137",
    claro: false,
    sheets: ["Following a repeated phrase", "Arranging by subtraction"],
    modules: [
      moduleOf(1, "Following a repeated phrase", ["A second listen", "Where a section begins"]),
      moduleOf(2, "Arranging by subtraction", ["Leave a beat empty", "Build the return"]),
    ],
  },
];
