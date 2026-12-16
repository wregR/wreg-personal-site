import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { BlobsServer } from "@netlify/blobs/server";
import { setEnvironmentContext } from "@netlify/blobs";
import admin from "../netlify/functions/admin-works.mts";
import upload from "../netlify/functions/admin-upload.mts";
import files from "../netlify/functions/files.mts";
import works from "../netlify/functions/works.mts";

const env = { REDSTONE_ADMIN_USERNAME: "local-preview", REDSTONE_ADMIN_TOKEN: randomUUID() };
const headers = { "x-admin-username": env.REDSTONE_ADMIN_USERNAME, "x-admin-token": env.REDSTONE_ADMIN_TOKEN };
const origin = "http://127.0.0.1";
const req = (method, body, path = "/api/admin/works") => new Request(origin + path, { method, body, headers });

test("An unconfigured or unauthorized console cannot access admin APIs", async () => {
  globalThis.Netlify = { env: { get: () => undefined } };
  assert.equal((await admin(req("GET"))).status, 503);
  globalThis.Netlify = { env: { get: name => env[name] } };
  for (const method of ["GET", "POST", "DELETE"]) {
    const request = req(method);
    request.headers.delete("x-admin-username");
    assert.equal((await admin(request)).status, 401);
  }
  assert.equal((await upload(new Request(origin, { method: "POST" }))).status, 401);
  assert.equal((await works(req("POST"))).status, 405);
});

test("Isolated Netlify Blobs: archive CRUD, file upload, metadata, download and validation", async t => {
  globalThis.Netlify = { env: new Map(Object.entries(env)) };
  const token = randomUUID();
  // BlobsServer finalizes writes with rename(). Keep temp files on the same Windows drive.
  const directory = resolve("output/blobs");
  process.env.TEMP = process.env.TMP = process.env.TMPDIR = directory;
  const server = new BlobsServer({ directory, token, debug: true });
  const { address } = await server.start();
  t.after(async () => { await server.stop(); });
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(address).hostname));
  setEnvironmentContext({ siteID: randomUUID(), edgeURL: address, uncachedEdgeURL: address, apiURL: address, token });
  const list = async () => (await (await works(req("GET", null, "/api/works"))).json()).works;
  assert.deepEqual(await list(), []);
  assert.equal((await admin(req("POST", "{}"))).status, 400);
  const form = new FormData();
  form.append("kind", "downloads");
  form.append("file", new File(["demo-content"], "示例.litematic", { type: "application/octet-stream" }));
  const uploaded = await upload(req("POST", form, "/api/admin/upload"));
  assert.equal(uploaded.status, 201);
  const { url } = await uploaded.json();
  const file = await files(req("GET", null, url));
  assert.equal(file.status, 200);
  assert.match(file.headers.get("content-disposition"), /attachment/);
  assert.equal(await file.text(), "demo-content");
  const record = { title: "测试分盒器", category: "分盒器", download: url, tags: ["本地"], stats: ["版本 1.20"] };
  const created = await admin(req("POST", JSON.stringify(record)));
  assert.equal(created.status, 201);
  const { work } = await created.json();
  assert.equal((await list())[0].download, url);
  const edit = await admin(req("POST", JSON.stringify({ ...work, title: "已更新" })));
  assert.equal(edit.status, 200);
  assert.equal((await list())[0].title, "已更新");
  const removed = await admin(req("DELETE", null, "/api/admin/works?id=" + work.id));
  assert.equal(removed.status, 200);
  assert.deepEqual(await list(), []);
});
