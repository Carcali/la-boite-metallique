import { redirect } from "next/navigation";

// The app starts on the dashboard; without a session, proxy.ts sends to /login.
export default function HomePage() {
  redirect("/dashboard");
}
