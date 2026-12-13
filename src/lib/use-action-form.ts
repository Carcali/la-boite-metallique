"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * useActionState for a form that must keep what was typed.
 *
 * By default, React resets a <form action={…}> after each submission, and
 * applies that reset late: just before the next submission. A field corrected
 * after a validation error would then be emptied again before being sent.
 * Submitting through onSubmit opts out of that reset (React docs: "useActionState",
 * "form reset").
 *
 * Usage: <form action={formAction} onSubmit={onSubmit}>. `action` keeps the
 * form working before JavaScript has loaded.
 */
export function useActionForm<State>(
  action: (state: Awaited<State>, formData: FormData) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, formAction, isPending] = useActionState(action, initialState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => formAction(formData));
  }

  return { state, formAction, isPending, onSubmit };
}
