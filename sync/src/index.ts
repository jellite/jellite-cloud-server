import { resolve } from "node:path";
import { runSync } from "./sync.js";
import { DEFAULT_COVERS_PREFIX } from "./gcs.js";
import { parseImageHosting } from "./imageHosting.js";

export { runSync };
export type { SyncOptions, SyncResult } from "./sync.js";

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const args: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    let key = arg.slice(2);
    let inlineValue: string | undefined;
    const eqIdx = key.indexOf("=");
    if (eqIdx !== -1) {
      inlineValue = key.slice(eqIdx + 1);
      key = key.slice(0, eqIdx);
    }
    if (inlineValue !== undefined) {
      args[key] = inlineValue;
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

function isTruthy(value: string | boolean | undefined): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return value !== "false" && value !== "0";
  return false;
}

function requireArg(args: Record<string, string | boolean>, name: string, envVar?: string): string {
  const value = args[name];
  if (typeof value === "string") return value;
  const envValue = envVar ? process.env[envVar] : undefined;
  if (envValue) return envValue;
  const hint = envVar ? `--${name} (or ${envVar})` : `--${name}`;
  throw new Error(
    `Missing required argument ${hint}. Usage: --library-root <path> --playlists-dir <path> --db <path> --drive-folder-id <id> [--image-hosting sqlite|gcs] [--gcs-bucket <name>] [--oauth-token-file <path>] [--username <name>] [--user-id <id>] [--dry-run] [--force-re-upload] [--delete-orphans]`
  );
}

function optionalString(args: Record<string, string | boolean>, name: string): string | undefined {
  return typeof args[name] === "string" ? args[name] : undefined;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const imageHosting = parseImageHosting(optionalString(args, "image-hosting") ?? process.env.IMAGE_HOSTING);
  const gcsBucketName = optionalString(args, "gcs-bucket") ?? process.env.GCS_BUCKET_NAME;
  const gcsKeyFile = optionalString(args, "gcs-key-file") ?? process.env.GCS_KEY_FILE;
  const dryRun = Boolean(args["dry-run"]) || isTruthy(process.env.DRY_RUN);
  if (imageHosting === "gcs" && !gcsBucketName && !dryRun) {
    throw new Error("Missing --gcs-bucket (or GCS_BUCKET_NAME) when --image-hosting gcs is used");
  }

  const forceReupload =
    isTruthy(args["force-re-upload"]) ||
    isTruthy(args["force-reupload"]) ||
    isTruthy(process.env.FORCE_RE_UPLOAD) ||
    isTruthy(process.env.FORCE_REUPLOAD);

  const deleteOrphans =
    isTruthy(args["delete-orphans"]) ||
    isTruthy(args["delete-orphan"]) ||
    isTruthy(process.env.DELETE_ORPHANS);

  const oauthTokenFile = optionalString(args, "oauth-token-file") ?? process.env.OAUTH_TOKEN_FILE;

  const options = {
    libraryRoot: resolve(requireArg(args, "library-root", "LIBRARY_ROOT")),
    playlistsDir: resolve(requireArg(args, "playlists-dir", "PLAYLISTS_DIR")),
    dbPath: resolve(requireArg(args, "db", "DB_PATH")),
    driveFolderId: dryRun
      ? String(optionalString(args, "drive-folder-id") ?? process.env.DRIVE_FOLDER_ID ?? "DRY_RUN")
      : requireArg(args, "drive-folder-id", "DRIVE_FOLDER_ID"),
    oauthTokenFilePath: oauthTokenFile ? resolve(oauthTokenFile) : undefined,
    username: optionalString(args, "username") ?? process.env.JELLITE_USERNAME ?? "admin",
    userId: optionalString(args, "user-id") ?? process.env.JELLITE_USER_ID ?? "jellite-user",
    imageHosting,
    gcsBucketName,
    gcsCoversPrefix: optionalString(args, "gcs-covers-prefix") ?? process.env.GCS_COVERS_PREFIX ?? DEFAULT_COVERS_PREFIX,
    googleApplicationCredentials: gcsKeyFile ?? process.env.GOOGLE_APPLICATION_CREDENTIALS,
    dryRun,
    forceReupload,
    deleteOrphans,
  };

  console.log("Starting jellite sync with options:", {
    ...options,
    oauthTokenFilePath: options.oauthTokenFilePath ? "(set)" : undefined,
  });
  const result = await runSync(options);
  console.dir({result}, {depth: null, maxArrayLength: null});
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exitCode = 1;
});
