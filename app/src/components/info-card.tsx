import { ReactNode } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { InfoIcon } from "@/components/icons";
import { PrimaryButton } from "@/components/primary-button";
import { colors, type } from "@/theme";

const SCRIM_OPACITY = 0.4;

type Props = {
    visible: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
};

// The info sheet pattern from 10: one centred card holding the whole topic,
// scrolling rather than shrinking its text. It appears without animation,
// since motion is a closed list. Used on screens 20, 26 and 27.
export function InfoCard({ visible, title, onClose, children }: Props) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onClose}
        >
            <View style={styles.container}>
                <Pressable
                    style={[StyleSheet.absoluteFill, styles.scrim]}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                />
                <View style={styles.card} accessibilityViewIsModal>
                    <ScrollView
                        style={styles.scroll}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.tile}>
                            <InfoIcon color={colors.sage} size={22} />
                        </View>
                        <Text style={styles.title}>{title}</Text>
                        {children}
                    </ScrollView>
                    <PrimaryButton
                        label="Got it"
                        onPress={onClose}
                        style={styles.button}
                    />
                </View>
            </View>
        </Modal>
    );
}

// A small uppercase heading, for a topic with parts
export function InfoEyebrow({ children }: { children: string }) {
    return <Text style={styles.eyebrow}>{children}</Text>;
}

export function InfoText({ children }: { children: ReactNode }) {
    return <Text style={styles.body}>{children}</Text>;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: "center",
        padding: 24,
        paddingVertical: 64,
    },
    scrim: {
        backgroundColor: colors.forest,
        opacity: SCRIM_OPACITY,
    },
    card: {
        maxHeight: "100%",
        backgroundColor: colors.surface,
        borderRadius: 20,
        padding: 24,
    },
    scroll: {
        flexGrow: 0,
    },
    tile: {
        width: 46,
        height: 46,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.sageFill,
        marginBottom: 16,
    },
    title: {
        ...type.title3,
        letterSpacing: -0.2,
        color: colors.ink,
    },
    eyebrow: {
        ...type.footnote,
        fontWeight: "700",
        letterSpacing: 0.4,
        textTransform: "uppercase",
        color: colors.forest,
        marginTop: 18,
    },
    body: {
        ...type.body,
        color: colors.muted,
        marginTop: 6,
    },
    button: {
        marginTop: 20,
    },
});
