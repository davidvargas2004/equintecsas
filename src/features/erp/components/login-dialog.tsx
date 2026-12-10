"use client";

import { FormEvent, useState } from "react";
import { AuthSession, apiRequest } from "../lib/api-client";

type Props = {
  onClose: () => void;
  onLogin: (session: AuthSession) => void;
};

export function LoginDialog({ onClose, onLogin }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await apiRequest<AuthSession>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onLogin(session);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dialog-backdrop">
      <section className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <div className="dialog-heading">
          <div>
            <h2 id="login-title">Iniciar sesión</h2>
            <p>Usa tu cuenta de Equintec para habilitar acciones protegidas.</p>
          </div>
          <button className="dialog-close" type="button" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <form className="dialog-form" onSubmit={submit}>
          <label>
            Correo electrónico
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Contraseña
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
            <button className="button button-primary" type="submit" disabled={submitting}>
              {submitting ? "Ingresando..." : "Iniciar sesión"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
