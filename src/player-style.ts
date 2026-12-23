export type ControlName = "shuffle" | "previous" | "pause" | "next" | "repeat";

export type ControlBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export const PLAYER_DEFAULTS = {
  title: "Birds of a Feather",
  artist: "Billie Eilish",
  currentTime: "0:33",
  remainingTime: "-1:40"
};

export const PLAYER_STYLE = {
  svgGlass: {
    backdropBlur: 34,
    backdropSaturation: 1.7,
    scrimOpacity: 0.68
  },
  card: {
    width: 920,
    height: 424,
    radius: 38
  },
  colors: {
    cardBase: "#15121a",
    text: "#ffffff",
    muted: "rgba(255, 255, 255, 0.78)",
    progressFillStart: "#f7f4fb",
    progressFillEnd: "#ddd7e6"
  },
  art: {
    x: 38,
    y: 56,
    size: 168,
    radius: 20
  },
  typography: {
    fontStack: 'Inter, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Segoe UI", "Malgun Gothic", sans-serif',
    title: {
      x: 236,
      y: 119,
      clipX: 236,
      clipY: 66,
      clipWidth: 544,
      clipHeight: 64,
      size: 44,
      weight: 730
    },
    artist: {
      x: 236,
      y: 178,
      maxWidth: 646,
      size: 38,
      weight: 500
    },
    time: {
      size: 30,
      weight: 540
    }
  },
  progress: {
    x: 140,
    y: 268,
    width: 626,
    height: 18,
    radius: 9,
    fillWidth: 263,
    currentTimeX: 50,
    timeY: 285,
    remainingTimeX: 796
  },
  controls: {
    shuffle: { x: 72, y: 334, width: 44, height: 34 },
    previous: { x: 279, y: 323, width: 58, height: 61 },
    pause: { x: 434, y: 323, width: 53, height: 61 },
    next: { x: 583, y: 323, width: 58, height: 61 },
    repeat: { x: 804, y: 334, width: 46, height: 34 }
  } satisfies Record<ControlName, ControlBox>,
  visualizer: {
    x: 802,
    y: 84,
    width: 56,
    height: 38,
    barWidth: 6,
    gap: 6,
    radius: 3,
    heights: [12, 26, 18, 34, 16],
    durations: [0.62, 0.48, 0.56, 0.72, 0.52],
    delays: [0, 0.1, 0.04, 0.16, 0.08]
  }
};
