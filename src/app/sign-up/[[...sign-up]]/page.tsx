import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="grain relative flex min-h-screen items-center justify-center bg-void">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/3 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.04] blur-[160px]" />
      </div>
      <div className="relative z-10">
        <SignUp />
      </div>
    </div>
  );
}
