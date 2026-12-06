import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as Slider from 'resource:///org/gnome/shell/ui/slider.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

import { SoftwareBrightnessController } from './brightness.js';

const SCROLL_STEP = 5;

const BrightnessPanelButton = GObject.registerClass(
class BrightnessPanelButton extends PanelMenu.Button {
    _init(controller, onBrightnessChanged) {
        super._init(0.0, 'Simple Bright Changer');

        this._controller = controller;
        this._onBrightnessChanged = onBrightnessChanged;
        this._syncing = false;

        this._icon = new St.Icon({
            icon_name: 'display-brightness-symbolic',
            style_class: 'system-status-icon',
        });
        this.add_child(this._icon);

        this._menuItem = new PopupMenu.PopupBaseMenuItem({ activate: false });
        this._slider = new Slider.Slider(this._controller.getBrightness() / 100);
        this._slider.accessible_name = 'Monitor Brightness';

        this._menuItem.add_child(new St.Icon({
            icon_name: 'display-brightness-symbolic',
            style_class: 'popup-menu-icon',
        }));
        this._menuItem.add_child(this._slider);
        this.menu.addMenuItem(this._menuItem);

        this._sliderChangedId = this._slider.connect('notify::value', () => {
            if (this._syncing)
                return;

            const percent = Math.round(this._slider.value * 100);
            this._applyBrightness(percent, false);
        });

        this._scrollId = this.connect('scroll-event', (_actor, event) => {
            return this._onScroll(event);
        });
    }

    _onScroll(event) {
        const direction = event.get_scroll_direction();
        let delta = 0;

        if (direction === Clutter.ScrollDirection.UP) {
            delta = SCROLL_STEP;
        } else if (direction === Clutter.ScrollDirection.DOWN) {
            delta = -SCROLL_STEP;
        } else if (direction === Clutter.ScrollDirection.SMOOTH) {
            const [, dy] = event.get_scroll_delta();
            if (dy < 0)
                delta = SCROLL_STEP;
            else if (dy > 0)
                delta = -SCROLL_STEP;
        }

        if (delta === 0)
            return Clutter.EVENT_PROPAGATE;

        const next = Math.max(0, Math.min(100, this._controller.getBrightness() + delta));
        this._applyBrightness(next, true);

        return Clutter.EVENT_STOP;
    }

    _applyBrightness(percent, syncSlider) {
        if (percent === this._controller.getBrightness())
            return;

        this._controller.setBrightness(percent);
        if (syncSlider)
            this.syncBrightness(percent);
        this._onBrightnessChanged?.(percent);
    }

    syncBrightness(percent) {
        this._syncing = true;
        this._slider.value = percent / 100;
        this._syncing = false;
    }

    destroy() {
        if (this._scrollId) {
            this.disconnect(this._scrollId);
            this._scrollId = null;
        }
        if (this._sliderChangedId) {
            this._slider.disconnect(this._sliderChangedId);
            this._sliderChangedId = null;
        }
        super.destroy();
    }
});

export default class SimpleBrightChangerExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        const savedBrightness = this._settings.get_int('brightness');

        this._controller = new SoftwareBrightnessController(savedBrightness);
        this._indicator = new BrightnessPanelButton(
            this._controller,
            percent => this._settings.set_int('brightness', percent)
        );

        Main.panel.addToStatusArea(this.uuid, this._indicator);

        this._settingsChangedId = this._settings.connect('changed::brightness', () => {
            const updated = this._settings.get_int('brightness');
            if (updated !== this._controller.getBrightness()) {
                this._controller.setBrightness(updated);
                this._indicator.syncBrightness(updated);
            }
        });
    }

    disable() {
        if (this._settingsChangedId && this._settings) {
            this._settings.disconnect(this._settingsChangedId);
            this._settingsChangedId = null;
        }
        this._settings = null;

        if (this._indicator) {
            this._indicator.destroy();
            this._indicator = null;
        }
        if (this._controller) {
            this._controller.destroy();
            this._controller = null;
        }
    }
}