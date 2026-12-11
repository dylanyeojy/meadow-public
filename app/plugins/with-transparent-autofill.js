// A config plugin, run by EAS when it builds the APK. Android tints a field
// it has autofilled (a saved email or password) yellow; this sets that tint
// to transparent in the app's theme, so the login and register fields keep
// the design's look (Dylan, 22 November 2026). Expo Go ignores it.
const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

// Adds android:autofilledHighlight = transparent to the app's theme in
// styles.xml, given as the parsed XML object Expo works on.
function setTransparentAutofill(styles) {
    return AndroidConfig.Styles.assignStylesValue(styles, {
        add: true,
        parent: AndroidConfig.Styles.getAppThemeGroup(),
        name: "android:autofilledHighlight",
        value: "@android:color/transparent",
    });
}

function withTransparentAutofill(config) {
    return withAndroidStyles(config, (modConfig) => {
        modConfig.modResults = setTransparentAutofill(modConfig.modResults);
        return modConfig;
    });
}

module.exports = withTransparentAutofill;
module.exports.setTransparentAutofill = setTransparentAutofill;
