// 배우고 싶은 기술 목록을 배열 + map으로 그린다
const skills = ["JavaScript", "React", "Java", "Spring Boot", "Oracle"];

document.querySelector("#skills").innerHTML =
  skills.map((skill) => `<li>${skill}</li>`).join("");

// 10일차: 상태(state) + render() 로 기술 목록 관리
const state = {
  skills: ["JavaScript", "React", "Java", "Spring Boot", "Oracle"],
};

const skillList = document.querySelector("#skills");
const skillForm = document.querySelector("#skill-form");
const skillInput = document.querySelector("#skill-input");
const skillMsg = document.querySelector("#skill-msg");

// 목록 전체를 state 기준으로 다시 그린다
function render() {
  skillList.innerHTML = "";
  state.skills.forEach((s) => {
    const li = document.createElement("li");
    li.textContent = s;          // 사용자가 친 글자이므로 textContent
    skillList.append(li);
  });
}

skillForm.addEventListener("submit", (e) => {
  e.preventDefault();                       // 새로고침 막기
  const skill = skillInput.value.trim();    // 앞뒤 공백 제거
  if (skill === "") {
    skillMsg.textContent = "기술 이름을 입력하세요";
    return;
  }
  if (state.skills.includes(skill)) {
    skillMsg.textContent = "이미 있는 기술입니다";
    return;
  }
  state.skills = [...state.skills, skill];  // 새 배열로 추가
  skillMsg.textContent = "";                // 메시지 지우기
  skillForm.reset();                        // 입력 칸 비우기
  render();
});

render();   // 맨 처음 한 번
