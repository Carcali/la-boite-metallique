"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { login } from "@/lib/session/actions";
import type { LoginState } from "@/lib/session/validation";

import styles from "./login-form.module.scss";

const initialState: LoginState = {};

export function LoginForm() {
  // state: what the action returned last time (errors, typed email).
  // isPending: true while the action runs on the server.
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <form action={formAction} className={styles.form} noValidate>
      <h1 className={styles.title}>Connexion</h1>

      {state.formError && (
        <p role="alert" className={styles.formError}>
          {state.formError}
        </p>
      )}

      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.values?.email}
        errors={state.errors?.email}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state.errors?.password}
      />

      <Button type="submit" disabled={isPending}>
        {isPending ? "Connexion…" : "Se connecter"}
      </Button>
    </form>
  );
}
