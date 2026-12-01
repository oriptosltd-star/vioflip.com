// Vio Flip production entry for Passenger (Hostinger/CloudLinux).
// Binds 127.0.0.1 explicitly: this server maps IPv6 :: without IPv4 dual-stack,
// so a bare listen(port) is unreachable on 127.0.0.1.
//
// 2026-12-01: load app/.env with override BEFORE anything else. The hosting
// layer spawns this process with its own env store, which held a stale
// DATABASE_URL (DB pages timed out) and no Google keys, while app/.env is
// correct — dotenv's override makes the file win. dir: __dirname pins Next
// to this folder regardless of the spawner's working directory.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), override: true });

const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

const port = parseInt(process.env.PORT, 10) || 3000;
const host = process.env.HOST || "127.0.0.1";
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => {
    const parsed = parse(req.url, true);
    handle(req, res, parsed);
  }).listen(port, host, () => {
    console.log("Vio Flip ready on " + host + ":" + port);
  });
});
