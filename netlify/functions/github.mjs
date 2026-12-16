import { publicRepositories } from "../../content/github.mjs";
import { publicFeed } from "./_shared/feed.mjs";

export default publicFeed(publicRepositories, 300);
export const config = { path: "/api/github" };
