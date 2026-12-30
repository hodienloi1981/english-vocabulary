"use strict";

const $ = id => document.getElementById(id);
const paths = {
  cards: "M6 17l-3-1 4-13 12 3M9 8h12v13H9zM12 12h6m-6 4h4",
  quiz: "M7 5H4v16h16V5h-3M9 3h6v4H9zM8 14l3 3 5-6",
  book: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  save: "M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  down: "m6 9 6 6 6-6",
  shuffle: "M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 5-3h2m-3-3 3 3-3 3",
  sound: "M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q6 7 0 14",
  flip: "M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6",
  left: "M20 12H4m7-7-7 7 7 7",
  right: "M4 12h16m-7-7 7 7-7 7",
  circle: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0",
  check: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 12l3 3 5-6",
  playing: "M4 10v4m4-8v12m4-15v18m4-14v10m4-7v4"
};
function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  // Chỉ dùng các đường vẽ cố định ở trên. Nội dung từ JSON luôn dùng textContent.
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = `<path d="${paths[name]}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
  return svg;
}
document.querySelectorAll("[data-icon]").forEach(el => el.append(icon(el.dataset.icon)));

function element(tag, text, className = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  return el;
}

// 1. Đọc và kiểm tra tệp dữ liệu bên cạnh trang web.
async function loadWords() {
  const response = await fetch("./data/vocabulary.json", { cache: "no-cache" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  const data = await response.json();
  if (!Array.isArray(data) || !data.length) throw new Error("Cần một mảng có ít nhất một từ.");
  const fields = ["id", "topic", "word", "ipa", "pos", "meaning", "example",
    "translation", "collocation", "collocationMeaning"];
  const ids = new Set();
  data.forEach((item, i) => {
    const bad = fields.find(key => typeof item?.[key] !== "string" || !item[key].trim());
    if (bad) throw new Error(`Mục ${i + 1} thiếu hoặc sai trường ${bad}.`);
    if (ids.has(item.id)) throw new Error("Trùng id " + item.id);
    ids.add(item.id);
  });
  return data;
}

// 2. Trạng thái chung. Chỉ lưu ID để việc sửa nghĩa không làm mất tiến độ.
const storageKey = "wordly.english-vocabulary.v1";
let words = [], deck = [], index = 0, flipped = false, mode = "cards";
let known = new Set(), saved = new Set();
let questions = [], questionIndex = 0, mistakes = [];
const current = () => deck[index];
const topics = $("topic");
const topicWords = () => words.filter(item => item.topic === topics.value);

function restore() {
  try {
    const state = JSON.parse(localStorage.getItem(storageKey)) || {};
    const ids = new Set(words.map(item => item.id));
    const valid = list => new Set(Array.isArray(list) ? list.filter(id => ids.has(id)) : []);
    saved = valid(state.saved);
    known = valid(state.known);
    return words.find(item => item.id === state.last);
  } catch {
    $("notice").textContent = "Không đọc được tiến độ đã lưu. Bạn vẫn có thể học trong phiên này.";
  }
}
function persist() {
  $("savedCount").textContent = saved.size;
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      saved: [...saved], known: [...known], last: current().id
    }));
  } catch {
    $("notice").textContent = "Trình duyệt đang chặn lưu tiến độ. Bạn vẫn có thể học trong phiên này.";
  }
}
function toggle(set, id) {
  if (set.has(id)) set.delete(id);
  else set.add(id);
  persist();
}
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function speak(text) {
  const warn = () => {
    $("notice").textContent = "Chưa phát được âm thanh. Hãy kiểm tra giọng đọc tiếng Anh trên thiết bị.";
  };
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return warn();
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-GB";
  utterance.rate = 0.85;
  utterance.onerror = event => {
    if (!["canceled", "interrupted"].includes(event.error)) warn();
  };
  window.speechSynthesis.speak(utterance);
}

// 3. Hiển thị thẻ và cập nhật danh sách của chủ đề.
const art = new Map([
  ["Sinh hoạt hằng ngày", "morning"], ["Học tập", "study"], ["Đi lại", "travel"]
]);
function updateBookmark(button, item) {
  const active = saved.has(item.id);
  button.setAttribute("aria-pressed", active);
  button.title = (active ? "Bỏ lưu " : "Lưu ") + item.word;
  button.setAttribute("aria-label", button.title);
}
function showFace() {
  $("details").hidden = !flipped;
  $("art").hidden = flipped;
  $("flipText").textContent = flipped ? "Mặt trước" : "Xem nghĩa";
  $("flip").setAttribute("aria-expanded", flipped);
}
function showCard() {
  const item = current();
  flipped = false;
  $("position").replaceChildren(element("b", index + 1), " / " + deck.length);
  const n = Math.min(deck.length, 120);
  $("track").replaceChildren(...Array.from({ length: n }, (_, i) =>
    element("i", "", i < n * (index + 1) / deck.length ? "passed" : "")));
  $("art").src = "./assets/" + (art.get(item.topic) || "study") + ".svg";
  for (const key of ["word", "ipa", "pos", "meaning", "example", "translation"]) {
    $(key).textContent = item[key];
  }
  $("phrase").textContent = item.collocation;
  $("phraseMeaning").textContent = "– " + item.collocationMeaning;
  updateBookmark($("save"), item);
  $("known").setAttribute("aria-pressed", known.has(item.id));
  $("knownText").textContent = known.has(item.id) ? "Bỏ đã nhớ" : "Đã nhớ";
  $("progress").textContent = deck.filter(w => known.has(w.id)).length + "/" + deck.length + " đã nhớ";
  $("list").replaceChildren(...deck.map((word, i) => {
    const done = known.has(word.id);
    const row = element("button", "", done ? "done" : "");
    row.setAttribute("aria-current", i === index);
    row.setAttribute("aria-label", word.word + (done ? ", đã nhớ" : ", chưa nhớ"));
    row.append(element("small", String(i + 1).padStart(2, "0")), word.word,
      icon(done ? "check" : i === index ? "playing" : "circle"));
    row.onclick = () => { go(i); $("word").scrollIntoView({ block: "nearest" }); };
    return row;
  }));
  const selected = $("list").children[index];
  const list = $("list");
  const top = selected.getBoundingClientRect().top - list.getBoundingClientRect().top;
  if (top < 0 || top + selected.offsetHeight > list.clientHeight) list.scrollTop += top;
  showFace();
  persist();
}
function go(to) {
  index = (to + deck.length) % deck.length;
  showCard();
}

// 4. Bộ lọc trong kho từ và danh sách đã lưu.
const normalize = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d");
function showLibrary() {
  const query = normalize($("search").value.trim());
  const results = words.filter(item => (mode !== "saved" || saved.has(item.id)) &&
    normalize([item.word, item.meaning, item.topic, item.collocation].join(" ")).includes(query));
  $("results").textContent = results.length ? results.length + " từ · Chọn một từ để mở thẻ học." :
    mode === "saved" && !saved.size ? "Chọn biểu tượng dấu trang trên thẻ học để lưu từ vào đây." : "Không tìm thấy từ phù hợp.";
  $("entries").replaceChildren(...results.map(item => {
    const row = element("div", "", "entry");
    const open = element("button", "");
    open.append(element("b", item.word), element("span", item.meaning), element("small", item.topic));
    open.onclick = () => {
      chooseTopic(item);
      switchMode("cards");
      window.scrollTo(0, 0);
    };
    const bookmark = element("button", "", "square");
    bookmark.append(icon("save"));
    updateBookmark(bookmark, item);
    bookmark.onclick = () => { toggle(saved, item.id); showLibrary(); };
    row.append(open, bookmark);
    return row;
  }));
}

// 5. Mỗi câu có một đáp án đúng. Ưu tiên các nghĩa khác trong cùng bài.
function startQuiz(items) {
  questions = shuffled(items);
  questionIndex = 0;
  mistakes = [];
  ask();
}
function ask() {
  $("answers").replaceChildren();
  $("feedback").textContent = "";
  $("continue").hidden = true;
  const q = questions[questionIndex];
  if (!q) {
    $("question").replaceChildren(element("h2", (questions.length - mistakes.length) + "/" + questions.length + " câu đúng"),
      element("p", mistakes.length ? "Cần ôn lại " + mistakes.map(x => x.word).join(", ") : "Bạn đã trả lời đúng tất cả các câu!"));
    $("continue").hidden = false;
    $("continue").textContent = mistakes.length ? "Ôn câu sai" : "Làm lại";
    $("continue").onclick = () => startQuiz(mistakes.length ? mistakes : topicWords());
    return;
  }
  $("question").replaceChildren(element("p", `Câu ${questionIndex + 1} / ${questions.length} · Chọn nghĩa tiếng Việt`),
    element("h2", q.word), element("p", q.ipa));
  const pool = [...new Set([...shuffled(topicWords()), ...shuffled(words)].map(w => w.meaning))];
  const others = pool.filter(meaning => meaning !== q.meaning).slice(0, 3);
  if (!others.length) {
    $("feedback").textContent = "Cần ít nhất hai nghĩa khác nhau trong kho để tạo bài trắc nghiệm.";
    return;
  }
  for (const meaning of shuffled([q.meaning, ...others])) {
    const button = element("button", meaning, "outline");
    button.onclick = () => {
      const correct = meaning === q.meaning;
      if (!correct) {
        mistakes.push(q);
        button.classList.add("wrong");
      }
      for (const option of $("answers").children) {
        option.disabled = true;
        if (option.textContent === q.meaning) option.classList.add("correct");
      }
      $("feedback").textContent = (correct ? "Chính xác! " : "Đáp án đúng là “" + q.meaning + "”. ") + q.example;
      $("continue").hidden = false;
      $("continue").textContent = questionIndex + 1 === questions.length ? "Xem kết quả" : "Câu tiếp theo";
      $("continue").onclick = () => { questionIndex++; ask(); };
    };
    $("answers").append(button);
  }
}

// 6. Chuyển chế độ và gắn sự kiện sau khi đọc dữ liệu thành công.
function chooseTopic(item) {
  if (item) topics.value = item.topic;
  deck = topicWords();
  index = item ? deck.indexOf(item) : 0;
}
function switchMode(next) {
  mode = next;
  $("heading").textContent = { cards: "Thẻ từ vựng", quiz: "Trắc nghiệm", library: "Kho từ vựng", saved: "Từ đã lưu" }[mode];
  document.querySelectorAll("[data-mode]").forEach(b => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  $("cards").hidden = mode !== "cards";
  $("quiz").hidden = mode !== "quiz";
  $("library").hidden = mode === "cards" || mode === "quiz";
  document.querySelector(".tools").hidden = !$("library").hidden;
  $("shuffle").hidden = mode !== "cards";
  if (mode === "cards") showCard();
  else if (mode === "quiz") startQuiz(topicWords());
  else {
    $("search").value = "";
    showLibrary();
  }
}
function bindEvents() {
  document.querySelectorAll("[data-mode]").forEach(b => {
    b.onclick = () => { if (mode !== b.dataset.mode) switchMode(b.dataset.mode); };
  });
  topics.onchange = () => { chooseTopic(); switchMode(mode); };
  $("search").oninput = showLibrary;
  $("shuffle").onclick = () => { deck = shuffled(deck); go(0); };
  $("flip").onclick = () => { flipped = !flipped; showFace(); };
  $("prev").onclick = () => go(index - 1);
  $("next").onclick = () => go(index + 1);
  $("known").onclick = () => { toggle(known, current().id); showCard(); };
  $("save").onclick = () => { toggle(saved, current().id); updateBookmark($("save"), current()); };
  $("speak").onclick = () => speak(current().word);
  document.addEventListener("keydown", e => {
    if (mode !== "cards" || e.altKey || e.ctrlKey || e.metaKey || e.target.matches("input, select, textarea")) return;
    if (e.code === "Space" && e.target.closest("button") && e.target.matches(":focus-visible")) return;
    const id = { ArrowLeft: "prev", ArrowRight: "next", Space: "flip", KeyS: "speak" }[e.code];
    if (id) { e.preventDefault(); $(id).click(); }
  });
}
async function init() {
  try {
    words = await loadWords();
    for (const name of new Set(words.map(item => item.topic))) topics.add(new Option(name, name));
    chooseTopic(restore());
    bindEvents();
    $("app").hidden = false;
    $("loading").hidden = true;
    switchMode("cards");
  } catch (error) {
    $("loading").textContent = location.protocol === "file:" ?
      "Hãy mở bằng Live Server hoặc python3 -m http.server 8000 để đọc được tệp JSON." :
      "Không tải được bài học. Kiểm tra data/vocabulary.json rồi tải lại trang. " + error.message;
  }
}
init();
