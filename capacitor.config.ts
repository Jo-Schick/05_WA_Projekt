import type { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';

const config: CapacitorConfig = {
    appId: 'de.hsos.wa.booktrace',
    appName: 'BookTrace',
    webDir: 'www',
    plugins: {
        Keyboard: {
            resize: KeyboardResize.Body,
            style: KeyboardStyle.Default,
            resizeOnFullScreen: true,
            autoBackdropColor: 'auto',
        },
    },
};

export default config;
