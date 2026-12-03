// Test-only stand-ins for native modules that do not exist under Jest.
// Each library ships its own; this file only switches them on.

// Gesture handler (the template sheet's drag)
require("react-native-gesture-handler/jestSetup");

// Safe-area insets: every screen reads them, and Jest has no device
jest.mock(
    "react-native-safe-area-context",
    () => require("react-native-safe-area-context/jest/mock").default,
);

// Gesture handler queues a step that hands the UI thread's runtime to native
// code, using Worklets' getUIRuntimeHolder. Jest has no UI thread, and the
// call throws after the test has finished. Left undefined, the step is
// skipped; the rest of Worklets is the real module.
jest.mock("react-native-worklets", () => ({
    ...jest.requireActual("react-native-worklets"),
    getUIRuntimeHolder: undefined,
}));
