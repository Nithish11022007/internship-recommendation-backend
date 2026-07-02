export interface Course {
  id: string;
  title: string;
  provider: "Udemy" | "Coursera" | "edX" | "Udacity";
  rating: number;
  duration: string;
  url: string;
  skills: string[];
  category: string;
}

// A structured seed database of top-rated courses mapped to technical categories & skills
const COURSE_DATABASE: Course[] = [
  // Web Development
  {
    id: "web-1",
    title: "The Web Developer Bootcamp 2026",
    provider: "Udemy",
    rating: 4.7,
    duration: "64 hours",
    url: "https://www.udemy.com/course/the-web-developer-bootcamp/",
    skills: ["html", "css", "javascript", "bootstrap", "mongodb", "nodejs", "express"],
    category: "Web Development"
  },
  {
    id: "web-2",
    title: "Modern React with Redux [2026 Update]",
    provider: "Udemy",
    rating: 4.8,
    duration: "40 hours",
    url: "https://www.udemy.com/course/react-redux/",
    skills: ["react", "redux", "javascript", "hooks", "state management"],
    category: "Web Development"
  },
  {
    id: "web-3",
    title: "Front-End Web Development with React",
    provider: "Coursera",
    rating: 4.7,
    duration: "32 hours",
    url: "https://www.coursera.org/learn/front-end-react",
    skills: ["react", "javascript", "bootstrap", "web dev"],
    category: "Web Development"
  },
  {
    id: "web-4",
    title: "The Complete Node.js Developer Course (3rd Edition)",
    provider: "Udemy",
    rating: 4.6,
    duration: "35 hours",
    url: "https://www.udemy.com/course/the-complete-nodejs-developer-course-2/",
    skills: ["nodejs", "express", "mongodb", "apis", "backend"],
    category: "Web Development"
  },
  {
    id: "web-5",
    title: "Next.js 15 & React - The Complete Guide",
    provider: "Udemy",
    rating: 4.8,
    duration: "25 hours",
    url: "https://www.udemy.com/course/nextjs-react-the-complete-guide/",
    skills: ["next.js", "react", "typescript", "server actions", "ssr"],
    category: "Web Development"
  },
  {
    id: "web-6",
    title: "TypeScript Masterclass",
    provider: "Udemy",
    rating: 4.7,
    duration: "18 hours",
    url: "https://www.udemy.com/course/typescript-masterclass/",
    skills: ["typescript", "javascript", "oop"],
    category: "Web Development"
  },
  {
    id: "web-7",
    title: "SQL & Relational Databases for Beginners",
    provider: "Coursera",
    rating: 4.8,
    duration: "12 hours",
    url: "https://www.coursera.org/learn/sql-databases",
    skills: ["sql", "postgresql", "mysql", "databases", "relational database"],
    category: "Web Development"
  },

  // AI & Machine Learning
  {
    id: "ai-1",
    title: "Machine Learning A-Z™: AI, Python & R in Data Science",
    provider: "Udemy",
    rating: 4.5,
    duration: "44 hours",
    url: "https://www.udemy.com/course/machinelearning/",
    skills: ["python", "machine learning", "regression", "classification", "scikit-learn", "numpy", "pandas"],
    category: "AI / Machine Learning"
  },
  {
    id: "ai-2",
    title: "Supervised Machine Learning: Regression and Classification",
    provider: "Coursera",
    rating: 4.9,
    duration: "33 hours",
    url: "https://www.coursera.org/learn/machine-learning",
    skills: ["python", "machine learning", "supervised learning", "algorithms"],
    category: "AI / Machine Learning"
  },
  {
    id: "ai-3",
    title: "Deep Learning Specialization (Andrew Ng)",
    provider: "Coursera",
    rating: 4.9,
    duration: "80 hours",
    url: "https://www.coursera.org/specializations/deep-learning",
    skills: ["deep learning", "neural networks", "tensorflow", "pytorch", "computer vision", "nlp"],
    category: "AI / Machine Learning"
  },
  {
    id: "ai-4",
    title: "NLP: Natural Language Processing with Python",
    provider: "Udemy",
    rating: 4.6,
    duration: "12 hours",
    url: "https://www.udemy.com/course/nlp-natural-language-processing-with-python/",
    skills: ["nlp", "natural language processing", "spacy", "nltk", "transformers"],
    category: "AI / Machine Learning"
  },
  {
    id: "ai-5",
    title: "PyTorch for Deep Learning Bootcamp",
    provider: "Udemy",
    rating: 4.7,
    duration: "20 hours",
    url: "https://www.udemy.com/course/pytorch-deep-learning/",
    skills: ["pytorch", "deep learning", "neural networks", "computer vision"],
    category: "AI / Machine Learning"
  },

  // UI/UX Design
  {
    id: "design-1",
    title: "Figma UI/UX Design Essentials",
    provider: "Udemy",
    rating: 4.8,
    duration: "24 hours",
    url: "https://www.udemy.com/course/figma-ux-ui-design-essentials/",
    skills: ["figma", "ui", "ux", "wireframing", "prototyping", "design system"],
    category: "UI / UX Design"
  },
  {
    id: "design-2",
    title: "Google UX Design Professional Certificate",
    provider: "Coursera",
    rating: 4.8,
    duration: "120 hours",
    url: "https://www.coursera.org/professional-certificates/google-ux-design",
    skills: ["ux", "ux research", "wireframing", "figma", "usability testing", "adobe xd"],
    category: "UI / UX Design"
  },
  {
    id: "design-3",
    title: "User Experience Design Fundamentals",
    provider: "Udemy",
    rating: 4.6,
    duration: "10 hours",
    url: "https://www.udemy.com/course/ux-user-experience-design-fundamentals-bookout/",
    skills: ["ux", "interaction design", "user flow", "information architecture"],
    category: "UI / UX Design"
  },

  // Mobile Development
  {
    id: "mobile-1",
    title: "React Native - The Practical Guide [2026]",
    provider: "Udemy",
    rating: 4.7,
    duration: "28 hours",
    url: "https://www.udemy.com/course/react-native-the-practical-guide/",
    skills: ["react native", "expo", "ios", "android", "javascript", "react"],
    category: "Mobile Development"
  },
  {
    id: "mobile-2",
    title: "Flutter & Dart - The Complete Guide",
    provider: "Udemy",
    rating: 4.6,
    duration: "30 hours",
    url: "https://www.udemy.com/course/flutter-bootcamp/",
    skills: ["flutter", "dart", "android", "ios", "mobile dev"],
    category: "Mobile Development"
  },
  {
    id: "mobile-3",
    title: "iOS 18 & Swift - The Complete iOS App Development Bootcamp",
    provider: "Udemy",
    rating: 4.8,
    duration: "55 hours",
    url: "https://www.udemy.com/course/ios-13-app-development-bootcamp/",
    skills: ["swift", "swiftui", "ios", "xcode", "mobile dev"],
    category: "Mobile Development"
  },

  // Cloud & DevOps
  {
    id: "devops-1",
    title: "AWS Certified Cloud Practitioner - Ultimate Exam Training",
    provider: "Udemy",
    rating: 4.7,
    duration: "15 hours",
    url: "https://www.udemy.com/course/aws-certified-cloud-practitioner-training-course/",
    skills: ["aws", "cloud", "s3", "ec2", "iam"],
    category: "Cloud & DevOps"
  },
  {
    id: "devops-2",
    title: "Docker and Kubernetes: The Complete Guide",
    provider: "Udemy",
    rating: 4.8,
    duration: "22 hours",
    url: "https://www.udemy.com/course/docker-and-kubernetes-the-complete-guide/",
    skills: ["docker", "kubernetes", "containers", "devops", "ci/cd"],
    category: "Cloud & DevOps"
  },
  {
    id: "devops-3",
    title: "Git & GitHub Boot Camp",
    provider: "Udemy",
    rating: 4.8,
    duration: "14 hours",
    url: "https://www.udemy.com/course/git-and-github-bootcamp/",
    skills: ["git", "github", "version control"],
    category: "Cloud & DevOps"
  }
];

/**
 * Returns matching courses for a set of skill gaps.
 * Falls back to default category courses if no specific skill matches are found.
 */
export const getCoursesForSkills = (skillGaps: string[], domainCategory?: string): Course[] => {
  const normalizedGaps = skillGaps.map((s) => s.toLowerCase().trim());
  const matchedCourses: Course[] = [];

  // 1. Try to find courses matching the specific skill gaps
  for (const course of COURSE_DATABASE) {
    const hasMatchingSkill = course.skills.some((skill) => {
      const s = skill.toLowerCase().trim();
      return normalizedGaps.some((gap) => {
        const g = gap.toLowerCase().trim();
        if (s.length <= 3 || g.length <= 3) {
          return g === s || g === s + "s" || s === g + "s";
        }
        return g.includes(s) || s.includes(g);
      });
    });
    if (hasMatchingSkill) {
      matchedCourses.push(course);
    }
  }

  // 2. If no specific skill matches, fall back to courses within the matching domain category
  if (matchedCourses.length === 0 && domainCategory) {
    const categoryMatches = COURSE_DATABASE.filter(
      (course) => course.category.toLowerCase() === domainCategory.toLowerCase()
    );
    matchedCourses.push(...categoryMatches);
  }

  // 3. Fallback to general Web Dev/Engineering courses if still empty
  if (matchedCourses.length === 0) {
    const fallbacks = COURSE_DATABASE.filter(
      (course) => course.category === "Web Development"
    ).slice(0, 3);
    matchedCourses.push(...fallbacks);
  }

  // Remove duplicate courses
  const uniqueCoursesMap = new Map<string, Course>();
  for (const course of matchedCourses) {
    uniqueCoursesMap.set(course.id, course);
  }

  return Array.from(uniqueCoursesMap.values());
};

/**
 * Returns the entire static course catalog (useful for directory features)
 */
export const getFullCourseCatalog = (): Course[] => {
  return COURSE_DATABASE;
};
