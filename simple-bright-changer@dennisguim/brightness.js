import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Keep a visible floor so the user never locks themselves out on a pitch-black screen.
const MIN_BRIGHTNESS_OFFSET = -0.8;

export class SoftwareBrightnessController {
    constructor(initialBrightness = 100) {
        this._effect = new Clutter.BrightnessContrastEffect();
        this._percent = 100;
        this._effect.set_enabled(false);
        Main.uiGroup.add_effect(this._effect);
        this.setBrightness(initialBrightness);
    }

    getBrightness() {
        return this._percent;
    }

    setBrightness(percent) {
        this._percent = Math.max(0, Math.min(100, Math.round(percent)));
        // Negative values in Clutter.BrightnessContrastEffect scale RGB down:
        // cogl_color_out.rgb = cogl_color_out.rgb * (1.0 + offset)
        const offset = this._percent < 100
            ? MIN_BRIGHTNESS_OFFSET * (1 - this._percent / 100)
            : 0;
        this._effect.set_brightness(offset);
        this._effect.set_enabled(this._percent < 100);
    }

    destroy() {
        if (this._effect) {
            Main.uiGroup.remove_effect(this._effect);
            this._effect = null;
        }
    }
}