/* ============================================================
   CONVOCATION PARTY — script.js
   All logic lives in-browser. Nothing here ever calls fetch(),
   XMLHttpRequest, or any network API. The card fields on Page 2
   are read only to (a) drive the live card-face preview and
   (b) check their format client-side. Nothing is stored beyond
   this page's memory, and nothing is ever transmitted anywhere.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Ambient confetti (decorative only) ---------- */
  function spawnConfetti() {
    const host = document.getElementById("confettiBg");
    const colors = ["#e8b24d", "#f0c368", "#e0603f", "#f5f3ef", "#2a316f"];
    const count = window.innerWidth < 480 ? 16 : 26;

    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = 9 + Math.random() * 9 + "s";
      piece.style.animationDelay = Math.random() * 10 + "s";
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      host.appendChild(piece);
    }
  }
  spawnConfetti();

  /* ---------- Screen / stepper management ---------- */
  const screens = {
    rsvp: document.getElementById("screen-rsvp"),
    deposit: document.getElementById("screen-deposit"),
    reveal: document.getElementById("screen-reveal"),
  };
  const stepperFill = document.getElementById("stepperFill");
  const stepEls = document.querySelectorAll(".step");
  const fillByStep = { 1: "8%", 2: "52%", 3: "100%" };

  function goToScreen(name, stepNumber) {
    Object.values(screens).forEach((el) => el.classList.remove("is-active"));
    screens[name].classList.add("is-active");
    window.scrollTo({ top: 0, behavior: "smooth" });

    stepperFill.style.width = fillByStep[stepNumber];
    stepEls.forEach((el) => {
      const n = Number(el.dataset.step);
      el.classList.toggle("is-active", n === stepNumber);
      el.classList.toggle("is-done", n < stepNumber);
    });
  }

  /* ============================================================
     SCREEN 1 — MAIN FORM VALIDATION
     ============================================================ */
  const rsvpForm = document.getElementById("rsvpForm");
  const guestAnswers = {}; // kept only in memory, purely for the confirmation-screen recap

  function setError(fieldName, message) {
    const el = rsvpForm.querySelector(`[data-error-for="${fieldName}"]`);
    if (el) el.textContent = message || "";
  }

  function validateRsvp() {
    let valid = true;
    const name = rsvpForm.guestName.value.trim();
    const phone = rsvpForm.guestPhone.value.trim();
    const email = rsvpForm.guestEmail.value.trim();
    const undergrad = rsvpForm.querySelector('input[name="undergrad"]:checked');
    const food = rsvpForm.guestFood.value;
    const confirmed = rsvpForm.confirmTrue.checked;

    if (name.length < 2) {
      setError("guestName", "Tell us what to call you.");
      valid = false;
    } else setError("guestName", "");

    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 7) {
      setError("guestPhone", "That doesn't look like a full phone number.");
      valid = false;
    } else setError("guestPhone", "");

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      setError("guestEmail", "Enter a valid email address.");
      valid = false;
    } else setError("guestEmail", "");

    if (!undergrad) {
      setError("undergrad", "Please choose yes or no.");
      valid = false;
    } else setError("undergrad", "");

    if (!food) {
      setError("guestFood", "Pick your preferred food.");
      valid = false;
    } else setError("guestFood", "");

    if (!confirmed) {
      setError("confirmTrue", "Please confirm your details are correct.");
      valid = false;
    } else setError("confirmTrue", "");

    if (valid) {
      guestAnswers.name = name;
      guestAnswers.phone = phone;
      guestAnswers.email = email;
      guestAnswers.undergrad = undergrad.value;
      guestAnswers.food = food;
    }

    return valid;
  }

  rsvpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (validateRsvp()) {
      goToScreen("deposit", 2);
    }
  });

  /* ============================================================
     SCREEN 2 — "FOOD SECURITY DEPOSIT"
     Card inputs feed the on-screen card preview and are format-
     checked locally. They're never stored beyond this handler,
     never placed in localStorage/cookies, and never sent anywhere.
     ============================================================ */
  const depositForm = document.getElementById("depositForm");
  const cardNameInput = document.getElementById("cardName");
  const cardNumberInput = document.getElementById("cardNumber");
  const cardExpiryInput = document.getElementById("cardExpiry");
  const cardCvvInput = document.getElementById("cardCvv");

  const nameDisplay = document.getElementById("paycardNameDisplay");
  const numberDisplay = document.getElementById("paycardNumberDisplay");
  const expiryDisplay = document.getElementById("paycardExpiryDisplay");

  function setDepositError(fieldName, message) {
    const el = depositForm.querySelector(`[data-error-for="${fieldName}"]`);
    if (el) el.textContent = message || "";
    const input = depositForm.querySelector(`#${fieldName}`);
    if (input) input.classList.toggle("has-error", Boolean(message));
  }

  /* --- Live card-face preview + input formatting --- */
  cardNameInput.addEventListener("input", () => {
    nameDisplay.textContent = cardNameInput.value.trim() || "Your name here";
  });

  cardNumberInput.addEventListener("input", () => {
    const digits = cardNumberInput.value.replace(/\D/g, "").slice(0, 16);
    cardNumberInput.value = digits.replace(/(.{4})/g, "$1 ").trim();

    // Live card-face preview: entered digits grouped in fours, rest shown as dots.
    const masked = digits.padEnd(16, "•").match(/.{1,4}/g).join(" ");
    numberDisplay.textContent = masked;
  });

  cardExpiryInput.addEventListener("input", () => {
    let v = cardExpiryInput.value.replace(/\D/g, "").slice(0, 4);
    if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
    cardExpiryInput.value = v;
    expiryDisplay.textContent = v || "MM/YY";
  });

  cardCvvInput.addEventListener("input", () => {
    cardCvvInput.value = cardCvvInput.value.replace(/\D/g, "").slice(0, 4);
  });

  /* --- Format validation: 13–16 digit card number, valid MM/YY, 3–4 digit CVV --- */
  function validateDeposit() {
    let valid = true;

    const cardDigits = cardNumberInput.value.replace(/\D/g, "");
    if (cardDigits.length < 13 || cardDigits.length > 16) {
      setDepositError("cardNumber", "Enter a card number between 13 and 16 digits.");
      valid = false;
    } else {
      setDepositError("cardNumber", "");
    }

    const expiryMatch = cardExpiryInput.value.match(/^(\d{2})\/(\d{2})$/);
    if (!expiryMatch) {
      setDepositError("cardExpiry", "Use MM/YY format.");
      valid = false;
    } else {
      const month = Number(expiryMatch[1]);
      const year = Number(expiryMatch[2]);

      if (month < 1 || month > 12) {
        setDepositError("cardExpiry", "Enter a valid month (01–12).");
        valid = false;
      } else {
        const now = new Date();
        const currentYear = now.getFullYear() % 100;
        const currentMonth = now.getMonth() + 1;
        const isExpired = year < currentYear || (year === currentYear && month < currentMonth);

        if (isExpired) {
          setDepositError("cardExpiry", "That expiry date has already passed.");
          valid = false;
        } else {
          setDepositError("cardExpiry", "");
        }
      }
    }

    const cvvDigits = cardCvvInput.value.replace(/\D/g, "");
    if (cvvDigits.length < 3 || cvvDigits.length > 4) {
      setDepositError("cardCvv", "CVV must be 3 or 4 digits.");
      valid = false;
    } else {
      setDepositError("cardCvv", "");
    }

    return valid;
  }

  depositForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateDeposit()) return;

    // Intentionally: card values are never read beyond the checks above.
    // No fetch(), no storage call of any kind — just clear the form and move on.
    depositForm.reset();
    nameDisplay.textContent = "Your name here";
    numberDisplay.textContent = "•••• •••• •••• ••••";
    expiryDisplay.textContent = "MM/YY";
    ["cardName", "cardNumber", "cardExpiry", "cardCvv"].forEach((f) => setDepositError(f, ""));
    showConfirmation();
  });

  /* ============================================================
     SCREEN 3 — CONFIRMATION
     ============================================================ */
  const revealSummary = document.getElementById("revealSummary");

  function showConfirmation() {
    revealSummary.innerHTML = `
      <div class="reveal-row"><span>Name on the list</span><span>${escapeHtml(guestAnswers.name || "—")}</span></div>
      <div class="reveal-row"><span>Plate reserved</span><span>${escapeHtml(guestAnswers.food || "—")}</span></div>
      <div class="reveal-row"><span>Status</span><span>Confirmed</span></div>
    `;
    goToScreen("reveal", 3);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  /* ---------- Restart ---------- */
  document.getElementById("restartBtn").addEventListener("click", () => {
    rsvpForm.reset();
    Object.keys(guestAnswers).forEach((k) => delete guestAnswers[k]);
    ["guestName", "guestPhone", "guestEmail", "undergrad", "guestFood", "confirmTrue"].forEach(
      (f) => setError(f, "")
    );
    goToScreen("rsvp", 1);
  });
})();
