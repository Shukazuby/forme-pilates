"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "../auth-form";

export function AccountSignIn() {
  const router = useRouter();
  return <AuthForm onAuthenticated={() => router.refresh()} />;
}
