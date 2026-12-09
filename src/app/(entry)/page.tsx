"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getLocalePreference } from "@/lib/locale-storage";

export default function RootPage() {
  const router = useRouter();

  useEffect(() => {
    const saved = getLocalePreference();
    const locale = saved === "zh" ? "zh" : "en";
    router.replace(`/${locale}/`);
  }, [router]);

  return (
    <main className="mx-auto grid min-h-dvh place-content-center gap-5 p-6 text-center">
      <h1 className="text-3xl font-bold">The Game Shelf</h1>
      <nav aria-label="Language" className="flex justify-center gap-3">
        <Link className="rounded-lg bg-primary px-4 py-3 text-white" href="/en/">English</Link>
        <Link className="rounded-lg bg-primary px-4 py-3 text-white" href="/zh/" lang="zh">简体中文</Link>
      </nav>
    </main>
  );
}
