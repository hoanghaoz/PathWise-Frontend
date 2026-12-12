// Copy and sample data of the landing page. The skills, hours, questions and
// resources are real rows of the seeded Backend Web content, shown as an
// example learner; nothing here is loaded from the API.

export interface RoadmapWeekRow {
  week: number;
  hours: number;
  topic: string;
}

/** Example roadmap: goal "Authentication & JWT", 10 hours a week, 38 hours in all. */
export const ROADMAP_WEEKS: RoadmapWeekRow[] = [
  { week: 1, hours: 4, topic: "Thiết kế CSDL quan hệ, học lại 50%" },
  { week: 2, hours: 8, topic: "Async trong Node.js: Event Loop" },
  { week: 3, hours: 10, topic: "NestJS cơ bản" },
  { week: 4, hours: 8, topic: "ORM & Migration với Prisma" },
  { week: 5, hours: 8, topic: "Authentication & JWT" },
];

export const ROADMAP_RESOURCES: { label: string; meta: string }[] = [
  { label: "NestJS Docs: First steps", meta: "45 ph" },
  { label: "freeCodeCamp: CRUD API", meta: "75 ph" },
  { label: "Viblo: Tìm hiểu NestJS", meta: "VI" },
];

export type QuizRowState = "done" | "asking" | "waiting";

export interface QuizRow {
  initials: string;
  name: string;
  detail: string;
  state: QuizRowState;
  asked: number;
}

/** The skill list beside the open question (a quiz in progress, question 5). */
export const QUIZ_ROWS: QuizRow[] = [
  {
    initials: "GI",
    name: "Git cơ bản",
    detail: "Kiến thức chung · độ khó 3",
    state: "done",
    asked: 1,
  },
  {
    initials: "HT",
    name: "HTTP & REST API",
    detail: "Backend · độ khó 3",
    state: "done",
    asked: 1,
  },
  {
    initials: "TS",
    name: "JavaScript & TypeScript",
    detail: "Backend · độ khó 3",
    state: "done",
    asked: 1,
  },
  {
    initials: "SQ",
    name: "SQL cơ bản",
    detail: "Backend · độ khó 3",
    state: "done",
    asked: 1,
  },
  {
    initials: "EX",
    name: "Node.js & Express",
    detail: "Backend · độ khó 3",
    state: "asking",
    asked: 1,
  },
  {
    initials: "DB",
    name: "Thiết kế CSDL quan hệ",
    detail: "Backend · chờ",
    state: "waiting",
    asked: 0,
  },
  {
    initials: "EL",
    name: "Async: Event Loop",
    detail: "Backend · chờ",
    state: "waiting",
    asked: 0,
  },
  {
    initials: "NJ",
    name: "NestJS cơ bản",
    detail: "Backend · chờ",
    state: "waiting",
    asked: 0,
  },
  {
    initials: "PR",
    name: "ORM & Migration với Prisma",
    detail: "Backend · chờ",
    state: "waiting",
    asked: 0,
  },
  {
    initials: "JW",
    name: "Authentication & JWT",
    detail: "Mục tiêu · chờ",
    state: "waiting",
    asked: 0,
  },
];

export const QUIZ_STATE_LABEL: Record<QuizRowState, string> = {
  done: "Đã nắm",
  asking: "Đang hỏi",
  waiting: "Chưa hỏi",
};

export const QUIZ_QUESTION = {
  skill: "Node.js & Express cơ bản",
  question: "Muốn đọc body JSON của request POST trong Express thì cần làm gì?",
  options: [
    "Không cần làm gì vì Express luôn tự parse mọi loại body",
    "Đăng ký middleware `app.use(express.json())` trước các route",
    "Gọi `res.json()` để parse body gửi lên",
    "Đọc trực tiếp từ `req.query` mà không cần cấu hình",
  ],
  pickedIndex: 1,
};

export type GraphStatus = "done" | "partial" | "missing" | "target";

export interface GraphNode {
  id: string;
  label: string;
  status: GraphStatus;
  /** Position on the desktop frame, in percent. */
  at: [number, number];
  /** Position on a phone, in percent. */
  atCompact: [number, number];
}

export const GRAPH_STATUS_LABEL: Record<GraphStatus, string> = {
  done: "Đã nắm",
  partial: "Một phần",
  missing: "Chưa nắm",
  target: "Mục tiêu",
};

/** Prerequisite chain towards Authentication & JWT. */
export const GRAPH_NODES: GraphNode[] = [
  {
    id: "http",
    label: "HTTP & REST",
    status: "done",
    at: [13, 16],
    atCompact: [25, 8],
  },
  {
    id: "ts",
    label: "TypeScript",
    status: "done",
    at: [13, 42],
    atCompact: [75, 8],
  },
  {
    id: "sql",
    label: "SQL",
    status: "done",
    at: [13, 80],
    atCompact: [25, 62],
  },
  {
    id: "ex",
    label: "Express",
    status: "done",
    at: [40, 28],
    atCompact: [50, 26],
  },
  {
    id: "el",
    label: "Event Loop",
    status: "missing",
    at: [40, 55],
    atCompact: [79, 42],
  },
  {
    id: "db",
    label: "Thiết kế CSDL",
    status: "partial",
    at: [40, 84],
    atCompact: [25, 80],
  },
  {
    id: "nest",
    label: "NestJS",
    status: "missing",
    at: [65, 40],
    atCompact: [50, 44],
  },
  {
    id: "prisma",
    label: "Prisma",
    status: "missing",
    at: [65, 76],
    atCompact: [72, 68],
  },
  {
    id: "jwt",
    label: "JWT",
    status: "target",
    at: [88, 58],
    atCompact: [60, 92],
  },
];

/** [from, to] pairs; `idle` edges lead to skills that still have to be learned. */
export const GRAPH_EDGES: { from: string; to: string; idle?: boolean }[] = [
  { from: "http", to: "ex" },
  { from: "ts", to: "ex" },
  { from: "ex", to: "nest" },
  { from: "el", to: "nest", idle: true },
  { from: "sql", to: "db" },
  { from: "db", to: "prisma", idle: true },
  { from: "nest", to: "prisma", idle: true },
  { from: "nest", to: "jwt", idle: true },
  { from: "prisma", to: "jwt", idle: true },
];

export const GRAPH_RULES: [string, string][] = [
  ["Đã nắm", "bỏ khỏi lộ trình."],
  ["Nắm một phần", "học lại một nửa thời lượng."],
  ["Chưa nắm", "học đủ số giờ của kỹ năng."],
];

export const PRINCIPLES: [string, string][] = [
  [
    "Graph do người duyệt",
    "Kỹ năng và thứ tự tiên quyết do nhóm biên soạn rồi xem lại.",
  ],
  [
    "Mọi ID được đối chiếu",
    "Lộ trình chỉ chứa kỹ năng và tài liệu có thật trong cơ sở dữ liệu.",
  ],
  [
    "AI lỗi, lộ trình vẫn có",
    "AI trả lời sai định dạng thì PathWise dùng mô tả mặc định.",
  ],
];

export const FAQ: [string, string][] = [
  [
    "Quiz mất bao lâu?",
    "Mỗi kỹ năng tối đa 2 câu, cả phiên tối đa 30 câu. Phiên giữ trong 24 giờ; đổi hồ sơ thì làm lại.",
  ],
  [
    "Kỹ năng tự khai có bị hỏi không?",
    "Có, bắt đầu bằng câu độ khó 4. Sai thì thêm một câu độ khó 3 để biết bạn nắm tới đâu.",
  ],
  [
    "Không kịp deadline thì sao?",
    "PathWise không lưu lộ trình và gợi ý số giờ mỗi tuần cần thêm, hoặc mục tiêu nên bỏ bớt.",
  ],
  [
    "Tài liệu lấy từ đâu?",
    "Mỗi kỹ năng có 3 tài liệu do nhóm chọn: tài liệu chính thức, một bài hướng dẫn và một video hoặc bài tiếng Việt.",
  ],
  [
    "Có những hướng nào?",
    "Backend Web và Frontend Web đã đủ nội dung. Mobile App, Tester/QA, Business Analyst và AI Engineer đang thử nghiệm.",
  ],
];
