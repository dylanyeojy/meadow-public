// Android tints a field it has autofilled (a saved email or password) yellow.
// The config plugin makes that tint transparent in the app's theme, so the
// login and register fields keep the design's look (Dylan, 22 November 2026).
// Only a built APK shows it; Expo Go uses its own theme.
const { setTransparentAutofill } = require("../plugins/with-transparent-autofill");

function appTheme() {
    return {
        resources: {
            style: [
                {
                    $: { name: "AppTheme", parent: "Theme.AppCompat.Light.NoActionBar" },
                    item: [],
                },
            ],
        },
    };
}

test("the app theme's autofill highlight is transparent", () => {
    const styles = setTransparentAutofill(appTheme());

    const theme = styles.resources.style.find(
        (style: { $: { name: string } }) => style.$.name === "AppTheme",
    );
    expect(theme.item).toContainEqual({
        _: "@android:color/transparent",
        $: { name: "android:autofilledHighlight" },
    });
});
