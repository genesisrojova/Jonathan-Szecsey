import { redirect } from "next/navigation";

/** Old address of the first-login form. It is on the sign-in page now. */
export default function SetupPage() {
  redirect("/login");
}
