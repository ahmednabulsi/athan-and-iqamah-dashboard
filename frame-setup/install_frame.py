#!/usr/bin/env python3
"""Turn an onn/Frameo digital photo frame into an Athan & Iqamah prayer display.

Everything happens over the USB cable with adb. Nothing is flashed, no partition is
written, and no part of this needs root: the app is installed like any other, and the
frame is told to open it at boot instead of Frameo.

    python3 install_frame.py              # install
    python3 install_frame.py --undo       # put the frame back the way it was

Run with --help for the rest. Pure standard library: no pip install, no Android SDK
beyond adb itself.

WHAT THIS CHANGES ON YOUR FRAME
  1. Installs com.prayer.dashboard (downloaded from getathan.com, checked against the
     SHA-256 the build publishes).
  2. Makes the app device owner, unless you pass --no-manage. That is what lets the
     display install its own updates and sleep the panel overnight without anyone
     walking over to it.
  3. Points HOME at the app, so the frame boots into the prayer display.

Frameo itself is left installed and untouched. --undo reverses all three.
"""

import argparse
import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request

MANIFEST_URL = "https://tv.getathan.com/prayer-dash/android-phone-update.json"
PACKAGE = "com.prayer.dashboard"
HOME_ALIAS = PACKAGE + "/com.prayer.dashboard.KioskHome"
ADMIN = PACKAGE + "/com.prayer.dashboard.MyDeviceAdminReceiver"
UNMANAGE_ACTION = "com.prayer.dashboard.UNMANAGE"
UNMANAGE_RECEIVER = PACKAGE + "/com.prayer.dashboard.phone.setup.UnmanageReceiver"
FRAMEO = "net.frameo.frame"

# The app's minSdk. Every frame we know of is well past this; the check is here so an
# ancient one fails with a sentence instead of an installer error.
MIN_SDK = 21
# ABIs the published APK carries native code for.
APK_ABIS = {"arm64-v8a", "armeabi-v7a", "x86", "x86_64"}

# PackageManager writes preferred activities to disk lazily. Rebooting too soon after
# set-home-activity silently loses it and the frame comes back up in Frameo.
HOME_SETTLE_SEC = 45

# Frames we have actually provisioned, by the strings their ROMs report. This only
# changes the wording of a message - the preflight below gates on what the frame can
# do, not on what it is called, so an unlisted frame is a prompt and not a refusal.
KNOWN_FRAMES = {
    "107K": "onn. 10\" frame (Rockchip RK3326, Android 11)",
    "MWE-004": "onn. frame (Android 10)",
    "QUAD_CORE_A133_b3": "onn. 10\" frame (Allwinner A133, Android 13)",
    "ceres_b3": "onn. 10\" frame (Allwinner A133, Android 13)",
    "Q606C": "onn. frame (Android 11)",
}

IS_WINDOWS = platform.system() == "Windows"


# ──────────────────────────── output ────────────────────────────
def _c(code, text):
    if IS_WINDOWS and not os.environ.get("WT_SESSION"):
        return text
    return f"\033[{code}m{text}\033[0m"


def log(m):  print(_c("36", "::"), m, flush=True)
def ok(m):   print(_c("32", " ok"), m, flush=True)
def warn(m): print(_c("33", "  !"), m, flush=True)
def info(m): print("   ", m, flush=True)


def die(m, hint=None):
    print(_c("31", "  x"), m, file=sys.stderr)
    if hint:
        print("   ", hint, file=sys.stderr)
    sys.exit(1)


def ask(question, default_no=True):
    suffix = " [y/N] " if default_no else " [Y/n] "
    try:
        answer = input(question + suffix).strip().lower()
    except EOFError:
        answer = ""
    if not answer:
        return not default_no
    return answer in ("y", "yes")


# ──────────────────────────── adb ────────────────────────────
ADB = None


def find_adb(explicit=None):
    """adb from --adb, PATH, or the usual SDK locations."""
    if explicit:
        if not os.path.exists(explicit):
            die(f"no adb at {explicit}")
        return explicit
    found = shutil.which("adb")
    if found:
        return found
    candidates = [
        os.path.expanduser("~/Library/Android/sdk/platform-tools/adb"),
        os.path.expanduser("~/Android/Sdk/platform-tools/adb"),
        os.path.expanduser("~/AppData/Local/Android/Sdk/platform-tools/adb.exe"),
        r"C:\platform-tools\adb.exe",
        os.path.expanduser("~/platform-tools/adb"),
        os.path.expanduser("~/Downloads/platform-tools/adb"),
        os.path.expanduser("~/Downloads/platform-tools/adb.exe"),
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    die(
        "adb not found.",
        "Download Android SDK Platform Tools from\n"
        "     https://developer.android.com/tools/releases/platform-tools\n"
        "     unzip it, and either add it to your PATH or pass --adb "
        "/path/to/platform-tools/adb",
    )


def adb(*args, check=True, timeout=300, serial=None):
    cmd = [ADB]
    if serial:
        cmd += ["-s", serial]
    cmd += list(args)
    try:
        r = subprocess.run(cmd, text=True, capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        die(f"adb timed out: {' '.join(args)}")
    out = (r.stdout or "").strip()
    err = (r.stderr or "").strip()
    if check and r.returncode != 0:
        die(f"adb {' '.join(args)} failed", err or out)
    return out if out else err


def shell(*args, serial=None, check=False):
    return adb("shell", *args, serial=serial, check=check)


def one_device():
    """Exactly one usable device, with a readable message for every other case."""
    adb("start-server", check=False, timeout=60)
    lines = adb("devices", check=False).splitlines()[1:]
    entries = [l.split() for l in lines if l.strip()]
    if not entries:
        die(
            "no device found.",
            "Check: the frame is powered on, ADB access is enabled in Frameo\n"
            "     (Settings > About > ADB access), and the cable is a DATA cable -\n"
            "     most frame chargers are power-only and will never show up here.",
        )
    unauthorized = [e[0] for e in entries if len(e) > 1 and e[1] == "unauthorized"]
    if unauthorized and len(entries) == len(unauthorized):
        die(
            "the frame is connected but has not authorised this computer.",
            "Look at the frame's screen: tap Allow on the 'Allow USB debugging?'\n"
            "     dialog (tick 'Always allow' first), then run this again.",
        )
    usable = [e[0] for e in entries if len(e) > 1 and e[1] == "device"]
    if not usable:
        die(f"device is in state '{entries[0][1] if len(entries[0]) > 1 else '?'}', not ready.")
    if len(usable) > 1:
        die(
            f"{len(usable)} devices connected: {', '.join(usable)}.",
            "Unplug the others, or pass --serial <id>.",
        )
    return usable[0]


def prop(name, serial):
    return shell("getprop", name, serial=serial).strip()


# ──────────────────────────── preflight ────────────────────────────
def describe(serial):
    """Everything worth knowing about the frame, printed before anything is changed."""
    p = {n: prop(n, serial) for n in (
        "ro.product.model", "ro.product.device", "ro.product.brand",
        "ro.board.platform", "ro.build.version.release", "ro.build.version.sdk",
        "ro.product.cpu.abilist", "ro.build.fingerprint",
    )}
    size = shell("wm", "size", serial=serial).replace("Physical size:", "").strip()
    density = shell("wm", "density", serial=serial).replace("Physical density:", "").strip()
    name = KNOWN_FRAMES.get(p["ro.product.model"]) or KNOWN_FRAMES.get(p["ro.product.device"])

    print()
    log("the frame")
    info(f"model      {p['ro.product.model'] or '?'}  (device {p['ro.product.device'] or '?'})")
    info(f"android    {p['ro.build.version.release'] or '?'}  (API {p['ro.build.version.sdk'] or '?'})")
    info(f"cpu        {p['ro.product.cpu.abilist'] or '?'}")
    info(f"screen     {size or '?'} @ {density or '?'} dpi")
    if name:
        ok(f"recognised: {name}")
    print()
    return p, name


def preflight(serial, p, recognised, want_owner, assume_yes):
    sdk = int(p["ro.build.version.sdk"] or 0)
    if sdk and sdk < MIN_SDK:
        die(f"this frame runs API {sdk}; the app needs API {MIN_SDK} or newer.")

    abis = {a.strip() for a in (p["ro.product.cpu.abilist"] or "").split(",") if a.strip()}
    if abis and not (abis & APK_ABIS):
        die(f"no matching CPU: frame has {', '.join(sorted(abis))}, app has {', '.join(sorted(APK_ABIS))}.")

    packages = shell("pm", "list", "packages", FRAMEO, serial=serial)
    if FRAMEO not in packages:
        warn("Frameo is not installed on this device - is this really an onn/Frameo frame?")

    # dpm refuses once the device has accounts or has left the provisioning window.
    # Checking first turns a cryptic failure into a decision the user can make.
    if want_owner:
        owner = shell("dumpsys", "device_policy", serial=serial)
        if PACKAGE in owner and "Device Owner" in owner:
            warn("this app is already device owner - that step will be skipped.")
        accounts = shell("dumpsys", "account", serial=serial)
        if "Account {" in accounts:
            warn(
                "this frame has an account signed in, so Android will refuse to make the\n"
                "      app device owner. The display still works; it just cannot install its\n"
                "      own updates or sleep the panel on a schedule."
            )

    if not recognised:
        warn(
            "this is not a frame we have tested. The steps below are reversible\n"
            "      (--undo) and nothing is flashed, but it may behave differently."
        )
        if not assume_yes and not ask("   Continue anyway?"):
            sys.exit(0)


# ──────────────────────────── the APK ────────────────────────────
def fetch_manifest():
    log("checking for the current release")
    try:
        with urllib.request.urlopen(MANIFEST_URL, timeout=30) as r:
            m = json.loads(r.read().decode())
    except (urllib.error.URLError, ValueError) as e:
        die(f"could not read the release manifest: {e}", f"URL: {MANIFEST_URL}")
    for field in ("apkUrl", "sha256", "versionName"):
        if not m.get(field):
            die(f"the release manifest is missing '{field}' - stopping rather than guessing.")
    ok(f"version {m['versionName']} (build {m.get('versionCode', '?')})")
    return m


def download_apk(manifest, dest):
    """Download and verify. A bad hash aborts: the whole point of publishing one."""
    log(f"downloading {manifest['apkUrl']}")
    try:
        with urllib.request.urlopen(manifest["apkUrl"], timeout=300) as r, open(dest, "wb") as f:
            total = int(r.headers.get("content-length") or 0)
            got = 0
            digest = hashlib.sha256()
            while True:
                chunk = r.read(256 * 1024)
                if not chunk:
                    break
                f.write(chunk)
                digest.update(chunk)
                got += len(chunk)
                if total:
                    pct = got * 100 // total
                    print(f"\r    {pct:3d}%  {got // 1024:,} KB", end="", flush=True)
            print()
    except urllib.error.URLError as e:
        die(f"download failed: {e}")
    actual = digest.hexdigest()
    if actual.lower() != manifest["sha256"].lower():
        os.unlink(dest)
        die(
            "the downloaded file does not match its published checksum.",
            f"expected {manifest['sha256']}\n     got      {actual}\n"
            "     Nothing was installed. Try again; if it keeps happening, stop and ask.",
        )
    ok(f"checksum verified ({actual[:16]}…)")
    return dest


# ──────────────────────────── steps ────────────────────────────
def install_app(serial, apk):
    log("installing the app")
    # -r replaces an older build, -g pre-grants runtime permissions so no dialog ever
    # covers the display. -g is API 23+; older frames fall back to explicit grants.
    out = adb("install", "-r", "-g", apk, serial=serial, check=False, timeout=600)
    if "Success" not in out:
        out2 = adb("install", "-r", apk, serial=serial, check=False, timeout=600)
        if "Success" not in out2:
            if "INSTALL_FAILED_UPDATE_INCOMPATIBLE" in (out + out2):
                die(
                    "a different build of this app is already installed.",
                    "Remove it first:  adb uninstall " + PACKAGE,
                )
            die("install failed", (out + "\n" + out2).strip())
        for perm in ("android.permission.POST_NOTIFICATIONS",
                     "android.permission.ACCESS_FINE_LOCATION",
                     "android.permission.ACCESS_COARSE_LOCATION"):
            shell("pm", "grant", PACKAGE, perm, serial=serial)
    ok("app installed")


def can_release_ownership(serial):
    """Whether the installed build can hand device ownership back.

    Device ownership cannot be undone from outside the app - `dpm remove-active-admin`
    is refused for an owner that is not a test-only admin - so the only way out is the
    app's own unmanage receiver. A build without it would leave the only exit a factory
    reset, which is not a thing to do to somebody else's frame by surprise.
    """
    out = shell("cmd", "package", "query-receivers", "-a", UNMANAGE_ACTION, serial=serial)
    if PACKAGE in out:
        return True
    # Older platforms have no query-receivers; fall back to the package dump.
    dump = shell("pm", "dump", PACKAGE, serial=serial)
    return "UnmanageReceiver" in dump


def set_device_owner(serial):
    if not can_release_ownership(serial):
        warn("this build of the app cannot release device management again,")
        info("so making it device owner would leave a factory reset as the only")
        info("way back. Skipping it - the display works, it just cannot install")
        info("its own updates. Re-run this script once a newer version is out.")
        return False
    log("making the app device owner")
    out = shell("dpm", "set-device-owner", ADMIN, serial=serial)
    if "Success" in out:
        ok("device owner set - the display can update itself from now on")
        return True
    warn("could not make the app device owner:")
    info((out.splitlines() or ["no output"])[-1][:160])
    info("The display still works. It just cannot install its own updates,")
    info("so a new version needs someone to tap Install on the frame.")
    return False


def set_home(serial):
    log("making the prayer display the home screen")
    out = shell("cmd", "package", "set-home-activity", HOME_ALIAS, serial=serial)
    if "Success" not in out:
        die(
            "could not set the home screen",
            out or "no output from set-home-activity",
        )
    ok("home screen set")
    # Writing preferred activities to disk is lazy; a reboot inside this window loses
    # the setting and the frame comes back up in Frameo.
    log(f"letting Android write that to disk ({HOME_SETTLE_SEC}s - do not unplug)")
    time.sleep(HOME_SETTLE_SEC)
    current = shell(
        "cmd", "package", "resolve-activity", "--brief",
        "-a", "android.intent.action.MAIN",
        "-c", "android.intent.category.HOME", serial=serial,
    )
    if PACKAGE in current:
        ok("confirmed: the frame now opens the prayer display at boot")
    else:
        warn(f"home screen still resolves to: {current.splitlines()[-1] if current else '?'}")
        info("Reboot and check; if it comes back in Frameo, run this script again.")


def frameo_home_activity(serial):
    """Frameo's own HOME entry point, asked of the frame rather than hardcoded -
    the class name differs between ROM versions."""
    out = shell(
        "cmd", "package", "query-activities",
        "-a", "android.intent.action.MAIN",
        "-c", "android.intent.category.HOME", serial=serial,
    )
    for line in out.splitlines():
        line = line.strip()
        if FRAMEO + "/" in line:
            token = [t for t in line.replace("name=", " ").split() if t.startswith(FRAMEO + "/")]
            if token:
                return token[0].rstrip(":,")
    return None


# ──────────────────────────── undo ────────────────────────────
def undo(serial, assume_yes):
    print()
    warn("This will put the frame back to a normal Frameo photo frame:")
    info("release device management, hand the home screen back to Frameo,")
    info("and uninstall the prayer display.")
    if not assume_yes and not ask("   Go ahead?"):
        sys.exit(0)

    installed = PACKAGE in shell("pm", "list", "packages", PACKAGE, serial=serial)

    # Ownership first: only the app can release it, so it has to still be installed.
    if installed:
        log("releasing device management")
        out = shell("am", "broadcast", "-a", UNMANAGE_ACTION, "-n", UNMANAGE_RECEIVER, serial=serial)
        if "result=1" in out:
            ok("device management released")
        elif "result=2" in out:
            warn("the app could not release device management - see `adb logcat -s UnmanageReceiver`.")
        else:
            # Older builds have no receiver; nothing to release on a frame that was
            # never made device owner either, which is the common case.
            info("no response from the app (it may never have been device owner)")

    log("handing the home screen back to Frameo")
    target = frameo_home_activity(serial)
    if not target:
        warn("could not find Frameo's home screen on this device.")
        info("If the frame boots to a blank screen, factory reset it from Frameo's")
        info("own settings, or reinstall Frameo.")
    else:
        out = shell("cmd", "package", "set-home-activity", target, serial=serial)
        ok(f"home screen set back to {target}") if "Success" in out else warn(f"set-home-activity: {out}")
        log(f"letting Android write that to disk ({HOME_SETTLE_SEC}s - do not unplug)")
        time.sleep(HOME_SETTLE_SEC)

    if installed:
        log("uninstalling the prayer display")
        out = adb("uninstall", PACKAGE, serial=serial, check=False)
        ok("app removed") if "Success" in out else warn(f"uninstall: {out}")

    print()
    ok("done - reboot the frame and it comes back up as a photo frame")


# ──────────────────────────── main ────────────────────────────
def main():
    ap = argparse.ArgumentParser(
        description="Install the Athan & Iqamah prayer display on an onn/Frameo photo frame.",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__.split("WHAT THIS CHANGES")[0],
    )
    ap.add_argument("--undo", action="store_true",
                    help="put the frame back: release management, restore Frameo, uninstall")
    ap.add_argument("--no-manage", action="store_true",
                    help="skip device owner; the display cannot then update itself")
    ap.add_argument("--apk", help="install this local APK instead of downloading one")
    ap.add_argument("--serial", help="adb serial, if more than one device is connected")
    ap.add_argument("--adb", help="path to adb, if it is not on your PATH")
    ap.add_argument("--yes", action="store_true", help="do not ask for confirmation")
    ap.add_argument("--fingerprint", action="store_true",
                    help="print what this frame reports about itself and exit")
    args = ap.parse_args()

    global ADB
    ADB = find_adb(args.adb)

    serial = args.serial or one_device()
    p, recognised = describe(serial)

    if args.fingerprint:
        print(json.dumps(p, indent=2))
        return

    if args.undo:
        undo(serial, args.yes)
        return

    want_owner = not args.no_manage
    preflight(serial, p, recognised, want_owner, args.yes)

    if not args.yes:
        print("   This will install the prayer display and make it the frame's home")
        print("   screen. Frameo stays installed. Run with --undo to reverse it.")
        if not ask("   Continue?", default_no=False):
            sys.exit(0)
        print()

    if args.apk:
        if not os.path.exists(args.apk):
            die(f"no such file: {args.apk}")
        apk = args.apk
    else:
        manifest = fetch_manifest()
        apk = download_apk(manifest, os.path.join(
            os.environ.get("TEMP", "/tmp"), "prayer-display.apk"))

    install_app(serial, apk)
    if want_owner:
        set_device_owner(serial)
    set_home(serial)

    print()
    ok("done")
    info("Unplug the cable and reboot the frame - it comes up in the prayer display.")
    info("Set the mosque from your phone: the display shows a QR code on first run.")
    info(f"To undo all of this:  python3 {os.path.basename(__file__)} --undo")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print()
        die("interrupted - the frame may be half-configured; re-run to finish, or --undo")
