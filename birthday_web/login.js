const PASSWORD = "25012006";
const MAX_LENGTH = 8;

const card = document.getElementById("loginCard");
const passwordInput = document.getElementById("password");
const pinSlotsContainer = document.getElementById("pinSlots");
const toggleBtn = document.getElementById("toggleBtn");
const errorEl = document.getElementById("error");
const keypad = document.getElementById("keypad");

let isRevealed = false;

function renderPinSlots() {
  const value = passwordInput.value;
  pinSlotsContainer.innerHTML = "";

  for (let i = 0; i < MAX_LENGTH; i++) {
    if (i === 2 || i === 4) {
      const divider = document.createElement("span");
      divider.className = "pin-divider";
      divider.textContent = "/";
      pinSlotsContainer.appendChild(divider);
    }

    const slot = document.createElement("span");
    slot.className = "pin-slot" + (i < value.length ? " filled" : "");
    slot.textContent = i < value.length ? (isRevealed ? value[i] : "•") : "";
    pinSlotsContainer.appendChild(slot);
  }
}

function clearError() {
  if (errorEl.textContent) {
    errorEl.textContent = "";
  }
}

function appendDigit(digit) {
  if (passwordInput.value.length >= MAX_LENGTH) return;
  clearError();
  passwordInput.value += digit;
  renderPinSlots();
}

function deleteDigit() {
  if (!passwordInput.value.length) return;
  clearError();
  passwordInput.value = passwordInput.value.slice(0, -1);
  renderPinSlots();
}

function triggerError(message) {
  errorEl.textContent = message;
  card.classList.remove("shake");
  void card.offsetWidth; // restart CSS shake animation
  card.classList.add("shake");
}

function verifyPassword() {
  const current = passwordInput.value;

  if (current.length < MAX_LENGTH) {
    triggerError("Vui lòng nhập đủ 8 chữ số ngày sinh.");
    return;
  }

  if (current === PASSWORD) {
    errorEl.textContent = "";
    card.classList.add("unlocking");
    setTimeout(() => {
      window.location.href = "birthday.html";
    }, 280);
    return;
  }

  triggerError("Ngày sinh chưa chính xác, thử lại nhé!");
  passwordInput.value = "";
  renderPinSlots();
}

toggleBtn.addEventListener("click", () => {
  isRevealed = !isRevealed;
  passwordInput.type = isRevealed ? "text" : "password";
  toggleBtn.textContent = isRevealed ? "♥" : "♡";
  toggleBtn.setAttribute("aria-pressed", String(isRevealed));
  toggleBtn.setAttribute("aria-label", isRevealed ? "Ẩn mật khẩu" : "Hiện mật khẩu");
  renderPinSlots();
});

keypad.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.num) {
    appendDigit(btn.dataset.num);
  } else if (btn.dataset.action === "delete") {
    deleteDigit();
  } else if (btn.dataset.action === "submit") {
    verifyPassword();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key >= "0" && e.key <= "9") {
    appendDigit(e.key);
  } else if (e.key === "Backspace") {
    deleteDigit();
  } else if (e.key === "Enter") {
    verifyPassword();
  }
});

renderPinSlots();