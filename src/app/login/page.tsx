import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-700 via-brand-500 to-accent-violet px-4">
      <div className="w-full max-w-sm rounded-2xl bg-surface p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-lg font-bold text-white">
            N
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">
            Nexist Hire
          </span>
        </div>
        <h1 className="mb-1 text-xl font-semibold text-foreground">
          Welcome back
        </h1>
        <p className="mb-6 text-sm text-muted">
          Sign in to your hiring workspace.
        </p>
        <LoginForm />
        <p className="mt-6 text-center text-xs text-muted">
          Internal hiring &amp; assessment platform for Nexist.
        </p>
      </div>
    </div>
  );
}
