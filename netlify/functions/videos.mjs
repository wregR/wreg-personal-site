import { publicVideos } from "./_shared/videos.mjs";
import { publicFeed } from "./_shared/feed.mjs";

export default publicFeed(publicVideos, 3600, 12500);
export const config = { path: "/api/videos" };
