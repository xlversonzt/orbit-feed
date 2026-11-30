const byId = id => document.getElementById(id);
const video = byId("film");
const storageKey = "lumi-feed-v1";
function initialState() {
  return {events: [], seen: [1], current: 1, finished: false};
}
function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey));
    if (s && Array.isArray(s.events) && Array.isArray(s.seen) &&
        clips.some(item => item.id === s.current)) return s;
  } catch {}
  return initialState();
}
let state = restore();
const current = () => clips.find(item => item.id === state.current);
function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
}
function candidates() {
  const interests = Ranker.profile(clips, state.events);
  return Ranker.rank(clips, interests, state.seen, current().series);
}
function liked() {
  return state.events.some(e => e.kind === "like" && e.id === state.current);
}
function feedback(kind) {
  state.events.push({id: state.current, kind});
  persist();
}
function refresh() {
  const list = candidates();
  const interests = Ranker.profile(clips, state.events);
  byId("queue").replaceChildren();
  for (const {item,score} of list.slice(0,3)) {
    const row = document.createElement("li");
    row.innerHTML = '<img alt=""><div><strong></strong><small></small></div><b></b>';
    row.querySelector("img").src = "media/loop-" + item.id + ".jpg";
    row.querySelector("strong").textContent = item.title;
    row.querySelector("small").textContent = item.tags.slice(0,2).join(" / ");
    row.querySelector("b").textContent = score.toFixed(3);
    byId("queue").append(row);
  }
  const best = list[0];
  byId("reason").textContent = best ? (Object.values(interests).some(Boolean)
    ? "首位得分 ≈ " + best.matchWeight.toFixed(3) + " × 匹配度 " + best.similarity.toFixed(3) + " + " + best.priorWeight.toFixed(3) + " × 编辑权重 " + best.item.prior.toFixed(2) + " − 同系列扣分 " + best.repeatCost.toFixed(2)
    : "冷启动：按编辑权重排序，紧接上一条的同系列短片会被扣分。")
    : "这一轮已看完所有短片。开启新一轮会保留你的兴趣。";
  byId("profile").replaceChildren();
  const tags = Object.entries(interests).filter(([,v])=>v).sort((a,b)=>b[1]-a[1]);
  if (!tags.length) byId("profile").innerHTML = '<p class="empty">还没有倾向，试试喜欢一条短片。</p>';
  for (const [tag,value] of tags) {
    const pill = document.createElement("span");
    pill.className = "pill";
    pill.textContent = tag + " " + (value>0 ? "+" : "") + value;
    byId("profile").append(pill);
  }
  byId("like").setAttribute("aria-pressed",String(liked()));
  byId("like").textContent = liked() ? "♥ 已喜欢" : "♡ 喜欢";
  byId("next").textContent = best ? "下一条" : "新一轮";
}
function show() {
  const item = current();
  byId("title").textContent = item.title;
  byId("series").textContent = item.series + " 系列";
  byId("count").textContent = state.seen.length + " / " + clips.length;
  byId("tags").textContent = item.tags.slice(1).map(t=>"#"+t).join("  ");
  byId("progress").value = 0;
  byId("clock").textContent = "00:00 / 00:08";
  video.poster = "media/loop-" + item.id + ".jpg";
  video.src = "media/loop-" + item.id + ".mp4";
  video.play().catch(()=>{byId("play").textContent = "播放"});
  refresh();
}
function next() {
  let choices = candidates();
  if (!choices.length) {
    choices = Ranker.rank(clips, Ranker.profile(clips, state.events), [state.current], current().series);
    state.seen = [];
  }
  const chosen = choices[0].item;
  state.current = chosen.id;
  state.seen.push(chosen.id);
  state.finished = false;
  persist();
  show();
}
byId("next").onclick = next;
byId("like").onclick = () => {
  if (liked()) state.events = state.events.filter(e=>!(e.id===state.current && e.kind==="like"));
  else feedback("like");
  persist();
  refresh();
};
byId("skip").onclick = () => { feedback("skip"); next(); };
function togglePlay() {
  if (video.paused) video.play().catch(()=>{byId("play").textContent="重试播放"});
  else video.pause();
}
byId("play").onclick = togglePlay;
video.onclick = togglePlay;
video.onplay = () => byId("play").textContent = "暂停";
video.onpause = () => byId("play").textContent = "播放";
video.ontimeupdate = () => {
  byId("progress").value = video.currentTime;
  byId("clock").textContent = "00:0" + Math.floor(video.currentTime) + " / 00:08";
};
video.onended = () => {
  if (!state.finished) { state.finished=true; feedback("finish"); refresh(); }
  byId("play").textContent = "重播";
};
byId("reset").onclick = () => {
  if (!confirm("清除本浏览器的兴趣记录，回到第一条短片？")) return;
  state=initialState(); persist(); show();
};
let touchY;
const screenEl = document.querySelector(".screen");
screenEl.addEventListener("touchstart",e=>{touchY=e.changedTouches[0].clientY},{passive:true});
screenEl.addEventListener("touchend",e=>{
  if (touchY-e.changedTouches[0].clientY>60) next();
},{passive:true});
document.addEventListener("visibilitychange",()=>{if(document.hidden) video.pause()});
document.addEventListener("keydown",e=>{
  if(e.key==="ArrowDown" && !e.repeat) {e.preventDefault(); next();}
});
show();

