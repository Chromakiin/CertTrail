"""Offline Android package builder. Run with Python 3.10+ and JDK 17."""
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import os

env = os.environ
root = Path(__file__).resolve().parents[1]
android = root / 'android'
sdk = Path(env.get('ANDROID_HOME', '.'))
jar = Path(env.get('ANDROID_JAR', sdk / 'platforms/android-36/android.jar')).resolve()
tools = Path(env.get('BUILD_TOOLS', sdk / 'build-tools/36.0.0')).resolve()
jdk = Path(env['JAVA_HOME']) / 'bin'
key = Path(env['CT_KEYSTORE']).resolve()
if not key.is_file() or not env.get('CT_SIGN_PASS'):
    raise SystemExit('Set CT_KEYSTORE and CT_SIGN_PASS for alias certtrail')
out = root / 'dist/CertTrail-1.31.0.apk'
out.parent.mkdir(exist_ok=True)

with TemporaryDirectory(dir=out.parent) as tmp:
    def call(*args):
        run(list(map(str, args)), cwd=tmp, check=True)

    dex = Path(tmp) / 'dex'
    classes = Path(tmp) / 'classes'
    dex.mkdir()
    classes.mkdir()
    call(tools/'aapt2', 'compile', '--dir', android/'res', '-o', 'res.zip')
    call(tools/'aapt2', 'link', '-o', 'base.apk', '-I', jar,
         '--java', tmp, '--manifest', android/'AndroidManifest.xml', 'res.zip')
    call(jdk/'javac', '-encoding', 'UTF-8', '--release', '8', '-classpath', jar,
         '-d', classes, android/'src/MainActivity.java', android/'src/TrailCalendar.java', android/'src/TrailUpdate.java',
         android/'src/TrailWidget.java', Path(tmp)/'io/github/chromakiin/certtrail/R.java')
    call(jdk/'java', '-cp', tools/'lib/d8.jar', 'com.android.tools.r8.D8',
         '--min-api', '26', '--lib', jar, '--output', dex, *classes.rglob('*.class'))
    with ZipFile(Path(tmp)/'base.apk', 'a', ZIP_DEFLATED) as z:
        z.write(dex/'classes.dex', 'classes.dex')
        html = (root/'index.html').read_text(encoding='utf8')
        assert html.count('<script type="module"') == 1
        z.writestr('assets/index.html', html.replace('<script type="module"',
                   '<script src="./assets/bridge.js"></script><script type="module"'))
        z.write(android/'bridge.js', 'assets/assets/bridge.js')
        for notice in ('LICENSE', 'THIRD_PARTY_NOTICES.md'):
            z.write(root/notice, 'assets/' + notice)
        z.write(root/'manifest.webmanifest', 'assets/manifest.webmanifest')
        for path in sorted((root/'assets').rglob('*')):
            if path.is_file():
                z.write(path, 'assets/' + path.relative_to(root).as_posix())
    call(tools/'zipalign', '-f', '4', 'base.apk', 'aligned.apk')
    signer = [jdk/'java', '-jar', tools/'lib/apksigner.jar']
    call(*signer, 'sign', '--ks', key, '--ks-key-alias', 'certtrail',
         '--ks-pass', 'env:CT_SIGN_PASS', '--key-pass', 'env:CT_SIGN_PASS',
         '--v4-signing-enabled', 'false', '--out', out, 'aligned.apk')
    call(*signer, 'verify', '--verbose', '--print-certs', out)
    call(tools/'zipalign', '-c', '4', out)

