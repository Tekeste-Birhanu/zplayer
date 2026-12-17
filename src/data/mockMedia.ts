export type MusicTrack = {
  id: string;
  name: string;
  uri: string;
  duration: number;
  size: string;
  date: string;
  color: string;
};

export type VideoFile = {
  id: string;
  name: string;
  uri: string;
  duration: number;
  size: string;
  date: string;
  color: string;
  thumbnailUri?: string;
};

const mediaAccent = "#FF8800";

export const mockMusic: MusicTrack[] = [
  {
    id: "m1",
    name: "Midnight Drive.mp3",
    uri: "",
    duration: 222,
    size: "5.4 MB",
    date: "2025-02-18",
    color: mediaAccent,
  },
  {
    id: "m2",
    name: "Soft Focus — Instrumental.wav",
    uri: "",
    duration: 286,
    size: "42.8 MB",
    date: "2025-02-15",
    color: mediaAccent,
  },
  {
    id: "m3",
    name: "Sunday Morning Voice Memo.m4a",
    uri: "",
    duration: 153,
    size: "3.8 MB",
    date: "2025-02-09",
    color: mediaAccent,
  },
  {
    id: "m4",
    name: "Neon Skyline.mp3",
    uri: "",
    duration: 248,
    size: "6.1 MB",
    date: "2025-01-28",
    color: mediaAccent,
  },
  {
    id: "m5",
    name: "Coffee Shop Ambience.flac",
    uri: "",
    duration: 492,
    size: "68.2 MB",
    date: "2025-01-22",
    color: mediaAccent,
  },
];

export const mockVideos: VideoFile[] = [
  {
    id: "v1",
    name: "Kyoto — Day One.mp4",
    uri: "",
    duration: 728,
    size: "184.2 MB",
    date: "2025-02-18",
    color: mediaAccent,
  },
  {
    id: "v2",
    name: "Product Film Final Cut.mov",
    uri: "",
    duration: 204,
    size: "92.6 MB",
    date: "2025-02-12",
    color: mediaAccent,
  },
  {
    id: "v3",
    name: "Sunday at the Coast.mp4",
    uri: "",
    duration: 945,
    size: "241.8 MB",
    date: "2025-02-04",
    color: mediaAccent,
  },
  {
    id: "v4",
    name: "Architecture Study — Brutalism.mp4",
    uri: "",
    duration: 386,
    size: "128.4 MB",
    date: "2025-01-29",
    color: mediaAccent,
  },
];
