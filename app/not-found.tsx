import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-5 py-28 text-center">
      <LogoMark className="mb-8 h-16 w-16 rotate-180" />
      <p className="eyebrow">404</p>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Wrong side of the site.</h1>
      <p className="mt-4 text-muted">This page doesn&apos;t exist, or it moved. Let&apos;s get you back.</p>
      <Link href="/" className="btn group mt-8 px-6 py-3">
        Back home <ArrowRightIcon className="h-4 w-4 transition group-hover:translate-x-0.5" />
      </Link>
    </div>
  );
}
