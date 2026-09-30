import { Config } from "@remotion/cli/config";

// Remotion CLI configuration for `remotion studio` / `remotion render` / `remotion still`.
// Programmatic renders in scripts/render.ts pass the equivalent options explicitly.
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setEntryPoint("./src/index.ts");
Config.setCodec("h264");
// Brand SVGs are copied into public/brand by scripts/sync-brand.ts; audio into public/narration.
Config.setPublicDir("./public");
