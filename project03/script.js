// Nav Menu Layout Toggle Control
const menuToggle = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");
menuToggle.addEventListener("click", () => navLinks.classList.toggle("active"));

// Full-Stack RESTful API Network Wire Layer
const BASE_URL = "http://localhost:3000/users";
const vaultForm = document.getElementById("vault-form");
const usernameInput = document.getElementById("username");
const useremailInput = document.getElementById("useremail");
const emailFieldContainer = document.getElementById("email-field-container");
const editUserIdInput = document.getElementById("edit-user-id");
const formSubmitBtn = document.getElementById("form-submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");
const vaultRecordsWrapper = document.getElementById("vault-records-wrapper");
const logFeedback = document.getElementById("system-feedback-logs");

// 1. READ ACTION: Pull Row Records from Server File Storage
function loadVaultMetrics() {
  fetch(BASE_URL)
    .then((res) => res.json())
    .then((payload) => {
      if (payload.status === "success") {
        vaultRecordsWrapper.innerHTML = "";
        if (payload.data.length === 0) {
          vaultRecordsWrapper.innerHTML =
            '<p style="color:#777; font-size:0.9rem;">The vault structure is empty.</p>';
          return;
        }
        payload.data.forEach((row) => {
          const card = document.createElement("div");
          card.className = "record-card";
          card.innerHTML = `
                        <p><strong>ID:</strong> ${row.id} <span style="margin-left:10px; padding:2px 6px; background:#fff; font-size:0.75rem; border-radius:3px; color:#555;">1:1 Joined</span></p>
                        <p><strong>Name:</strong> ${row.name}</p>
                        <p style="font-size:0.85rem; color:#555;"><strong>Email:</strong> ${row.email}</p>
                        <div class="record-actions">
                            <button class="action-btn-edit" onclick="enableEditMode(${row.id}, '${row.name}')">Modify Name</button>
                            <button class="action-btn-delete" onclick="purgeRecord(${row.id})">Purge Row</button>
                        </div>
                    `;
          vaultRecordsWrapper.appendChild(card);
        });
      }
    })
    .catch(() => {
      vaultRecordsWrapper.innerHTML =
        '<p style="color:red; font-size:0.85rem;">Storage file node offline. Run server.js.</p>';
    });
}

// 2. CREATE & UPDATE ROUTER ACTION: Route payload depending on interface state
vaultForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const targetId = editUserIdInput.value;
  const dataPayload = { name: usernameInput.value };

  if (targetId) {
    // Run SQL UPDATE Pipeline via PUT Verb
    dataPayload.id = targetId;
    fetch(BASE_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataPayload),
    })
      .then((res) => res.json())
      .then((res) => handleApiResponse(res, "Row update complete."));
  } else {
    // Run SQL INSERT Pipeline via POST Verb
    dataPayload.email = useremailInput.value;
    fetch(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dataPayload),
    })
      .then((res) => res.json())
      .then((res) =>
        handleApiResponse(res, "Row inserted into relational space."),
      );
  }
});

// UI State Transformers: Swapping form configuration safely
function enableEditMode(id, currentName) {
  editUserIdInput.value = id;
  usernameInput.value = currentName;
  emailFieldContainer.style.display = "none"; // Email cannot be modified to preserve primary intent
  useremailInput.removeAttribute("required");
  formSubmitBtn.textContent = "Execute SQL Update Actions";
  cancelEditBtn.style.display = "block";
}

cancelEditBtn.addEventListener("click", disableEditMode);

function disableEditMode() {
  editUserIdInput.value = "";
  vaultForm.reset();
  emailFieldContainer.style.display = "block";
  useremailInput.setAttribute("required", "true");
  formSubmitBtn.textContent = "Insert Row Record";
  cancelEditBtn.style.display = "none";
}

// 3. DELETE ACTION: Purge Row Entity from storage arrays
function purgeRecord(id) {
  if (
    confirm(
      `Confirm physical deletion of entity Row ID ${id}? (Cascading constraints will apply)`,
    )
  ) {
    fetch(`${BASE_URL}?id=${id}`, { method: "DELETE" })
      .then((res) => res.json())
      .then((res) =>
        handleApiResponse(res, "Entity purged from storage systems."),
      );
  }
}

// Shared UI pipeline interceptor
function handleApiResponse(res, successMsg) {
  if (res.status === "success") {
    logFeedback.style.color = "green";
    logFeedback.textContent = successMsg;
    disableEditMode();
    loadVaultMetrics();
  } else {
    logFeedback.style.color = "red";
    logFeedback.textContent = `Constraint Failure: ${res.message}`;
  }
}

// System initialization bootstrap
loadVaultMetrics();
