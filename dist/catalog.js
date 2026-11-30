// Each record describes one original, eight-second silent clip.
const clips = [
  ["落日星环","天体","暖色","轨道","暗夜"],
  ["冰蓝引力","天体","冷色","轨道","暗夜"],
  ["琥珀行星","天体","暖色","轨道","缓动"],
  ["青潮等深线","潮汐","冷色","线条","缓动"],
  ["深蓝涌浪","潮汐","冷色","线条","暗夜"],
  ["翡翠潮间带","潮汐","自然","线条","缓动"],
  ["玫瑰共振","几何","暖色","线条","律动"],
  ["金色谐波","几何","暖色","轨道","律动"],
  ["蓝紫回声","几何","冷色","线条","律动"]
].map(([title, series, ...tags], index) => ({
  id: index + 1, title, series, tags: [series, ...tags],
  // Editorial order supplies a deterministic cold-start baseline.
  prior: [1,.65,.44,.94,.62,.42,.88,.60,.40][index]
}));
if (typeof module !== "undefined") module.exports = clips;

