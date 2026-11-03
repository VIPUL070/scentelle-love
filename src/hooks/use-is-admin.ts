"use client";

import { useEffect, useState } from "react";
import { useUser } from "@clerk/nextjs";

export function useIsAdmin(): boolean {
  const { isSignedIn, user } = useUser();
  const userId = user?.id;
  const [state, setState] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!isSignedIn || !userId) return;
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((response) => (response.ok ? (response.json() as Promise<{ isAdmin?: boolean }>) : { isAdmin: false }))
      .then((data) => {
        if (!cancelled) setState({ userId, isAdmin: data.isAdmin === true });
      })
      .catch(() => {
        if (!cancelled) setState({ userId, isAdmin: false });
      });
    return () => {
      cancelled = true;
    };
  }, [isSignedIn, userId]);

  return Boolean(isSignedIn && userId && state?.userId === userId && state.isAdmin);
}