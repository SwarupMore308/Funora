import { z } from "zod";
export const loginSchema = z.object({ email: z.email("Enter a valid email address."), password: z.string().min(1, "Enter your password.") });
export const registerSchema = z.object({ name: z.string().trim().min(1, "Add your name.").max(60), email: z.email("Enter a valid email address."), password: z.string().min(8, "Use at least 8 characters.").max(72, "Use 72 characters or fewer.") });
export const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Add a display name.").max(60),
  username: z.string().trim().regex(/^([a-zA-Z0-9_]{3,24})?$/, "Use 3 to 24 letters, numbers or underscores."),
  language: z.enum(["en", "hi", "mr"]), showName: z.boolean(),
});
export type ProfileForm = z.infer<typeof profileSchema>;
