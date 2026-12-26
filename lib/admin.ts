import "server-only";
import { notFound } from "next/navigation";
import { isAdmin, requireUser, userClient } from "@/lib/supabase/server";
/** Layouts do not re-run on every navigation, so each admin page checks for itself. */
export async function requireAdmin() { await requireUser("/admin"); if (!(await isAdmin())) notFound(); return userClient(); }
