// 수강신청 v1 (1단계 12일차)
import { isOverlap, byStart } from "./time.js";
import { searchAddress } from "./api.js";

const MAX_CREDIT = 18;
const SAVE_KEY = "enrollCart";

// 개설 과목: 서버(courses.json)에서 받아 온다. 처음에는 빈 배열
let courses = [];

// 1. 상태: 담은 과목의 code 목록 (9. 저장해 둔 것이 있으면 꺼낸다)
const state = {
  cart: JSON.parse(localStorage.getItem(SAVE_KEY) ?? "[]"),
  opened: false,
  saving: false,
  loading: true,
  loadError: "",
  address: "",
  query: "",
};

const courseBody = document.querySelector("#course-body");
const searchInput = document.querySelector("#search");
const timetable = document.querySelector("#timetable");
const cartList = document.querySelector("#cart-list");
const cartTotal = document.querySelector("#cart-total");
const message = document.querySelector("#message");
const failMode = document.querySelector("#fail-mode");
const addrForm = document.querySelector("#addr-form");
const addrKeyword = document.querySelector("#addr-keyword");
const addrList = document.querySelector("#addr-list");
const addrPicked = document.querySelector("#addr-picked");
const applyForm = document.querySelector("#apply-form");
const applyName = document.querySelector("#apply-name");
const applyDetail = document.querySelector("#apply-detail");
const applyResult = document.querySelector("#apply-result");
const postMode = document.querySelector("#post-mode");

const pickedCourses = () => courses.filter((c) => state.cart.includes(c.code));
const sumCredits = (list) => list.reduce((acc, c) => acc + c.credit, 0);
const isFull = (c) => c.enrolled >= c.capacity;



// 담은 과목 가운데 이 과목과 시간이 겹치는 것 (없으면 undefined)
const clashWith = (course) =>
  pickedCourses()
    .filter((c) => c.code !== course.code)
    .find((c) => isOverlap(c, course));

// 내 시간표의 요일 순서
const DAYS = ["월", "화", "수", "목", "금"];

// 요일별로 묶기: { 월: [과목 객체, …], 수: [과목 객체] } (6일차 reduce)
const groupByDay = (list) =>
  list.reduce((acc, c) => {
    if (!acc[c.day]) acc[c.day] = [];
    acc[c.day].push(c);
    return acc;
  }, {});

// 9. 저장: 바꿀 때마다 localStorage에
const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(state.cart));

// 서버에 저장하는 척: 1초 뒤에 성공(resolve) 또는 실패(reject)
function saveToServer(cart) {
  const p = new Promise((resolve, reject) => {
    setTimeout(() => {
      if (failMode.checked) {
        reject(new Error("서버에 저장하지 못했습니다"));
        return;
      }
      resolve(cart);
    }, 1000);
  });
  return p;
}

// 개설 과목 불러오기: courses.json을 요청하고, 받은 배열로 다시 그린다
async function loadCourses() {
  try {
    const response = await fetch("data/courses.json");
    if (!response.ok) {
      throw new Error(`상태 코드 ${response.status}`);
    }
    courses = await response.json();
  } catch (err) {
    state.loadError = `과목을 불러오지 못했습니다 (${err.message})`;
  } finally {
    state.loading = false;
    render();
  }
}

// 도로명주소 검색 API (행정안전부): 검색어로 주소 목록을 받아 온다

// 표 안에 안내 한 줄: 칸 다섯 개를 하나로 합친다(colspan)
const noticeRow = (text, kind) =>
  `<tr><td colspan="5" class="${kind}">${text}</td></tr>`;

// 2. 개설 과목 표 (8. 마감 표시)
function renderCourses() {
  if (state.loading) {
    courseBody.innerHTML = noticeRow("과목을 불러오는 중…", "empty");
    return;
  }
  if (state.loadError) {
    courseBody.innerHTML = noticeRow(state.loadError, "load-error");
    return;
  }
  if (courses.length === 0) {
    courseBody.innerHTML = noticeRow("개설 과목이 없습니다", "empty");
    return;
  }
  const shown = courses.filter((c) => c.title.includes(state.query));
  if (shown.length === 0) {
    courseBody.innerHTML = noticeRow("찾는 과목이 없습니다", "empty");
    return;
  }
  courseBody.innerHTML = shown
    .map((c) => {
      const inCart = state.cart.includes(c.code);
      const label = inCart ? "담음" : isFull(c) ? "마감" : "담기";
      const clash = !inCart && clashWith(c);
      const tag = clash ? ' <span class="clash">겹침</span>' : "";
      return `<tr class="${isFull(c) ? "full" : ""}">
        <td>${c.title}</td>
        <td class="num">${c.credit}</td>
        <td>${c.day} ${c.start}-${c.end}${tag}</td>
        <td class="num">${c.enrolled} / ${c.capacity}</td>
        <td><button data-code="${c.code}" ${inCart || isFull(c) ? "disabled" : ""}>${label}</button></td>
      </tr>`;
    })
    .join("");
}

// 3. 담은 과목과 학점 합계 (5. 빼기 버튼)
function renderCart() {
  const picked = pickedCourses();
  cartList.innerHTML = picked.length
    ? picked.map((c) => `<li>${c.title} (${c.credit}학점) <button data-code="${c.code}">빼기</button></li>`).join("")
    : '<li class="empty">담은 과목이 없습니다</li>';
  cartTotal.textContent = `${picked.length}과목 · ${sumCredits(picked)} / ${MAX_CREDIT}학점`;
}

// 시간표 칸 하나: 시각과 과목 이름
const slotItem = (c) =>
  `<div class="slot">${c.start}-${c.end}<br>${c.title}</div>`;

// 내 시간표: 요일 다섯 칸, 칸 안은 시작이 이른 순서
function renderTimetable() {
  const picked = pickedCourses();
  if (picked.length === 0) {
    timetable.innerHTML = '<p class="empty">과목을 담으면 요일별로 보입니다</p>';
    return;
  }
  const byDay = groupByDay(picked);
  timetable.innerHTML = DAYS.map((d) => {
    const slots = (byDay[d] ?? [])
      .sort(byStart)
      .map(slotItem)
      .join("");
    return `<div class="day"><h3>${d}</h3>${slots}</div>`;
  }).join("");
}

function render() {
  renderCourses();
  renderCart();
  renderTimetable();
}

// 6. 안내 메시지: 바로 보여 주고, 지우는 일은 2초 뒤로 맡긴다 (11일차 따라 치기 10)
let messageId;
function showMessage(text, kind) {
  message.textContent = text;
  message.classList.remove("ok", "error");
  message.classList.add(kind);
  clearTimeout(messageId);
  messageId = setTimeout(() => {
    message.textContent = "";
  }, 2000);
}

// 4. 담기 (7. 18학점, 8. 마감 검사)
courseBody.addEventListener("click", async (e) => {
  const code = e.target.dataset.code;
  if (!code) return;
  if (!state.opened) {
    showMessage("아직 신청 시간이 아닙니다", "error");
    return;
  }
  if (state.saving) return;
  if (state.cart.includes(code)) return;
  const course = courses.find((c) => c.code === code);
  if (isFull(course)) return;
  if (sumCredits(pickedCourses()) + course.credit > MAX_CREDIT) {
    showMessage(`${MAX_CREDIT}학점을 넘을 수 없습니다`, "error");
    return;
  }
  const clash = clashWith(course);
  if (clash) {
    showMessage(`시간이 겹칩니다: ${clash.title}`, "error");
    return;
  }
  state.saving = true;
  showMessage("저장 중…", "ok");
  try {
    const cart = await saveToServer([...state.cart, code]);
    state.cart = cart;
    save();
    render();
    showMessage(`담았습니다: ${course.title}`, "ok");
  } catch (err) {
    showMessage(err.message, "error");
  } finally {
    state.saving = false;
  }
});

// 과목 찾기: 글자를 칠 때마다 검색어를 상태에 담고 표를 다시 그린다
searchInput.addEventListener("input", () => {
  state.query = searchInput.value.trim();
  renderCourses();
});

// 5. 빼기
cartList.addEventListener("click", async (e) => {
  const code = e.target.dataset.code;
  if (!code) return;
  if (state.saving) return;
  state.saving = true;
  showMessage("저장 중…", "ok");
  try {
    const list = state.cart.filter((x) => x !== code);
    const cart = await saveToServer(list);
    state.cart = cart;
    save();
    render();
    showMessage("뺐습니다", "ok");
  } catch (err) {
    showMessage(err.message, "error");
  } finally {
    state.saving = false;
  }
});

// 주소 한 줄: 누르면 고른다 (2-4)
const addrItem = (a) =>
  `<li data-addr="${a.roadAddr}">${a.zipNo} ${a.roadAddr}</li>`;

// 주소 찾기: 검색어로 목록을 받아 그린다
async function findAddress() {
  addrList.innerHTML = '<li class="empty">찾는 중…</li>';
  try {
    const list = await searchAddress(addrKeyword.value.trim());
    addrList.innerHTML = list.length
      ? list.map(addrItem).join("")
      : '<li class="empty">찾는 주소가 없습니다</li>';
  } catch (err) {
    addrList.innerHTML = `<li class="error">${err.message}</li>`;
  }
}

// Enter · 주소 찾기 버튼: 새로고침을 막고 찾는다
addrForm.addEventListener("submit", (e) => {
  e.preventDefault();
  findAddress();
});

// 칠 때마다 찾기: 앞의 예약을 지우고, 멈춘 지 0.4초 뒤에 한 번만 찾는다
let findId;
addrKeyword.addEventListener("input", () => {
  clearTimeout(findId);
  if (addrKeyword.value.trim().length < 2) return;
  findId = setTimeout(findAddress, 400);
});

// 목록에서 고르기: 누른 줄의 주소를 신청서에 넣는다
addrList.addEventListener("click", (e) => {
  const addr = e.target.dataset.addr;
  if (!addr) return;
  state.address = addr;
  addrPicked.textContent = addr;
  addrList.innerHTML = "";
});

// 신청서 결과 글자 (지우지 않고 남겨 둔다)
function showApply(text, kind) {
  applyResult.textContent = text;
  applyResult.classList.remove("ok", "error");
  applyResult.classList.add(kind);
}

// 서버가 알려 준 실패: 상태 코드마다 안내 문구
const FAIL_TEXT = {
  400: "보낸 내용이 올바르지 않습니다",
  409: "이미 신청했습니다",
  500: "서버에 문제가 생겼습니다. 잠시 뒤 다시 보내 주세요",
};

// 신청서 보내기: 담은 과목 · 주소를 확인하고 보낼 객체를 만든다
applyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (state.cart.length === 0 || !state.address) {
    showApply("과목을 담고 주소를 골라 주세요", "error");
    return;
  }
  const form = {
    name: applyName.value.trim(),
    address: `${state.address} ${applyDetail.value.trim()}`.trim(),
    courses: state.cart,
  };
  showApply("보내는 중…", "ok");
  try {
    const response = await fetch(`https://httpbin.org/${postMode.value}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (!response.ok) {
      const why = FAIL_TEXT[response.status]
        ?? `상태 코드 ${response.status}`;
      throw new Error(why);
    }
    const data = await response.json();
    const sent = data.json;
    showApply(`접수되었습니다: ${sent.name}님`, "ok");
  } catch (err) {
    showApply(`보내지 못했습니다 (${err.message})`, "error");
  }
});

render();
loadCourses();

// 신청 시작 카운트다운: 1초마다 줄이고, 0이 되면 멈춘다
const countdown = document.querySelector("#countdown");
let left = 3;
countdown.textContent = `신청 시작까지 ${left}초`;
const countdownId = setInterval(() => {
  left = left - 1;
  if (left > 0) {
    countdown.textContent = `신청 시작까지 ${left}초`;
    return;
  }
  clearInterval(countdownId);
  countdown.textContent = "신청이 시작되었습니다";
  state.opened = true;
}, 1000);
