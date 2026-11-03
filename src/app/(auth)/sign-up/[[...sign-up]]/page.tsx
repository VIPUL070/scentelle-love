import type { Metadata } from "next";
import { SignUp } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Create account", robots: { index: false } };

export default function SignUpPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <SignUp />
    </main>
  );
}
