const MAX_CREDIT = 18;
const SAVE_KEY = "enrollCart";

const state = {
    cart: JSON.parse(localStorage.getItem(SAVE_KEY) ?? "[]"),
    opened: false,
    saving: false,
};

const courseBody = document.querySelector("#course-body");
const cartList = document.querySelector("#cart-list");
const cartTotal = document.querySelector("#cart-total");
const message = document.querySelector("#message");
const failMode = document.querySelector("#fail-mode");

const pickedCourses = () => courses.filter((c) => state.cart.includes(c.code));
const sumCredits = (list) => list.reduce((acc, c) => acc + c.credit, 0);
const isFull = (c) => c.enrolled >= c.capacity;

const save = () => localStorage.setItem(SAVE_KEY, JSON.stringify(state.cart));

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

function renderCourses() {
    courseBody.innerHTML = courses
        .map((c) => {
            const inCart = state.cart.includes(c.code);
            const label = inCart ? "담음" : isFull(c) ? "마감" : "담기";
            return `<tr class="${isFull(c) ? "full" : ""}">
                <td>${c.title}</td>
                <td class="num">${c.credit}</td>
                <td>${c.day} ${c.start}-${c.end}</td>
                <td class="num">${c.enrolled} / ${c.capacity}</td>
                <td><button data-code="${c.code}" ${inCart || isFull(c) ? "disabled" : ""}>${label}</button></td>
            </tr>`;
        })
        .join("");
}

function renderCart() {
    const picked = courses.filter((c) => state.cart.includes(c.code));
    cartList.innerHTML = picked.length
        ? picked.map((c) => `<li>${c.title} (${c.credit}학점) <button data-code="${c.code}">빼기</button></li>`).join("")
        : `<li class="empty">담은 과목이 없습니다</li>`;
    cartTotal.textContent = `${picked.length}과목 · ${sumCredits(picked)} / ${MAX_CREDIT}학점`;
}

function render() {
    renderCourses();
    renderCart();
}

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

courseBody.addEventListener("click", (e) => {
    const code = e.target.dataset.code;
    if (!code) return;
    if (!state.opened) {
        showMessage("아직 신청 기간이 아닙니다", "error");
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
    state.saving = true;
    showMessage("저장 중...", "ok");
    saveToServer([...state.cart, code])
        .then((cart) => {
            state.saving = false;
            state.cart = cart;
            save();
            render();
            showMessage(`담았습니다: ${course.title}`, "ok");
        })
        .catch((err) => {
            state.saving = false;
            showMessage(err.message, "error");
        });
});

cartList.addEventListener("click", (e) => {
    if (state.saving) return;
    const code = e.target.dataset.code;
    if (!code) return;
    state.saving = true;
    showMessage("저장 중...", "ok");
    saveToServer(state.cart.filter((x) => x !== code))
        .then((cart) => {
            state.saving = false;
            state.cart = cart;
            save();
            render();
            showMessage("뺐습니다", "ok");
        })
        .catch((err) => {
            state.saving = false;
            showMessage(err.message, "error");
        });
});

render();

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

const p = new Promise((resolve, reject) => {
    setTimeout(() => {
        const ok = true;
        if(ok) {
            resolve("데이터 로드 성공");
        } else {
            reject(new Error("데이터 로드 실패"));
        }
    }, 1000);
});

p
    .then((result) => console.log(result))
    .catch((error) => console.error(error))
    .finally(() => console.log("작업 종료"));