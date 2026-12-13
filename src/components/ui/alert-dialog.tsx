"use client";

import { AlertDialog as Primitive } from "radix-ui";
import type { ComponentProps } from "react";

import styles from "./alert-dialog.module.scss";

// Confirmation dialog (before a deletion…), built on Radix: it handles focus,
// the Escape key and screen readers. Only the look is ours.
//
// <AlertDialog>
//   <AlertDialogTrigger asChild><Button>Supprimer</Button></AlertDialogTrigger>
//   <AlertDialogContent>
//     <AlertDialogTitle>…</AlertDialogTitle>
//     <AlertDialogDescription>…</AlertDialogDescription>
//     <AlertDialogFooter>
//       <AlertDialogCancel asChild><Button>Annuler</Button></AlertDialogCancel>
//       …
//     </AlertDialogFooter>
//   </AlertDialogContent>
// </AlertDialog>

export const AlertDialog = Primitive.Root;
export const AlertDialogTrigger = Primitive.Trigger;
export const AlertDialogCancel = Primitive.Cancel;
export const AlertDialogAction = Primitive.Action;

export function AlertDialogContent({
  className,
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className={styles.overlay} />
      <Primitive.Content
        className={[styles.content, className].filter(Boolean).join(" ")}
        {...props}
      />
    </Primitive.Portal>
  );
}

export function AlertDialogTitle({
  className,
  ...props
}: ComponentProps<typeof Primitive.Title>) {
  return (
    <Primitive.Title
      className={[styles.title, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: ComponentProps<typeof Primitive.Description>) {
  return (
    <Primitive.Description
      className={[styles.description, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}

export function AlertDialogFooter({
  className,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={[styles.footer, className].filter(Boolean).join(" ")}
      {...props}
    />
  );
}
