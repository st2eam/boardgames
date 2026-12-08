import { networkInterfaces } from "node:os";
import { defineConfig } from "@playwright/test";

const lanAddress = process.env.BBGE_LAN_ADDRESS ?? Object.values(networkInterfaces())
  .flat()
  .find((address) => address?.family === "IPv4" && !address.internal)?.address;
if (!lanAddress) throw new Error("Connect to a local network or set BBGE_LAN_ADDRESS.");

const lanUrl = `http://${lanAddress}:3479`;
const publicUrl = process.env.BBGE_PUBLIC_URL ?? "http://127.0.0.1:3480";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "network-play.spec.ts",
  timeout: 90_000,
  workers: 1,
  use: {
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "lan", use: { baseURL: lanUrl } },
    { name: "public", use: { baseURL: publicUrl } },
  ],
  webServer: [
    {
      command: "npm run preview:lan",
      env: { PREVIEW_PORT: "3479" },
      url: `${lanUrl}/boardgames/_bbge/lan`,
    },
    ...(!process.env.BBGE_PUBLIC_URL ? [{
      command: "npm run preview:static",
      env: { PREVIEW_PORT: "3480" },
      url: `${publicUrl}/boardgames/en/`,
    }] : []),
  ],
});
