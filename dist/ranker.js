// The same pure functions power the feed, the inspector and offline checks.
const Ranker = (() => {
  const weights = {like: 3, finish: 1, skip: -2};
  function profile(catalog, events) {
    const interests = {};
    for (const {id, kind} of events) {
      const clip = catalog.find(item => item.id === id);
      if (!clip || !Object.hasOwn(weights, kind)) continue;
      for (const tag of clip.tags) {
        interests[tag] = (interests[tag] || 0) + weights[kind];
      }
    }
    return interests;
  }
  function rank(catalog, interests, seen = [], lastSeries = "") {
    const length = Math.hypot(...Object.values(interests));
    // A single like on a four-tag clip has L2 norm sqrt(4 * 3²) = 6.
    // Net evidence grows with aligned signals and shrinks when they conflict.
    const matchWeight = 0.85 * Math.min(length / 6, 1);
    const priorWeight = 1 - matchWeight;
    return catalog.filter(item => !seen.includes(item.id)).map(item => {
      const dot = item.tags.reduce((sum, tag) => sum + (interests[tag] || 0), 0);
      const similarity = length ? dot / (length * Math.sqrt(item.tags.length)) : 0;
      const repeatCost = item.series === lastSeries ? 0.12 : 0;
      const score = matchWeight * similarity + priorWeight * item.prior - repeatCost;
      return {item, similarity, matchWeight, priorWeight, repeatCost, score};
    }).sort((a,b) => b.score - a.score || a.item.id - b.item.id);
  }
  return {weights, profile, rank};
})();
if (typeof module !== "undefined") module.exports = Ranker;

