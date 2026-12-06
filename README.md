# Simple Bright Changer

A small GNOME Shell extension for software brightness control on monitors that do not support hardware backlight or DDC/CI adjustments.

## Why this exists

On monitors connected over VGA or displays without DDC/CI support, GNOME does not offer a brightness slider. KDE handles this out of the box with software dimming in KWin, scaling pixel values down when hardware control is unavailable.

This extension brings that same idea to GNOME.

## How it works

It adds a brightness icon to the top panel. You can click it to use the slider, or scroll directly over the icon to change brightness in 5% steps.

Under the hood, it attaches a `Clutter.BrightnessContrastEffect` to `Main.uiGroup` and uses negative brightness offsets (`0.0` down to `-0.8`) to scale RGB channels down during compositing. At 100%, the effect is disabled completely so there is no extra rendering overhead. At 0%, brightness stops at a 20% floor (`-0.8` offset) instead of going pitch black, so you do not get stuck unable to see the screen.

Since this only dims pixels in software and does not lower the monitor's physical backlight, lowering brightness reduces contrast and dynamic range slightly, which is the same trade-off KDE makes with its software fallback.

## Compatibility

Made for GNOME Shell 49, 50, and 51. It works on Wayland and does not need `ddcutil`, extra kernel modules, or i2c permissions.

## Installation

Install the zip from the repo root:

```bash
gnome-extensions install simple-bright-changer@dennisguim.shell-extension.zip
gnome-extensions enable simple-bright-changer@dennisguim
```

On Wayland, log out and log back in if GNOME Shell does not pick it up right away.

If you change the code and want to rebuild the package:

```bash
gnome-extensions pack --force --extra-source=brightness.js ./simple-bright-changer@dennisguim -o .
```
