import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignupForm } from "@/components/SignupForm";

export default async function SignupPage() {
  const session = await auth();
  if (session) redirect("/");

  return (
    <div className="mx-auto max-w-md px-5 py-16 sm:px-8">
      <h1 className="font-display text-3xl text-ink">회원가입</h1>
      <div className="mt-3 h-px w-16 bg-gold" />
      <div className="mt-8 rounded-lg border border-hairline bg-surface p-6 shadow-sm">
        <SignupForm />
      </div>
    </div>
  );
}
