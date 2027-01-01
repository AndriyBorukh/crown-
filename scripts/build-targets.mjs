import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = new Set(process.argv.slice(2));
const wantWeb = args.has('--web') || args.has('--all') || (!args.has('--android') && !args.has('--web'));
const wantAndroid = args.has('--android') || args.has('--all') || (!args.has('--android') && !args.has('--web'));
const allowMissingAndroidSdk = args.has('--allow-missing-android-sdk');

const root = process.cwd();
const androidDir = path.join(root, 'android');

function run(cmd, cwd = root) {
  console.log(`\n> ${cmd}`);
  const res = spawnSync(cmd, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: process.env,
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function hasCommand(cmd) {
  try {
    execSync(process.platform === 'win32' ? `where ${cmd}` : `command -v ${cmd}`, {
      stdio: 'ignore',
    });
    return true;
  } catch {
    return false;
  }
}

function findAndroidSdk() {
  if (process.env.ANDROID_HOME && fs.existsSync(process.env.ANDROID_HOME)) {
    return process.env.ANDROID_HOME;
  }
  if (process.env.ANDROID_SDK_ROOT && fs.existsSync(process.env.ANDROID_SDK_ROOT)) {
    return process.env.ANDROID_SDK_ROOT;
  }
  const localProps = path.join(androidDir, 'local.properties');
  if (fs.existsSync(localProps)) {
    const content = fs.readFileSync(localProps, 'utf8');
    const match = content.match(/^sdk\.dir=(.+)$/m);
    if (match) {
      const sdkDir = match[1].trim().replace(/\\\\/g, '\\');
      if (fs.existsSync(sdkDir)) return sdkDir;
    }
  }
  return null;
}

if (wantWeb || wantAndroid) {
  console.log('=== [1/3] Перевірка TypeScript та збірка Web-версії (dist/) ===');
  run('npm run lint');
  run('npm run build');
}

if (wantAndroid) {
  if (!fs.existsSync(androidDir)) {
    console.error('[android] Каталог android/ не знайдено. Запустіть: npx cap add android');
    process.exit(1);
  }

  console.log('\n=== [2/3] Синхронізація веб-збірки з Capacitor Android ===');
  run('npx cap sync android');

  const sdkPath = findAndroidSdk();
  const javaOk = hasCommand('java');

  if (!sdkPath || !javaOk) {
    const reason = !javaOk
      ? 'не знайдено Java JDK'
      : 'не знайдено Android SDK (ANDROID_HOME / ANDROID_SDK_ROOT / android/local.properties)';
    if (allowMissingAndroidSdk) {
      console.warn(
        `\n[android] Локальну компіляцію APK пропущено (${reason}). Веб-асети синхронізовано в android/, а повний APK збереться у GitHub Actions або на машині з Android SDK.`
      );
      process.exit(0);
    } else {
      console.error(`\n[android] Помилка збірки APK: ${reason}.`);
      process.exit(1);
    }
  }

  console.log('\n=== [3/3] Збірка Android APK (assembleDebug) ===');
  const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
  if (process.platform !== 'win32') {
    fs.chmodSync(path.join(androidDir, 'gradlew'), 0o755);
  }
  run(`${gradlew} assembleDebug`, androidDir);
  console.log(
    `\n[done] Готово: Web -> dist/ | Android APK -> ${path.relative(root, path.join(androidDir, 'app/build/outputs/apk/debug/app-debug.apk'))}`
  );
}
