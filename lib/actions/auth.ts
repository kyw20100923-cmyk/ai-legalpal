"use server";

import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getDb } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { GUEST_COOKIE } from "@/lib/guestCookie";

const SignupSchema = z.object({
  name: z.string().trim().min(1, { error: "이름을 입력해주세요." }),
  email: z.email({ error: "올바른 이메일을 입력해주세요." }).trim(),
  password: z.string().min(8, { error: "비밀번호는 8자 이상이어야 해요." }),
});

export type SignupState =
  | {
      errors?: { name?: string[]; email?: string[]; password?: string[] };
      message?: string;
    }
  | undefined;

export async function signup(_prevState: SignupState, formData: FormData): Promise<SignupState> {
  const validated = SignupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!validated.success) {
    return { errors: validated.error.flatten().fieldErrors };
  }

  const { name, email, password } = validated.data;
  const db = getDb();

  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) {
    return { errors: { email: ["이미 가입된 이메일이에요."] } };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await db.insert(users).values({ name, email, passwordHash });

  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { message: "가입은 완료됐지만 로그인에 실패했어요. 로그인 페이지에서 다시 시도해주세요." };
    }
    throw error;
  }
}

export type LoginState = string | undefined;

export async function login(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return "이메일과 비밀번호를 입력해주세요.";
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/" });
  } catch (error) {
    if (error instanceof AuthError) {
      return "이메일 또는 비밀번호가 올바르지 않아요.";
    }
    throw error;
  }
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(GUEST_COOKIE);
  await signOut({ redirectTo: "/" });
}
