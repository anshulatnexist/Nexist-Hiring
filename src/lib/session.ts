import { auth } from "@/auth";
import { redirect } from "next/navigation";

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  companyId: string;
  companyName: string;
  avatarColor: string;
}

export async function requireUser(): Promise<CurrentUser> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  return session.user as unknown as CurrentUser;
}
