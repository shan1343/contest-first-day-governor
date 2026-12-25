const $ = id => document.getElementById(id);
let place = 0, name = "", records = [];

function show(id) {
  for (const s of document.querySelectorAll("section")) s.hidden = s.id !== id;
  scrollTo(0, 0);
  const title = document.querySelector("#" + id + " h2");
  if (title) title.focus();
}

function encode(data) {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

function decode(text) {
  const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, c => c.charCodeAt(0))));
}

function add(parent, tag, text, cls) {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  parent.append(e);
  return e;
}

function appoint() {
  const [title, pop] = PLACES[place];
  $("lGen").textContent = records.length + 1 + "대";
  $("lName").textContent = name;
  $("lPlace").textContent = "북한 양강도 " + title;
  $("lPop").textContent = "2008년 인구 " + pop.toLocaleString() + "명";
  $("lTitle").textContent = title + "수에 임함";
  if (title.endsWith("시")) $("lTitle").textContent = title + "장에 임함";
  $("again").hidden = records.length > 0;
  show("letter");
}

function drawBook(readOnly) {
  $("bTitle").textContent = PLACES[place][0] + " 인수인계서";
  const box = $("pages");
  box.replaceChildren();
  records.forEach((r, i) => {
    const page = add(box, "article", "");
    add(page, "h3", i + 1 + "대 " + r.n);
    if (r.a) add(page, "p", "찾은 답: " + r.a, "ans");
    add(page, "p", "첫날 아침 여는 곳: " + r.o);
    add(page, "p", "까닭: " + r.w);
    add(page, "p", "아직 모르는 것: " + r.u, "unk");
    if (r.s) add(page, "cite", "자료: " + r.s);
  });
  $("record").hidden = readOnly;
  $("toStart").hidden = !readOnly;
  $("rTitle").textContent = records.length + 1 + "대 " + name + "의 기록";
  $("answerBox").hidden = records.length === 0;
  $("ans").required = records.length > 0;
  show("book");
}

function handOver() {
  const [title] = PLACES[place], done = records.length >= 7;
  const url = location.href.split("#")[0] + "#" + encode({ p: place, r: records });
  $("hTitle").textContent = done ? "일곱 명의 기록이 끝났습니다" : records.length + "대의 임기가 끝났습니다";
  $("hText").textContent = done ? "마지막 쪽은 비워 둡니다." : "아래 주소를 다음 군수에게 보내면 이어서 쓸 수 있습니다.";
  $("last").hidden = !done;
  $("askBox").hidden = done;
  $("link").value = url;
  $("ask").value = "저는 통일 첫날까지 " + title + "을 맡아 둔 " + records.length + "대입니다.\n아직 모르는 것: " + records.at(-1).u + "\n아는 것이 있으면 알려 주세요. 다음 자리를 맡아 주셔도 좋습니다.";
  if (title.endsWith("시")) $("ask").value = $("ask").value.replace(title + "을", title + "를");
  $("said").textContent = "";
  show("hand");
}

async function copy(id, done) {
  $(id).select();
  try { await navigator.clipboard.writeText($(id).value); }
  catch { document.execCommand("copy"); }
  $("said").textContent = done;
}

function start() {
  place = 0; records = [];
  $("invite").textContent = "통일 첫날 할 일과 아직 모르는 것을 적어 다음 군수에게 넘깁니다. 마지막 후임은 그곳 주민입니다.";
  const hash = location.hash.slice(1);
  if (hash === "sample") {
    place = SAMPLE.p; records = SAMPLE.r;
    return drawBook(true);
  }
  if (hash) {
    try {
      const data = decode(hash);
      if (!PLACES[data.p] || !Array.isArray(data.r)) throw 0;
      place = data.p; records = data.r.slice(0, 7);
      if (records.length === 7) return drawBook(true);
      $("invite").textContent = PLACES[place][0] + "의 " + (records.length + 1) + "대로 지명됐습니다. 별명을 적으면 앞 군수의 기록을 이어받습니다.";
    } catch {
      place = 0; records = [];
      $("invite").textContent = "주소가 잘려서 기록을 읽지 못했습니다. 보낸 사람에게 주소를 다시 받거나 새로 발령받아 주세요.";
    }
  }
  show("start");
}

$("nameForm").onsubmit = e => {
  e.preventDefault();
  name = $("name").value.trim();
  if (!name) return;
  if (!records.length) place = Math.floor(Math.random() * PLACES.length);
  appoint();
};
$("again").onclick = () => { place = (place + 1 + Math.floor(Math.random() * (PLACES.length - 1))) % PLACES.length; appoint(); };
$("open").onclick = () => drawBook(false);
$("record").onsubmit = e => {
  e.preventDefault();
  const r = { n: name, o: $("open1").value.trim(), w: $("why").value.trim(), u: $("unk").value.trim() };
  if (records.length) r.a = $("ans").value.trim();
  records = [...records, r];
  $("record").reset();
  handOver();
};
$("copy").onclick = () => copy("link", "주소를 복사했습니다.");
$("copyAsk").onclick = () => copy("ask", "물음을 복사했습니다.");
$("toStart").onclick = e => { e.preventDefault(); history.replaceState(null, "", location.pathname); start(); };
onhashchange = start;
start();
