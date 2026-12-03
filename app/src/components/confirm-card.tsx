import { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PressableScale } from "@/components/pressable-scale";
import { useBackToClose } from "@/lib/use-back-to-close";
import { colors, type } from "@/theme";

const SCRIM_OPACITY = 0.4;

type Props = {
    icon: ReactNode;
    tileColor: string;
    title: string;
    body: string;
    confirmLabel: string;
    confirmColor: string;
    onConfirm: () => void;
    onCancel: () => void;
    // The second button, if it is not a plain Cancel, such as "Leave without
    // saving". Tapping outside and Android back still call onCancel.
    secondaryLabel?: string;
    onSecondary?: () => void;
};

// A centred confirmation card over a scrim, drawn from screen 25's modal.
export function ConfirmCard({
    icon,
    tileColor,
    title,
    body,
    confirmLabel,
    confirmColor,
    onConfirm,
    onCancel,
    secondaryLabel = "Cancel",
    onSecondary = onCancel,
}: Props) {
    // The Android back button cancels, like tapping outside
    useBackToClose(true, onCancel);

    return (
        <View style={[StyleSheet.absoluteFill, styles.container]}>
            <Pressable
                style={[StyleSheet.absoluteFill, styles.scrim]}
                onPress={onCancel}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
            />
            <View style={styles.card} accessibilityViewIsModal>
                <View style={[styles.tile, { backgroundColor: tileColor }]}>
                    {icon}
                </View>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.body}>{body}</Text>
                <View style={styles.actions}>
                    <PressableScale
                        style={[
                            styles.confirm,
                            { backgroundColor: confirmColor },
                        ]}
                        onPress={onConfirm}
                        accessibilityRole="button"
                    >
                        <Text style={styles.confirmLabel}>{confirmLabel}</Text>
                    </PressableScale>
                    <PressableScale
                        style={styles.cancel}
                        onPress={onSecondary}
                        accessibilityRole="button"
                    >
                        <Text style={styles.cancelLabel}>{secondaryLabel}</Text>
                    </PressableScale>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        justifyContent: "center",
        padding: 28,
    },
    scrim: {
        backgroundColor: colors.forest,
        opacity: SCRIM_OPACITY,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 24,
    },
    tile: {
        width: 46,
        height: 46,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 16,
    },
    title: {
        ...type.title3,
        letterSpacing: -0.2,
        color: colors.ink,
    },
    body: {
        ...type.body,
        lineHeight: 27,
        color: colors.muted,
        marginTop: 10,
    },
    actions: {
        gap: 10,
        marginTop: 22,
    },
    confirm: {
        minHeight: 44,
        borderRadius: 16,
        padding: 15,
        alignItems: "center",
        justifyContent: "center",
    },
    confirmLabel: {
        ...type.headline,
        fontSize: 16,
        color: colors.surface,
    },
    cancel: {
        minHeight: 44,
        borderRadius: 16,
        padding: 13,
        alignItems: "center",
        justifyContent: "center",
    },
    cancelLabel: {
        ...type.headline,
        fontSize: 16,
        color: colors.muted,
    },
});
