import { methodNotAllowed, json } from "./_shared/response.mts";
import { readWorks } from "./_shared/stores.mts";

export default async (request: Request) => {
  if (request.method !== "GET") return methodNotAllowed(["GET"]);

  try {
    return json({ works: await readWorks() });
  } catch (error) {
    console.error("Unable to read archive works", error);
    return json({ error: "档案馆数据暂时无法读取。" }, 500);
  }
};

export const config = { path: "/api/works" };

