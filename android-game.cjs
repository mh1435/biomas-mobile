// Capacitor regenerates the native project on the GitHub runner.
const fs = require('node:fs')
const path = require('node:path')
const root = path.join(__dirname, 'android/app/src/main')
const manifest = path.join(root, 'AndroidManifest.xml')
if (!fs.existsSync(manifest)) process.exit(0)

function patch(file, change) {
  const before = fs.readFileSync(file, 'utf8')
  const after = change(before)
  if (before !== after) fs.writeFileSync(file, after)
}

patch(manifest, xml => {
  xml = xml.replace(/android:(icon|roundIcon)="[^"]+"/g, 'android:$1="@drawable/biomas"')
  if (!xml.includes('android:screenOrientation=')) {
    xml = xml.replace('<activity', '<activity android:screenOrientation="sensorLandscape"')
  }
  if (!xml.includes('android.permission.VIBRATE')) {
    xml = xml.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE"/>\n</manifest>')
  }
  return xml
})
const activity = path.join(root, 'java/com/mh1435/biomas/MainActivity.java')
if (fs.existsSync(activity)) patch(activity, java => {
  if (java.includes('onWindowFocusChanged')) return java
  return java.replace(/}\s*$/, `
    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused) return;
        android.view.View view = getWindow().getDecorView();
        view.setSystemUiVisibility(
            android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY |
            android.view.View.SYSTEM_UI_FLAG_FULLSCREEN |
            android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
            android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
            android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }
}
`)
})
fs.copyFileSync(path.join(__dirname, 'biomas.xml'), path.join(root, 'res/drawable/biomas.xml'))
patch(path.join(root, 'res/values/styles.xml'), xml => xml.replaceAll('@drawable/splash', '@drawable/biomas'))
