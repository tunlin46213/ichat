const { execSync } = require('child_process');

/** Last commit's time / hash: the "build" shown in Settings and checked against config/app.minBuildTime. */
function git(args) {
  try {
    return execSync(`git ${args}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
}

// Extends app.json:
// - stamps the build (commit time + short hash) into extra, on every platform;
// - turns on Stream's call ringing (full-screen incoming call) except for SIDELOAD;
// - with SIDELOAD=1 (the GitHub Actions .ipa build), removes the push-notification
//   capability: a free Apple ID can't sign apps that use it. Everything else stays.
// - with NATIVE_BUILD=<n> (GitHub Actions run number), stamps the native build number
//   (iOS CFBundleVersion / Android versionCode) so SideStore and Obtainium can tell a
//   newer install apart. `version` (the OTA runtime) stays as it is.
module.exports = ({ config: base }) => {
  const native = Number(process.env.NATIVE_BUILD) || 0;
  const config = native
    ? {
        ...base,
        ios: { ...base.ios, buildNumber: String(native) },
        android: { ...base.android, versionCode: native },
      }
    : base;
  // Release notes ride along in every update, so "Check for Updates" can show what's new
  // before downloading (src/constants/changelog.json, newest first).
  const changelog = require('./src/constants/changelog.json');
  const extra = {
    ...config.extra,
    build: changelog[0]?.build ?? 0,
    changelog: changelog.slice(0, 5),
    buildTime: Number(git('log -1 --format=%ct')) || null,
    buildSha: git('rev-parse --short HEAD') || null,
  };
  if (process.env.SIDELOAD !== '1') {
    // Android (and paid-account iOS builds): Stream's ringing setup, which makes an
    // incoming call ring full screen with Accept / Decline even when iChat is closed.
    const plugins = [
      // React Native Firebase (needed by the ringing module) clashes with expo-notifications
      // over the notification colour in the Android manifest. First in the list on purpose:
      // manifest mods run last-added-first, so this one sees expo-notifications' entry.
      './plugins/with-firebase-manifest-fix',
      ...(config.plugins ?? []).map((plugin) =>
        plugin === '@stream-io/video-react-native-sdk' ? ['@stream-io/video-react-native-sdk', { ringing: true }] : plugin
      ),
    ];
    return { ...config, plugins, extra };
  }

  const plugins = (config.plugins ?? []).filter((plugin) => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== 'expo-notifications';
  });

  const infoPlist = { ...(config.ios?.infoPlist ?? {}) };
  infoPlist.UIBackgroundModes = (infoPlist.UIBackgroundModes ?? []).filter(
    (mode) => mode !== 'remote-notification'
  );

  return {
    ...config,
    plugins,
    ios: {
      ...config.ios,
      infoPlist,
      entitlements: { ...(config.ios?.entitlements ?? {}), 'aps-environment': undefined },
    },
    extra: { ...extra, sideload: true },
  };
};
