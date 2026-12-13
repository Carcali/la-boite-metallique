import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Saisissez votre adresse e-mail.")
    .pipe(z.email("Saisissez une adresse e-mail valide.")),
  // No length rule here: the policy applies when a password is chosen,
  // not when it is typed to sign in.
  password: z.string().min(1, "Saisissez votre mot de passe."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export type LoginState = {
  errors?: Partial<Record<keyof LoginInput, string[]>>;
  /** Error about the whole form (wrong credentials, too many attempts…). */
  formError?: string;
  /** Values to show again; the password is never sent back. */
  values?: { email: string };
};
