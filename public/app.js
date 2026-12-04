const notice = document.querySelector("#notice");
const authView = document.querySelector("#auth-view");
const workspace = document.querySelector("#workspace");
const userList = document.querySelector("#user-list");
const tokenKey = "portanov_session_token";

function showNotice(message, type = "success") {
  notice.textContent = message;
  notice.dataset.type = type;
  notice.hidden = false;
}

function setAuthenticated(authenticated) {
  authView.hidden = authenticated;
  workspace.hidden = !authenticated;
}

const REQUEST_TIMEOUT_MS = 30000;

async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = sessionStorage.getItem(tokenKey);

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { ...headers, ...options.headers },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    if (error.name === "TimeoutError") {
      throw new Error("El servidor tardó demasiado en responder. Inténtalo de nuevo.");
    }
    throw new Error("No se pudo conectar con el servidor.");
  }

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.message || `La solicitud falló (${response.status}).`);
  }

  return body;
}

async function withPendingButton(form, action) {
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  try {
    await action();
  } finally {
    button.disabled = false;
  }
}

function createButton(label, className, testId, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `button ${className}`;
  button.textContent = label;
  button.dataset.testid = testId;
  button.addEventListener("click", onClick);
  return button;
}

function createUserRow(user) {
  const row = document.createElement("article");
  row.className = "user-row";
  row.dataset.testid = `user-row-${user.id}`;

  const details = document.createElement("div");
  const name = document.createElement("p");
  name.className = "user-name";
  name.textContent = `${user.name || ""} ${user.lastname || ""}`.trim() || "Sin nombre";
  const email = document.createElement("p");
  email.className = "user-email";
  email.textContent = user.email;
  details.append(name, email);

  const actions = document.createElement("div");
  actions.className = "user-actions";
  const editForm = document.createElement("form");
  editForm.className = "edit-form";
  editForm.hidden = true;
  editForm.dataset.testid = `edit-form-${user.id}`;

  const nameInput = document.createElement("input");
  nameInput.value = user.name || "";
  nameInput.setAttribute("aria-label", "Nombre");
  nameInput.dataset.testid = `edit-name-${user.id}`;
  nameInput.required = true;

  const lastnameInput = document.createElement("input");
  lastnameInput.value = user.lastname || "";
  lastnameInput.setAttribute("aria-label", "Apellido");
  lastnameInput.dataset.testid = `edit-lastname-${user.id}`;
  lastnameInput.required = true;

  const editActions = document.createElement("div");
  editActions.className = "edit-actions";
  const saveButton = document.createElement("button");
  saveButton.className = "button button-primary";
  saveButton.type = "submit";
  saveButton.textContent = "Guardar";
  saveButton.dataset.testid = `save-user-${user.id}`;
  const cancelButton = createButton("Cancelar", "button-quiet", `cancel-edit-${user.id}`, () => {
    editForm.hidden = true;
  });
  editActions.append(saveButton, cancelButton);
  editForm.append(nameInput, lastnameInput, editActions);

  const editButton = createButton("Editar", "button-quiet", `edit-user-${user.id}`, () => {
    editForm.hidden = false;
    nameInput.focus();
  });
  editForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await request(`/api/users/${encodeURIComponent(user.id)}`, {
        method: "PUT",
        body: JSON.stringify({ name: nameInput.value.trim(), lastname: lastnameInput.value.trim() }),
      });
      await loadUsers();
      showNotice("Los datos del usuario se actualizaron.");
    } catch (error) {
      showNotice(error.message, "error");
    }
  });

  const deleteButton = createButton("Eliminar", "button-danger", `delete-user-${user.id}`, async () => {
    if (!window.confirm(`¿Eliminar la cuenta de ${user.email}?`)) {
      return;
    }

    try {
      await request(`/api/users/${encodeURIComponent(user.id)}`, { method: "DELETE" });
      await loadUsers();
      showNotice("Usuario eliminado.");
    } catch (error) {
      showNotice(error.message, "error");
    }
  });

  actions.append(editButton, deleteButton);
  const content = document.createElement("div");
  content.className = "user-content";
  content.append(details, editForm);
  row.append(content, actions);
  return row;
}

async function loadUsers() {
  const users = await request("/api/users");
  if (!Array.isArray(users)) {
    throw new Error("La respuesta del servidor no contiene una lista de usuarios.");
  }

  userList.replaceChildren();
  if (users.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Todavía no hay cuentas registradas.";
    userList.append(empty);
    return;
  }

  users.forEach((user) => userList.append(createUserRow(user)));
}

document.querySelector("#register-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);

  await withPendingButton(form, async () => {
    try {
      await request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      form.reset();
      showNotice("Cuenta creada. Inicia sesión con tu correo y contraseña.");
    } catch (error) {
      showNotice(error.message, "error");
    }
  });
});

document.querySelector("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);

  await withPendingButton(form, async () => {
    try {
      const result = await request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      sessionStorage.setItem(tokenKey, result.token);
      setAuthenticated(true);
      await loadUsers();
      showNotice("Sesión iniciada correctamente.");
    } catch (error) {
      sessionStorage.removeItem(tokenKey);
      setAuthenticated(false);
      showNotice(error.message, "error");
    }
  });
});

document.querySelector("#logout-button").addEventListener("click", () => {
  sessionStorage.removeItem(tokenKey);
  userList.replaceChildren();
  setAuthenticated(false);
  showNotice("Sesión cerrada.");
});

if (sessionStorage.getItem(tokenKey)) {
  setAuthenticated(true);
  loadUsers().catch((error) => {
    sessionStorage.removeItem(tokenKey);
    setAuthenticated(false);
    showNotice(error.message, "error");
  });
}
