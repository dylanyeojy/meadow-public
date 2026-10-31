import {
    View,
    StyleSheet,
    Text,
    TextInput,
    KeyboardAvoidingView,
    Image,
    ScrollView,
} from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { type, colors, inputFont } from "@/theme";
import * as icon from "@/components/icons";
import { router } from "expo-router";
import { PressableScale } from "@/components/pressable-scale";

export default function LoginScreen() {
    const [passwordVisible, setPasswordVisible] = useState(false);

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    contentContainerStyle={styles.middle}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.header}>
                        {/* Logo part */}
                        <View style={styles.logoTile}>
                            <icon.SproutIcon color={colors.surface} size={32} />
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
                        <View>
                            <Text style={styles.label}>Email</Text>
                            <TextInput
                                style={styles.input}
                                autoCapitalize="none"
                                autoComplete="email"
                                keyboardType="email-address"
                            />
                        </View>

                        <View>
                            <Text style={styles.label}>Password</Text>
                            <View style={styles.passwordBox}>
                                <TextInput
                                    style={
                                        passwordVisible
                                            ? [
                                                  styles.passwordInput,
                                                  { letterSpacing: 1 },
                                              ]
                                            : styles.passwordInput
                                    }
                                    secureTextEntry={!passwordVisible}
                                />
                                <PressableScale
                                    style={styles.eyeTap}
                                    onPress={() =>
                                        setPasswordVisible(!passwordVisible)
                                    }
                                >
                                    {passwordVisible ? (
                                        <icon.EyeOnIcon
                                            color={colors.sage}
                                            size={20}
                                        />
                                    ) : (
                                        <icon.EyeOffIcon
                                            color={colors.sage}
                                            size={20}
                                        />
                                    )}
                                </PressableScale>
                            </View>
                        </View>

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

                        <PressableScale
                            style={styles.loginButton}
                            onPress={() => router.replace("/")}
                        >
                            <Text style={styles.loginText}>Log In</Text>
                        </PressableScale>

                        <View style={styles.dividerRow}>
                            <View style={styles.dividerLine} />
                            <Text style={styles.dividerText}>or</Text>
                            <View style={styles.dividerLine} />
                        </View>

                        <PressableScale
                            style={[styles.googleButton]}
                            onPress={() => router.replace("/")}
                        >
                            <Image
                                source={require("@/assets/images/google-logo.png")}
                                style={styles.googleLogo}
                            />
                            <Text style={[styles.googleText]}>
                                Continue with Google
                            </Text>
                        </PressableScale>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
            <View style={styles.footer}>
                <Text style={styles.footerText}>New here?</Text>
                <PressableScale
                    onPress={() =>
                        router.replace("/")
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
        backgroundColor: colors.sage,
        justifyContent: "center",
        alignItems: "center",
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
    label: {
        ...type.subhead,
        fontWeight: "500",
        color: colors.muted,
        marginBottom: 7,
    },
    input: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 15,
        paddingHorizontal: 16,
        fontFamily: inputFont,
        fontSize: type.body.fontSize,
        color: colors.ink,
    },
    passwordBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 15,
        paddingHorizontal: 16,
    },
    passwordInput: {
        flex: 1,
        padding: 0,
        fontFamily: inputFont,
        fontSize: type.body.fontSize,
        color: colors.ink,
        letterSpacing: 3,
    },
    eyeTap: {
        width: 44,
        height: 44,
        marginVertical: -14,
        marginRight: -6,
        justifyContent: "center",
        alignItems: "center",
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
    loginButton: {
        backgroundColor: colors.sage,
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 4,
    },
    loginText: {
        ...type.headline,
        color: colors.surface,
        textAlign: "center",
        includeFontPadding: false,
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
        fontSize: 16,
    },
    googleText: {
        ...type.headline,
        color: colors.ink,
        textAlign: "center",
        includeFontPadding: false,
    },
    googleLogo: {
        width: 20,
        height: 20,
        // top: -1,
    },
});
