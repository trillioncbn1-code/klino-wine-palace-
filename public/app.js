const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");
const form = document.querySelector("#inquiry-form");
const statusMessage = document.querySelector("#form-status");

document.querySelector("#year").textContent = new Date().getFullYear();

let localToday;
if (form) {
  const today = new Date();
  localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  form.elements.date.min = localToday;
}

menuButton.addEventListener("click", () => {
  const isOpen = menuButton.getAttribute("aria-expanded") === "true";
  menuButton.setAttribute("aria-expanded", String(!isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  navigation.classList.toggle("is-open", !isOpen);
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    navigation.classList.remove("is-open");
  }
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  statusMessage.textContent = "";
  statusMessage.classList.remove("error");

  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");

  try {
    const response = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "We couldn't send your request. Please try again.");
    }
    statusMessage.textContent = result.message;
    form.reset();
    form.elements.guests.value = "2";
    form.elements.date.min = localToday;
  } catch (error) {
    statusMessage.textContent = error.message || "We couldn't reach the winery. Please try again.";
    statusMessage.classList.add("error");
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
  }
});
