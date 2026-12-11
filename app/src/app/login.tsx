import {
    View,
    StyleSheet,
    Text,
    KeyboardAvoidingView,
    Image,
    ScrollView,
} from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { type, colors, logoShadow } from "@/theme";
import { MeadowLogo } from "@/components/meadow-logo";
import { router } from "expo-router";
import { PressableScale } from "@/components/pressable-scale";
import { PrimaryButton } from "@/components/primary-button";
import { InputField } from "@/components/input-field";
import { PasswordField } from "@/components/password-field";
import { supabase } from "@/lib/supabase";

const GOOGLE_SIGN_IN = false;

export default function LoginScreen() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [loginError, setLoginError] = useState<string | undefined>(undefined);
    const emailLooksValid = /^\S+@\S+\.\S+$/.test(email.trim());

    const emailError =
        submitted && !emailLooksValid ? "Enter a valid email." : undefined;

    const passwordError =
        submitted && password.trim() === ""
            ? "Enter your password."
            : undefined;

    async function handleLogin() {
        setSubmitted(true);
        setLoginError(undefined);

        if (!emailLooksValid || password.trim() === "") return;

        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        });
        if (error) {
            console.log(error);
            setLoginError(
                // Supabase returns the same error for a wrong password and an
                // email with no account, so nobody can use login to find out
                // whether someone uses Meadow. The wording covers both.
                error.code === "invalid_credentials"
                    ? "No account matches that email and password."
                    : "Couldn't log in. Try again.",
            );
            return;
        }
        // No navigation here: the sign-in gate reads the profile and opens
        // Home, or onboarding if setup was never finished
    }

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    contentContainerStyle={styles.middle}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        {/* Logo part: the outer tile casts the shadow, the inner one clips the logo's corners */}
                        <View style={styles.logoTile} testID="meadow-logo-tile">
                            <View style={styles.logoClip}>
                                <MeadowLogo size={60} />
                            </View>
                        </View>
                        <View>
                            <Text style={styles.title}>Welcome Back</Text>
                            <Text style={styles.subtitle}>
                                Let's check in with how you're doing.
                            </Text>
                        </View>
                    </View>
                    {/* Form Inputs */}
                    <View style={styles.form}>
                        <InputField
                            label="Email"
                            autoCapitalize="none"
                            autoComplete="email"
                            keyboardType="email-address"
                            value={email}
                            onChangeText={(text) => {
                                setEmail(text);
                                setLoginError(undefined);
                            }}
                            error={emailError}
                        />

                        <PasswordField
                            label="Password"
                            value={password}
                            onChangeText={(text) => {
                                setPassword(text);
                                setLoginError(undefined);
                            }}
                            error={passwordError ?? loginError}
                        />

                        <PressableScale
                            style={styles.forgetPassword}
                            hitSlop={{
                                top: 14,
                                bottom: 14,
                                left: 8,
                                right: 8,
                            }}
                        >
                            <Text style={styles.forgetPasswordText}>
                                Forgot Password?
                            </Text>
                        </PressableScale>

                        <PrimaryButton
                            label="Log in"
                            onPress={handleLogin}
                            style={{ marginTop: 4 }}
                        />

                        {/* Google sign-in is cut for CP2 (CP-60, REQ_F102), so
                            the divider and button are hidden. Set
                            GOOGLE_SIGN_IN to true if it returns. */}
                        {GOOGLE_SIGN_IN && (
                            <>
                                <View style={styles.dividerRow}>
                                    <View style={styles.dividerLine} />
                                    <Text style={styles.dividerText}>or</Text>
                                    <View style={styles.dividerLine} />
                                </View>

                                <PressableScale
                                    style={[styles.googleButton]}
                                    onPress={() => {}}
                                >
                                    <Image
                                        source={require("@/assets/images/google-logo.png")}
                                        style={styles.googleLogo}
                                    />
                                    <Text style={[styles.googleText]}>
                                        Continue with Google
                                    </Text>
                                </PressableScale>
                            </>
                        )}
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <View style={styles.footer}>
                <Text style={styles.footerText}>New here?</Text>
                <PressableScale
                    onPress={() =>
                        router.push("/register")
                    } /* change this to register screen later*/
                    hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }}
                >
                    <Text style={styles.footerLink}>Create an account</Text>
                </PressableScale>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 24,
    },
    middle: {
        flexGrow: 1,
        justifyContent: "center",
    },
    footer: {
        justifyContent: "center",
        paddingTop: 24,
        paddingBottom: 30,
        flexDirection: "row",
        gap: 4,
        alignItems: "baseline",
    },
    footerText: {
        ...type.subhead,
        fontWeight: "400",
        color: colors.muted,
    },
    footerLink: {
        ...type.subhead,
        fontWeight: "700",
        color: colors.sage,
    },
    header: {
        alignItems: "center",
        gap: 16,
        marginBottom: 38,
    },
    logoTile: {
        width: 60,
        height: 60,
        borderRadius: 20,
        boxShadow: logoShadow,
    },
    logoClip: {
        width: 60,
        height: 60,
        borderRadius: 20,
        overflow: "hidden",
    },
    title: {
        ...type.largeTitle,
        color: colors.ink,
        lineHeight: 39,
        textAlign: "center",
    },
    subtitle: {
        ...type.body,
        marginTop: 4,
        textAlign: "center",
        color: colors.muted,
    },
    form: {
        gap: 16,
    },
    keyboard: {
        flex: 1,
    },
    forgetPassword: {
        alignSelf: "flex-end",
        marginTop: -10,
    },
    forgetPasswordText: {
        ...type.footnote,
        fontWeight: "500",
        color: colors.muted,
    },
    dividerRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginVertical: 6,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: colors.border,
    },
    dividerText: {
        ...type.caption,
        color: colors.muted,
        fontWeight: "400",
        fontSize: 12,
        includeFontPadding: false,
        top: -1.5,
    },
    googleButton: {
        backgroundColor: colors.surface,
        borderRadius: 16,
        paddingVertical: 14,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row",
        gap: 10,
        borderColor: colors.border,
        borderWidth: 1,
    },
    googleText: {
        ...type.headline,
        color: colors.ink,
        textAlign: "center",
        includeFontPadding: false,
        fontSize: 16,
    },
    googleLogo: {
        width: 20,
        height: 20,
        // top: -1,
    },
});
