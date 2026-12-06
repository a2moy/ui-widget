// All mock data. One designer, one day, one project: "V2 Brand".

export const project = "V2 Brand";

export const todos = [
  { id: "t1", text: "Review DS", done: true },
  { id: "t2", text: "V2 Brand Design", done: false },
  { id: "t3", text: "Prep huddle", done: false },
];

/** Pool for "Add item": a random one is picked each time. */
export const todoPool = [
  "Export icons",
  "Reply to Ines",
  "Fix H1 spacing",
  "Ship moodboard",
  "Name the layers",
  "Test dark mode",
  "Book user test",
  "Update tokens",
  "Crit with Tom",
  "Archive v1 files",
];

export const pomodoro = {
  session: 3,
  sessions: 4,
  /** Starting duration is random between these, in minutes. */
  minMinutes: 25,
  maxMinutes: 60,
};

export const playlist = [
  { id: "cabra", title: "Cabra Field", artist: "Side B", cover: "/assets/cover-1.jpg", duration: 168 },
  { id: "lilac", title: "Lilac Dunes", artist: "Soft Hours", cover: "/assets/cover-2.jpg", duration: 201 },
  { id: "mesa", title: "Red Mesa", artist: "Night Swim", cover: "/assets/cover-3.jpg?v=2", duration: 186 },
];

export const font = { name: "Systemia", min: 100, max: 900, initial: 500 };

export const huddle = {
  title: "Design Huddle",
  time: "2pm",
  people: [
    { id: "ines", name: "Ines", avatar: "/assets/avatar-ines.png" },
    { id: "tom", name: "Tom", avatar: "/assets/avatar-tom.png" },
  ],
};

export const voice = { title: "Voice Note", subject: "Client Brief" };

/** Colours already kept in the pipette tile (from the Figma). */
export const swatches = ["#E66339", "#7AA8C0", "#495224"];

export const comments = [
  { id: "c1", author: "Ines", avatar: "/assets/avatar-ines.png", text: "Make the logo bigger" },
  { id: "c2", author: "Tom", avatar: "/assets/avatar-tom.png", text: "All good for me" },
  { id: "c3", author: "Léa", avatar: "/assets/avatar-lea.png", text: "Increase font size?" },
];

export const context = {
  total: 200_000,
  used: 132_800,
  compactedTo: 58_400,
  /** In display order; dots are filled category by category. */
  categories: [
    { id: "system", label: "System", tokens: 14_200 },
    { id: "memory", label: "Memory", tokens: 9_600 },
    { id: "tools", label: "Tools", tokens: 21_400 },
    { id: "files", label: "Files", tokens: 38_900 },
    { id: "chat", label: "Chat", tokens: 48_700 },
  ],
};

export const deploy = {
  project: "V2 Brand Proto",
  steps: ["Checking CLI _<", "Linking GitHub", "Building v2-brand", "Deploying to edge"],
  /** ms per step: irregular on purpose so it feels real. */
  durations: [900, 1300, 2100, 1500],
  readyIn: "38s",
};
