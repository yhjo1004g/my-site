const courseBody = document.querySelector("#course-body");
const panel = document.querySelector("#panel");
const cartList = document.querySelector("#cart-list");
const cartTotal = document.querySelector("#cart-total");
const message = document.querySelector("#message");

const state = { cart: [] };

function renderCourses() {
    courseBody.innerHTML = courses
        .map((c) => {
            const label = state.cart.includes(c.code) ? "담음" : "담기";
            return `<tr>
                <td>${c.title}</td>
                <td>${c.credit}</td>
                <td>${c.day}${c.start}${c.end}</td>
                <td>${c.enrolled}/${c.capacity}</td>
                <td>
                <button data-code="${c.code}">${label}
                </button>
                </td>
            </tr>`;
        })
        .join("");
}

function renderCart() {
    const picked = courses.filter((c) => state.cart.includes(c.code));

    cartList.innerHTML = picked
        .map((c) => `<li>${c.title} (${c.credit}학점)</li>`)
        .join("");

    const total = picked.reduce((sum, c) => sum + c.credit, 0);
    const n = state.cart.length;
    cartTotal.textContent = n
        ? `${n}과목  · ${total}학점`
        : "담은 과목이 없습니다";
}

function render() {
    renderCourses();
    renderCart();
}

courseBody.addEventListener("click", (e) => {
    const code = e.target.dataset.code;
    if (!code) return;
    const course = courses.find((c) => c.code === code);
    const isFull = course.enrolled >= course.capacity;
    console.log("마감?", isFull && "마감");
    isFull && console.log(`${course.title}: 마감된 과목입니다`);
    if (isFull) return;
    if (state.cart.includes(code)) return;
    state.cart = [...state.cart, code];
    render();
    message.textContent = `담았습니다: ${course.title}`;
    setTimeout(() => {
        message.textContent = "";
    }, 2000);
    
});
 
function showMessage(text, kind) {
  message.textContent = text;
  message.classList.remove("ok", "error");
  message.classList.add(kind);
  setTimeout(() => { 
    toast.textContent = "";
    }, 2000); 
}

nameBtn.addEventListener("click", () => {
    const name = nameInput.value.trim();
    saveLog.innerHTML = "";
    addLog("1. 저장을 요청했다");
    setTimeout(() => {
        localStorage.setItem("userName", name);
        showGreeting();
        addLog("2. 1초 뒤: 저장되었습니다");
    }, 1000);
    addLog("3. 다음 줄: 기다리지 않고 바로 실행된다");
    setTimeout(() => {
        addLog("4. 0초 뒤: 함수가 끝난 다음");
    }, 0);
    addLog("5. 함수의 마지막 줄");
});

render();