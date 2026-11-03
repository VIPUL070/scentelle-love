import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <SignIn />
    </main>
  );
}
