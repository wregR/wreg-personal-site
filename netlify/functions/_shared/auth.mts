import { timingSafeEqual } from "node:crypto";
import { json } from "./response.mts";

declare const Netlify: {
  env: { get(name: string): string | undefined };
};

export function authorizeAdmin(request: Request): Response | null {
  const expectedUsername = Netlify.env.get("REDSTONE_ADMIN_USERNAME")?.trim() ?? "";
  const expected = Netlify.env.get("REDSTONE_ADMIN_TOKEN")?.trim() ?? "";
  if (!expected) {
    return json({ error: "后台尚未配置管理员密钥。" }, 503);
  }

  const providedUsername = request.headers.get("x-admin-username")?.trim() ?? "";
  const provided = request.headers.get("x-admin-token")?.trim() ?? "";
  const expectedUsernameBytes = Buffer.from(expectedUsername, "utf8");
  const providedUsernameBytes = Buffer.from(providedUsername, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  const providedBytes = Buffer.from(provided, "utf8");

  if (
    (expectedUsernameBytes.length > 0 &&
      (expectedUsernameBytes.length !== providedUsernameBytes.length ||
        !timingSafeEqual(expectedUsernameBytes, providedUsernameBytes))) ||
    expectedBytes.length === 0 ||
    expectedBytes.length !== providedBytes.length ||
    !timingSafeEqual(expectedBytes, providedBytes)
  ) {
    return json({ error: "管理员密钥不正确。" }, 401);
  }

  return null;
}
