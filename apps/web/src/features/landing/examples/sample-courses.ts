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

export const SAMPLE_COLLECTION_HREF = "/#coleccion";

export function sampleCourseHref(slug: string): string {
  return `/examples/${slug}`;
}

export function sampleModuleHref(courseSlug: string, moduleSlug: string): string {
  return `/examples/${courseSlug}/modules/${moduleSlug}`;
}

export function sampleLessonHref(
  courseSlug: string,
  moduleSlug: string,
  lessonSlug: string,
): string {
  return `/examples/${courseSlug}/modules/${moduleSlug}/lessons/${lessonSlug}`;
}

export function sampleSynthesisHref(courseSlug: string, moduleSlug: string): string {
  return `/examples/${courseSlug}/modules/${moduleSlug}/synthesis`;
}

export function sampleSourcesHref(courseSlug: string, moduleSlug: string): string {
  return `/examples/${courseSlug}/modules/${moduleSlug}/sources`;
}

export function sampleQuizHref(courseSlug: string, moduleSlug: string): string {
  return `/examples/${courseSlug}/modules/${moduleSlug}/knowledge-check`;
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

function moduleOf(
  index: number,
  slug: string,
  title: string,
  firstLesson: string,
  secondLesson: string,
): SampleModule {
  return {
    slug,
    index,
    title,
    lessons: [
      { slug: "lesson-01", index: 1, title: firstLesson },
      { slug: "lesson-02", index: 2, title: secondLesson },
    ],
  };
}

export const sampleCourses: SampleCourse[] = [
  {
    slug: "writing-the-city",
    tab: "People and places",
    number: "No. 01",
    title: "Writing the city",
    subtitle: "Streets, notes, and public life",
    color: "#191C37",
    claro: false,
    sheets: ["Field notes", "Cities & people", "Essays", "Your course"],
    modules: [
      moduleOf(1, "field-notes", "Field notes", "A street at dusk", "Notes from a walk"),
      moduleOf(2, "cities-and-people", "Cities and people", "Who the city is for", "A public room"),
    ],
  },
  {
    slug: "what-a-photograph-reveals",
    tab: "Ways of seeing",
    number: "No. 02",
    title: "What a photograph reveals",
    subtitle: "Looking, framing, and meaning",
    color: "#C6D4DF",
    claro: true,
    sheets: ["Observations", "Images & ideas", "Research", "Your course"],
    modules: [
      moduleOf(1, "observations", "Observations", "What the frame leaves out", "A glance and a stare"),
      moduleOf(2, "images-and-ideas", "Images and ideas", "An idea in the picture", "What the caption does"),
    ],
  },
  {
    slug: "the-economics-of-a-cup-of-coffee",
    tab: "How things work",
    number: "No. 03",
    title: "The economics of a cup of coffee",
    subtitle: "Price, labor, and the cup",
    color: "#372018",
    claro: false,
    sheets: ["Everyday systems", "Research", "Connections", "Your course"],
    modules: [
      moduleOf(1, "everyday-systems", "Everyday systems", "The price on the board", "Who picks the beans"),
      moduleOf(2, "connections", "Connections", "A route to the cup", "What the receipt hides"),
    ],
  },
  {
    slug: "reading-a-garden",
    tab: "Living things",
    number: "No. 04",
    title: "Reading a garden",
    subtitle: "Seasons, beds, and design",
    color: "#D4CBC2",
    claro: true,
    sheets: ["Seasons", "Beds", "Design", "Your course"],
    modules: [
      moduleOf(1, "seasons", "Seasons", "A bed through the year", "What winter keeps"),
      moduleOf(2, "borders", "Borders", "A path and a border", "Plants chosen on purpose"),
    ],
  },
  {
    slug: "the-shape-of-an-argument",
    tab: "How we think",
    number: "No. 05",
    title: "The shape of an argument",
    subtitle: "Claims, reasons, and replies",
    color: "#243044",
    claro: false,
    sheets: ["Claims", "Reasons", "Replies", "Your course"],
    modules: [
      moduleOf(1, "a-claim", "A claim", "What is being claimed", "The reason offered"),
      moduleOf(2, "what-follows", "What follows", "A reply", "Where the argument stops"),
    ],
  },
  {
    slug: "listening-to-a-score",
    tab: "Sound",
    number: "No. 06",
    title: "Listening to a score",
    subtitle: "Lines, form, and silence",
    color: "#B7C4CE",
    claro: true,
    sheets: ["A line", "Time", "Form", "Your course"],
    modules: [
      moduleOf(1, "a-line-of-music", "A line of music", "One melodic line", "Time and pulse"),
      moduleOf(2, "silence", "Silence", "A rest", "Hearing the form"),
    ],
  },
];
