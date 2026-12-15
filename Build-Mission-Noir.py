"""Build the precompiled Mission Noir Namecheap folder and ZIP using Linux Docker."""

import argparse
import shutil
import subprocess
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


STARTUP = """const { existsSync } = require("node:fs");
const { join } = require("node:path");
const envFile = join(__dirname, ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);
process.env.NODE_ENV = "production";
process.env.HOSTNAME = "0.0.0.0";
require("./runtime/server.js");
"""

GUIDE = """# Deploy Mission Noir on Namecheap

The prebuilt Linux x64 folder contains the application and its runtime dependencies. It needs Node.js 24.11 or newer in the 24.x series. No npm install or build is needed on Namecheap.

1. Upload the ZIP to a private cPanel application directory and extract it.
2. Set up a Node.js 24 application in Production mode. Use the extracted directory as the application root and set the startup file to server.js. The prebuilt folder is ready to run.
3. Merge the required keys from .env.live.example into your private .env.local beside server.js, or set them in cPanel. Preserve your MongoDB connection, cipher_quay database name and existing AUTH_SECRET. Keep PAYMENTS_ENABLED and TW_LIVE_APPROVED set to false, including any cPanel overrides.
4. Restart the cPanel app. Verify HTTPS, the free demo, signup, mailbox delivery, sign-in, cookie settings, and the chat button. Once the extracted folder works, you can remove the uploaded ZIP from the server to save space.

[Namecheap Setup Node.js App guide](https://www.namecheap.com/support/knowledgebase/article.aspx/10047/2182/how-to-work-with-the-setup-nodejs-app-plugin/)

## Check the database and restore the missions

Use the cPanel Terminal command listed by Setup Node.js App to activate the app's Node.js environment. From the application root, run:

```sh
node --env-file-if-exists=.env.local runtime/maintenance/seed.cjs --check
node --env-file-if-exists=.env.local runtime/maintenance/seed.cjs --catalog-only
```

Use the same MONGODB_URI and MONGODB_DB as the running application. The first command reports the connection, transaction capability, starter mission count, and password hashing. The second adds missing catalog entries and preserves existing accounts, Points balances, and mission publication status. Use it when starter operations are missing, after verifying the database and taking a backup.

For a fresh deployment that also needs its first administrator, set ADMIN_EMAIL and ADMIN_PASSWORD in the private file and run the seed command without --catalog-only. Remove the provisioning password after the account is created. Seeding again preserves existing administrators. Use an existing administrator account when deploying an update.

See SMTP-SETUP.md for mailbox settings and the bundled SMTP connection check. See PAYMENT-SETTINGS.md for the payment variables. Review POINTS-SYSTEM.md and SECURITY-COMPLIANCE.md before processing real payments. For Points adjustments, open Admin, select Adjust user Points, find the player and choose Adjust Points. To run payment reconciliation from cPanel cron, use the same app directory and Node.js environment:

```sh
node --env-file-if-exists=.env.local runtime/maintenance/reconcile.cjs
```
"""

BUILD = """set -eu
mkdir /build
cp -a /source/. /build
cd /build
npm ci --include=dev --no-audit --no-fund
NEXT_TELEMETRY_DISABLED=1 npm run build
mkdir -p /output/runtime/.next/static
(
    cd .next/standalone
    tar --dereference --exclude=./node_modules/@img --exclude=./node_modules/sharp -cf /tmp/runtime.tar .
)
tar -xf /tmp/runtime.tar -C /output/runtime
cp -a .next/static/. /output/runtime/.next/static/
cp -a public/. /output/runtime/public/
./node_modules/.bin/esbuild scripts/seed.ts scripts/reconcile.ts scripts/smtp-check.ts --bundle --platform=node --target=node24 --format=cjs --external:mongoose --external:next --external:next/* --out-extension:.js=.cjs --outdir=maintenance
mkdir -p /output/runtime/maintenance
cp maintenance/*.cjs /output/runtime/maintenance/
node trace-maintenance.cjs
"""

TRACE = """const fs = require("node:fs");
const path = require("node:path");
const { nodeFileTrace } = require("next/dist/compiled/@vercel/nft");

async function copyMaintenanceDependencies() {
  const inputs = ["maintenance/seed.cjs", "maintenance/reconcile.cjs", "maintenance/smtp-check.cjs"];
  const { fileList } = await nodeFileTrace(inputs, { base: process.cwd() });
  for (const name of fileList) {
    if (!name.startsWith("node_modules/")) continue;
    const target = path.join("/output/runtime", name);
    if (fs.existsSync(target)) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(name, target);
  }
}

copyMaintenanceDependencies().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
"""


def validate_template(template):
    variables = dict(
        line.split("=", 1)
        for line in template.splitlines()
        if line.strip() and not line.lstrip().startswith("#")
    )
    for key in ("AUTH_SECRET", "MONGODB_URI", "ADMIN_PASSWORD", "SMTP_URL", "WORKING_KEY", "TW_AUTH_TOKEN", "MEMBER_ID", "TERMINAL_ID"):
        if variables.get(key, "").strip().strip("\"'"):
            raise ValueError(f"Remove the private {key} value from .env.live.example before packaging.")
    if variables.get("PAYMENTS_ENABLED") != "false" or variables.get("TW_LIVE_APPROVED") != "false":
        raise ValueError("The production template must start with both payment flags set to false.")


def build(project, workspace):
    source = workspace / "source"
    bundle = workspace / "bundle"
    source.mkdir()
    bundle.mkdir()
    for folder in ("public", "src", "scripts"):
        shutil.copytree(project / folder, source / folder, ignore=shutil.ignore_patterns(".env*", "*.log"))
    for name in ("package.json", "package-lock.json", "next.config.ts", "postcss.config.mjs", "tsconfig.json"):
        shutil.copy2(project / name, source / name)
    config = source / "next.config.ts"
    original = config.read_text(encoding="utf-8")
    marker = "const config: NextConfig = {"
    if original.count(marker) != 1:
        raise ValueError("Could not find the Mission Noir configuration block in next.config.ts.")
    config.write_text(original.replace(marker, marker + '\n  output: "standalone",\n  images: { unoptimized: true },'), encoding="utf-8")

    template = (project / ".env.live.example").read_text(encoding="utf-8")
    validate_template(template)
    (bundle / ".env.live.example").write_text(template, encoding="utf-8")
    (bundle / "server.js").write_text(STARTUP, encoding="utf-8")
    (bundle / "DEPLOY-PREBUILT.md").write_text(GUIDE, encoding="utf-8")
    guide = (project / "NAMECHEAP-DEPLOY.md").read_text(encoding="utf-8")
    _, marker, settings = guide.partition("## App settings")
    (bundle / "PAYMENT-SETTINGS.md").write_text("# Mission Noir production configuration\n\n" + marker + settings, encoding="utf-8")
    for name in ("TRANSACTWORLD_INTEGRATION.md", "POINTS-SYSTEM.md", "SECURITY-COMPLIANCE.md", "SMTP-SETUP.md", "TEST-REPORT.md"):
        document = project / name
        if document.is_file():
            shutil.copy2(document, bundle / name)
    (source / "trace-maintenance.cjs").write_text(TRACE, encoding="utf-8")
    (source / "build-release.sh").write_text(BUILD, encoding="utf-8", newline="\n")

    subprocess.run([
        "docker", "run", "--rm", "--platform", "linux/amd64",
        "--mount", f"type=bind,source={source.as_posix()},target=/source,readonly",
        "--mount", f"type=bind,source={bundle.as_posix()},target=/output",
        "node:24-bookworm-slim", "sh", "/source/build-release.sh",
    ], check=True)
    native_files = [str(file.relative_to(bundle)) for file in bundle.rglob("*") if file.is_file() and
                    (file.suffix == ".node" or ".so" in file.suffixes)]
    if native_files:
        raise ValueError(f"Unexpected native dependencies in the runtime: {', '.join(native_files)}")
    return bundle


def archive(bundle, zip_path):
    with ZipFile(zip_path, "x", compression=ZIP_DEFLATED, compresslevel=6) as release:
        for file in sorted(bundle.rglob("*")):
            if not file.is_file():
                continue
            name = file.relative_to(bundle)
            if not file.resolve(strict=True).is_relative_to(bundle):
                raise ValueError(f"Deployment file escaped the release directory: {name}")
            if name.as_posix() != ".env.live.example" and any(part.startswith(".env") for part in name.parts):
                raise ValueError(f"Private configuration in the deployment: {name}")
            release.write(file, name.as_posix())
    with ZipFile(zip_path) as release:
        if release.testzip() is not None:
            raise ValueError("The prebuilt ZIP failed its integrity check.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, required=True, help="Mission Noir source directory")
    parser.add_argument("--output", type=Path, default=Path.cwd(), help="Directory where the release is written")
    parser.add_argument("--name", default="Mission-Noir-Namecheap", help="Name for the new folder and ZIP")
    args = parser.parse_args()
    if not args.name or args.name in (".", "..") or Path(args.name).name != args.name or any(character in args.name for character in "\\/:"):
        parser.error("--name must be a directory name without a path")
    project = args.project.resolve(strict=True)
    output = args.output.resolve(strict=True)
    folder = output / args.name
    zip_path = output / f"{args.name}.zip"
    if folder.exists() or zip_path.exists():
        parser.error("That release already exists. Choose a new --name.")

    with tempfile.TemporaryDirectory(prefix=".mission-noir-build-", dir=output) as scratch:
        workspace = Path(scratch).resolve(strict=True)
        if workspace.parent != output:
            raise ValueError("Build folder resolved outside the release directory.")
        bundle = build(project, workspace)
        prepared_zip = workspace / zip_path.name
        archive(bundle, prepared_zip)
        if folder.exists() or zip_path.exists():
            raise ValueError("A release with that name appeared during the build.")
        bundle.rename(folder)
        prepared_zip.rename(zip_path)
    print(f"Release folder: {folder}")
    print(f"ZIP: {zip_path} ({zip_path.stat().st_size / 2**20:.1f} MiB)")


if __name__ == "__main__":
    main()
