# Turn a photo frame into a prayer display

A cheap onn. digital photo frame makes a very good masjid prayer display: 10 inches,
Wi-Fi, a stand or a wall mount, and it costs a fraction of a TV. This folder has a
script that installs the [Athan & Iqamah](https://getathan.com) display on one.

It takes about ten minutes. Nothing is flashed and nothing needs root — the app is
installed the ordinary way, and the frame is told to open it at boot instead of Frameo.
One command puts the frame back to a normal photo frame.

---

## What you need

- **An onn. Wi-Fi digital picture frame** running the Frameo app. Both of these work:
  - [onn. 10" Wi-Fi Digital Picture Frame, model 100096733](https://www.walmart.com/ip/onn-10-in-Wi-Fi-Digital-Picture-Frame-with-Frameo-App-Black-Model-100096733/1329652844)
  - [the refurbished one, model 100147212](https://www.walmart.com/ip/Restored-onn-10-Wi-Fi-Digital-Picture-Frame-Send-Photos-Videos-Instantly-via-the-Free-Frameo-App-100147212-White-Refurbished/18682824417)
- **A USB data cable** that fits the frame. This is the part people get wrong: the cable
  in the box is often **charge-only** and will never show up on a computer. If the frame
  does not appear in step 4, try a different cable before anything else.
- **A computer** — Windows, Mac or Linux — with Python 3.
- The frame **on your Wi-Fi**, set up in Frameo as normal. Do this first: it is much
  easier to join a network while Frameo is still the home screen.

---

## Step 1 — Turn on ADB access in Frameo

On the frame: **Settings → About**, then turn on **ADB access**.

The row sits under *Check for update*, below the frame's hardware details, and reads
"ADB allows communicating with the Android system on the frame by cabled connection to a
computer." Switch it on.

If there is no *ADB access* row, turn on **Beta Program** on the same screen, wait for
the frame to update itself, and look again.

> ADB is Android's standard developer connection. Turning it on lets your computer
> install an app on the frame. Turn it back off when you are finished if you like — the
> display keeps working.

## Step 2 — Get `adb` on your computer

Download **SDK Platform Tools** from Google and unzip it anywhere:

<https://developer.android.com/tools/releases/platform-tools>

You do not need Android Studio. Either add that folder to your PATH, or just pass its
path to the script later with `--adb`.

| | |
|---|---|
| **macOS** | `brew install android-platform-tools` also works |
| **Linux** | `sudo apt install adb` on Debian/Ubuntu |
| **Windows** | unzip to `C:\platform-tools` — the script looks there on its own |

## Step 3 — Download this script

Save [`install_frame.py`](install_frame.py) from this folder to your computer.

## Step 4 — Plug in the cable and run it

Connect the frame to your computer with the **data** cable, then:

```sh
python3 install_frame.py
```

The first time, the frame shows **"Allow USB debugging?"**. Tick *Always allow from this
computer* and tap **Allow**, then run the command again.

The script tells you what it found before it changes anything:

```
:: the frame
    model      107K  (device 107K)
    android    11  (API 30)
    cpu        armeabi-v7a,armeabi
    screen     1280x800 @ 160 dpi
 ok recognised: onn. 10" frame (Rockchip RK3326, Android 11)
```

Then it downloads the app, checks it against the checksum published with the release,
installs it, and makes it the home screen. **Leave the cable alone for the last 45
seconds** — Android writes the home-screen setting lazily, and a reboot inside that
window loses it.

Unplug, reboot the frame, and it comes up in the prayer display.

## Step 5 — Point it at your masjid

On first run the display shows a **QR code**. Scan it with your phone, on the same
Wi-Fi, and a setup page opens: pick the masjid, the layout, the adhan, night mode. No
account, nothing to install on the phone.

---

## Putting the frame back

```sh
python3 install_frame.py --undo
```

Releases device management, hands the home screen back to Frameo, and uninstalls the
app. Frameo was never removed, so your photos and your Frameo friends are still there.

**Keep the cable and this script.** Once the prayer display is the home screen there is
no launcher to escape to: these frames ship no status bar, no navigation bar and no back
gesture. `--undo` over the cable is the way out. (A factory reset from Frameo's own
settings also works, if you still have Frameo's screen.)

---

## What the script actually does

1. **Installs `com.prayer.dashboard`** — downloaded from `tv.getathan.com` and verified
   against the SHA-256 in the release manifest. A mismatch aborts without installing.
2. **Makes the app device owner** (`dpm set-device-owner`). This is what lets the
   display install its own updates and sleep the panel overnight without someone walking
   over to it. Skip it with `--no-manage` if you would rather tap Install yourself each
   time. It is released again by `--undo`.
3. **Points HOME at the app** (`cmd package set-home-activity`), so the frame boots into
   the display.

Android refuses to grant device ownership once an account is signed in on the device. On
a frame straight out of the box there is none, so it works; on a frame where someone has
signed into Google, step 2 is skipped with a warning and the display still runs.

Step 2 is also skipped when the published app is a build that cannot hand ownership back.
Nothing outside the app can undo device ownership - Android refuses `dpm
remove-active-admin` for an owner like this one - so the app has to carry its own release
path, and the script checks for it before using a door it cannot reopen. If you see that
message, the display is installed and working; re-run the script after the next app
release to turn management on.

### Options

| Flag | |
|---|---|
| `--undo` | put the frame back to a photo frame |
| `--no-manage` | install without device owner |
| `--fingerprint` | print what the frame reports about itself, change nothing |
| `--apk path.apk` | install a local APK instead of downloading |
| `--serial ID` | pick one frame when several are plugged in |
| `--adb path` | point at `adb` if it is not on your PATH |
| `--yes` | do not ask for confirmation |

---

## If something goes wrong

**"no device found"** — the cable is the usual culprit; many frame cables carry power
only. Also check ADB access is still on in Frameo, and try a different USB port.

**"the frame is connected but has not authorised this computer"** — look at the frame's
screen and tap Allow on the debugging dialog.

**The frame still boots into Frameo** — the home-screen setting was lost before Android
wrote it to disk. Run the script again and let it finish.

**It says the frame is not one we have tested** — that is a warning, not a refusal. These
frames are sold under one listing and the hardware inside changes between batches. Run
`--fingerprint` and send us the output; if it installed and runs, we will add it to the
list. If it misbehaves, `--undo` puts it back.

**Nothing on screen after a reboot** — plug the cable back in and run `--undo`.

---

## Is this allowed?

It is your frame and this is ordinary sideloading — the same thing Android does for any
app installed outside a store. Nothing is modified in the frame's firmware and Frameo
stays installed and working. It may still void your warranty with the seller, so decide
accordingly.

The app is licensed under PolyForm Noncommercial 1.0.0, like the rest of this
repository: use it at home, in a masjid or a community centre, free.
