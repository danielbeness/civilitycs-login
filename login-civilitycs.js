import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const form = document.querySelector("#login-form");
const emailField = document.querySelector("#email");
const passwordField = document.querySelector("#password");
const message = document.querySelector("#form-message");
const togglePassword = document.querySelector(".toggle-password");
const logoutButton = document.querySelector("#logout-button");
const submitButton = form.querySelector("[type='submit']");
const submitLabel = submitButton.querySelector("span");

const configured = SUPABASE_URL.startsWith("https://") &&
  !SUPABASE_URL.includes("SEU-PROJETO") &&
  SUPABASE_PUBLISHABLE_KEY.length > 20 &&
  !SUPABASE_PUBLISHABLE_KEY.includes("SUA-CHAVE");

const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

function showMessage(text, success = false) {
  message.style.color = success ? "#a5b4fc" : "";
  message.textContent = text;
}

function setSignedIn(user) {
  if (!user) {
    logoutButton.hidden = true;
    return;
  }
  showMessage(`Acesso validado para ${user.email}.`, true);
  passwordField.value = "";
  logoutButton.hidden = false;
}

togglePassword.addEventListener("click", () => {
  const isVisible = passwordField.type === "text";
  passwordField.type = isVisible ? "password" : "text";
  togglePassword.setAttribute("aria-pressed", String(!isVisible));
  togglePassword.setAttribute("aria-label", isVisible ? "Mostrar senha" : "Ocultar senha");
  passwordField.focus();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showMessage("");

  if (!emailField.value.trim() || !emailField.validity.valid) {
    showMessage("Informe um endereço de e-mail válido.");
    emailField.focus();
    return;
  }

  if (passwordField.value.length < 8) {
    showMessage("A senha deve ter pelo menos 8 caracteres.");
    passwordField.focus();
    return;
  }

  if (!supabase) {
    showMessage("Configure a URL e a chave pública do Supabase em supabase-config.js.");
    return;
  }

  submitButton.disabled = true;
  submitLabel.textContent = "Validando acesso...";

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailField.value.trim(),
      password: passwordField.value
    });

    if (error) {
      showMessage("E-mail ou senha incorretos. Confira os dados e tente novamente.");
      return;
    }

    setSignedIn(data.user);
  } catch {
    showMessage("Não foi possível conectar ao serviço de autenticação. Tente novamente.");
  } finally {
    submitButton.disabled = false;
    submitLabel.textContent = "Entrar na plataforma";
  }
});

form.addEventListener("input", () => showMessage(""));

logoutButton.addEventListener("click", async () => {
  if (!supabase) return;

  logoutButton.disabled = true;
  const { error } = await supabase.auth.signOut();
  logoutButton.disabled = false;

  if (error) {
    showMessage("Não foi possível encerrar a sessão. Tente novamente.");
    return;
  }

  showMessage("Você saiu da sua conta.", true);
  logoutButton.hidden = true;
});

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    if (data.session?.user) setSignedIn(data.session.user);
  });

  supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) logoutButton.hidden = true;
  });
}
