import { LogoMark } from "@/components/logo";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-5 py-20 text-center">
      <LogoMark className="mb-6 h-12 w-12" />
      <h1 className="display text-4xl">Welcome to Flipside</h1>
      <p className="mt-3 text-muted">
        Sign in with your school or company email. We&apos;ll send you a link, no password needed.
      </p>
      {error && (
        <p className="mt-6 w-full rounded-lg border border-clay/30 bg-clay/10 px-4 py-3 text-sm text-clay">
          That sign-in link was invalid or expired. Request a new one below.
        </p>
      )}
      <LoginForm next={next} />
      <p className="mt-6 text-xs text-muted">
        Only .edu and approved company emails can join. It keeps everyone on Flipside verified.
      </p>
    </div>
  );
}
