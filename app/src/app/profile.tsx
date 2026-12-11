import { useState } from "react";
import {
    KeyboardAvoidingView,
    Linking,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackLink } from "@/components/back-link";
import { InputField } from "@/components/input-field";
import { PressableScale } from "@/components/pressable-scale";
import { ConfirmCard } from "@/components/confirm-card";
import { useBackToClose } from "@/lib/use-back-to-close";
import {
    EyeOffIcon,
    EyeOnIcon,
    PencilIcon,
    TrashIcon,
} from "@/components/icons";
import { useProfile, useSession } from "@/contexts/session";
import {
    deleteAccount,
    removeApiKey,
    saveApiKey,
    updateProfile,
} from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Profile, ProfileUpdate } from "@/types/api";
import { colors, inputFont, type } from "@/theme";

// A fixed mask: the stored key is never sent back to the app (NF002)
const KEY_MASK = "••••••••••••••••••••";

type Field = "name" | "university" | "course" | "year_of_study";
const FIELDS: Field[] = ["name", "university", "course", "year_of_study"];

// The four text fields as saved, with an empty string for one never filled in
function savedValues(profile: Profile): Record<Field, string> {
    return {
        name: profile.name,
        university: profile.university ?? "",
        course: profile.course ?? "",
        year_of_study: profile.year_of_study ?? "",
    };
}

// The key field's states, decision 15 in 10. The screen holds the draft, so
// the header's Save can send it with the other fields.
function ApiKeyField({
    hasKey,
    editing,
    draft,
    visible,
    onChangeDraft,
    onToggleVisible,
    onEdit,
    onCancel,
    onRemove,
}: {
    hasKey: boolean;
    editing: boolean;
    draft: string;
    visible: boolean;
    onChangeDraft: (text: string) => void;
    onToggleVisible: () => void;
    onEdit: () => void;
    onCancel: () => void;
    onRemove: () => void;
}) {
    const typing = editing || !hasKey;

    return (
        <>
            <View style={styles.keyBox}>
                {typing ? (
                    <TextInput
                        style={styles.keyInput}
                        value={draft}
                        onChangeText={onChangeDraft}
                        // Editing a saved key shows the mask until you type; the
                        // stored key itself never comes back to the app (NF002)
                        placeholder={hasKey ? KEY_MASK : "Paste your Gemini key"}
                        placeholderTextColor={colors.tertiary}
                        secureTextEntry={!visible}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoFocus={editing}
                        accessibilityLabel="Your own Gemini key"
                    />
                ) : (
                    <Text
                        style={styles.keyMask}
                        accessibilityLabel="A key is saved"
                    >
                        {KEY_MASK}
                    </Text>
                )}
                {typing ? (
                    // The eye shows only the key being typed, never a saved one
                    <PressableScale
                        style={styles.keyAction}
                        onPress={onToggleVisible}
                        accessibilityRole="button"
                        accessibilityLabel={visible ? "Hide key" : "Show key"}
                    >
                        {visible ? (
                            <EyeOnIcon color={colors.sage} size={20} />
                        ) : (
                            <EyeOffIcon color={colors.sage} size={20} />
                        )}
                    </PressableScale>
                ) : (
                    <PressableScale
                        style={styles.keyAction}
                        onPress={onEdit}
                        accessibilityRole="button"
                        accessibilityLabel="Edit key"
                    >
                        <Text style={styles.linkLabel}>Edit</Text>
                    </PressableScale>
                )}
            </View>

            {/* Saving the typed key is the header's Save (decision 41) */}
            {editing && (
                <View style={styles.keyActions}>
                    <PressableScale
                        style={styles.textButton}
                        onPress={onRemove}
                        accessibilityRole="button"
                    >
                        <Text style={styles.removeLabel}>Remove key</Text>
                    </PressableScale>
                    <View style={styles.keyActionsEnd}>
                        <PressableScale
                            style={styles.textButton}
                            onPress={onCancel}
                            accessibilityRole="button"
                        >
                            <Text style={styles.cancelLabel}>Cancel</Text>
                        </PressableScale>
                    </View>
                </View>
            )}
        </>
    );
}

// Screen 25. One Save at the top right sends every changed field (decision
// 41, replacing decision 36): PATCH /profile with only the fields that
// changed (REQ_F106), and the new key through PUT /profile/api-key (NF002).
// Google AI Studio's API key page, where a free Gemini key is made (CP-79)
const AI_STUDIO_KEY_URL = "https://aistudio.google.com/apikey";

function openAiStudio() {
    Linking.openURL(AI_STUDIO_KEY_URL);
}

export default function ProfileScreen() {
    const { setProfile } = useSession();
    const profile = useProfile();
    const saved = savedValues(profile);

    const [values, setValues] = useState(saved);
    const hasKey = profile.has_api_key; // never the key itself (NF002)
    const [editingKey, setEditingKey] = useState(false);
    const [keyDraft, setKeyDraft] = useState("");
    const [keyVisible, setKeyVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [confirming, setConfirming] = useState<"leave" | "delete" | null>(
        null,
    );

    // What Save would send: each field that differs from what is saved. A
    // field left empty keeps its saved value, since form errors are not
    // designed.
    const changes: ProfileUpdate = {};
    for (const field of FIELDS) {
        const value = values[field].trim();
        if (value !== "" && value !== saved[field]) {
            changes[field] = value;
        }
    }
    const newKey = keyDraft.trim();
    const dirty = Object.keys(changes).length > 0 || newKey !== "";

    function setField(field: Field, text: string) {
        setValues((current) => ({ ...current, [field]: text }));
    }

    function closeKeyEditor() {
        setEditingKey(false);
        setKeyDraft("");
        setKeyVisible(false);
    }

    // True if everything saved. If anything fails, the edits stay on screen
    // with Save still on, so the user can try again; nothing claims to have
    // saved.
    async function save(): Promise<boolean> {
        if (!dirty || saving) {
            return false;
        }
        // The fields as they will read once saved: trimmed, and a blank one
        // back to its saved value
        const next = { ...values };
        for (const field of FIELDS) {
            next[field] = values[field].trim() || saved[field];
        }
        setSaving(true);
        try {
            // Each part is recorded as soon as it saves, so if the key fails
            // after the fields saved, only the key is left to save again
            let latest = profile;
            if (Object.keys(changes).length > 0) {
                latest = await updateProfile(changes);
                setProfile(latest);
            }
            setValues(next);
            if (newKey !== "") {
                await saveApiKey(newKey);
                setProfile({ ...latest, has_api_key: true });
                closeKeyEditor();
            }
            return true;
        } catch {
            return false;
        } finally {
            setSaving(false);
        }
    }

    // DELETE /profile/api-key. Its own action, like Log out, so it does not
    // wait for Save. If it fails, the editor stays open and the key stays
    // shown as saved, since it still is.
    async function removeKey() {
        try {
            await removeApiKey();
            setProfile({ ...profile, has_api_key: false });
            closeKeyEditor();
        } catch {}
    }

    // Leaving with unsaved changes asks first (decision 41)
    function leave() {
        if (dirty) {
            setConfirming("leave");
        } else {
            router.back();
        }
    }

    async function saveAndLeave() {
        setConfirming(null);
        if (await save()) {
            router.back();
        }
    }

    function leaveWithoutSaving() {
        setConfirming(null);
        router.back();
    }

    // The Android back button closes the key editor first, like Cancel, then
    // asks before leaving with unsaved changes. An open card handles back
    // itself.
    useBackToClose((editingKey || dirty) && confirming === null, () => {
        if (editingKey) {
            closeKeyEditor();
        } else {
            leave();
        }
    });

    // Ends the session on the server and on the phone. The gate then removes
    // every app screen and opens login, so back cannot return. If the server
    // cannot be reached, the session still ends on this phone.
    async function logOut() {
        const { error } = await supabase.auth.signOut();
        if (error) {
            await supabase.auth.signOut({ scope: "local" });
        }
    }

    // DELETE /account removes everything on the server. The session then
    // ends on this phone only, since the account it belonged to is gone,
    // and the gate opens login as it does after Log out. If the delete
    // fails, the confirmation stays open and the user stays signed in:
    // nothing pretends the account is gone.
    async function deleteAccountForGood() {
        try {
            await deleteAccount();
        } catch {
            return;
        }
        setConfirming(null);
        await supabase.auth.signOut({ scope: "local" });
    }

    const canSave = dirty && !saving;

    return (
        <SafeAreaView style={styles.screen}>
            <KeyboardAvoidingView style={styles.keyboard} behavior="padding">
                <ScrollView
                    contentContainerStyle={styles.content}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={styles.header}>
                        <BackLink label="More" onPress={leave} />
                        {/* Greyed out until something has changed */}
                        <PressableScale
                            style={styles.save}
                            onPress={() => save()}
                            disabled={!canSave}
                            accessibilityRole="button"
                            accessibilityState={{ disabled: !canSave }}
                            accessibilityLabel="Save changes"
                        >
                            <Text
                                style={[
                                    styles.saveLabel,
                                    !canSave && styles.saveLabelOff,
                                ]}
                            >
                                Save
                            </Text>
                        </PressableScale>
                    </View>
                    <Text style={styles.title}>Profile</Text>

                    <View style={styles.form}>
                        <InputField
                            label="Name"
                            autoCapitalize="words"
                            autoComplete="name"
                            value={values.name}
                            onChangeText={(text) => setField("name", text)}
                        />
                        <InputField
                            label="University"
                            autoCapitalize="words"
                            value={values.university}
                            onChangeText={(text) =>
                                setField("university", text)
                            }
                        />
                        <View style={styles.row}>
                            <View style={styles.course}>
                                <InputField
                                    label="Course"
                                    autoCapitalize="words"
                                    value={values.course}
                                    onChangeText={(text) =>
                                        setField("course", text)
                                    }
                                />
                            </View>
                            <View style={styles.year}>
                                <InputField
                                    label="Year"
                                    value={values.year_of_study}
                                    onChangeText={(text) =>
                                        setField("year_of_study", text)
                                    }
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.divider} />

                    {/* Gemini is the default; the backend also takes an OpenAI key (LLM-13) */}
                    <Text style={styles.sectionTitle}>Your own Gemini key</Text>
                    <Text style={styles.sectionBody}>
                        Optional. Paste a Gemini API key from{" "}
                        {/* Only these words open the link: the one exception
                            to the 44px tap target (CP-79) */}
                        <Text
                            style={styles.inlineLink}
                            accessibilityRole="link"
                            onPress={openAiStudio}
                        >
                            Google AI Studio
                        </Text>{" "}
                        to receive AI responses to your check-ins and DASS-21
                        results.
                    </Text>
                    <ApiKeyField
                        hasKey={hasKey}
                        editing={editingKey}
                        draft={keyDraft}
                        visible={keyVisible}
                        onChangeDraft={setKeyDraft}
                        onToggleVisible={() => setKeyVisible(!keyVisible)}
                        onEdit={() => setEditingKey(true)}
                        onCancel={closeKeyEditor}
                        onRemove={removeKey}
                    />
                    {/* §3.3.9's keyless mode in plain words, kept verbatim */}
                    <View style={styles.panel}>
                        <Text style={styles.panelText}>
                            Without a key, you can still check in and see your
                            trends. You just won't get a written reply.{" "}
                            <Text style={styles.panelBold}>
                                Crisis resources always show, key or not.
                            </Text>
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    <View style={styles.accountActions}>
                        <PressableScale
                            style={styles.logOut}
                            onPress={logOut}
                            accessibilityRole="button"
                        >
                            <Text style={styles.logOutLabel}>Log out</Text>
                        </PressableScale>
                        <PressableScale
                            style={styles.deleteAccount}
                            onPress={() => setConfirming("delete")}
                            accessibilityRole="button"
                        >
                            <Text style={styles.deleteLabel}>
                                Delete account
                            </Text>
                        </PressableScale>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

            {confirming === "leave" && (
                <ConfirmCard
                    icon={<PencilIcon color={colors.sageDeep} size={22} />}
                    tileColor={colors.sageFill}
                    title="Save your changes?"
                    body="You've changed your profile but haven't saved it yet."
                    confirmLabel="Save"
                    confirmColor={colors.sage}
                    onConfirm={saveAndLeave}
                    secondaryLabel="Leave without saving"
                    onSecondary={leaveWithoutSaving}
                    onCancel={() => setConfirming(null)}
                />
            )}

            {confirming === "delete" && (
                <ConfirmCard
                    icon={<TrashIcon color={colors.clayInk} size={22} />}
                    tileColor={colors.clayFill}
                    title="Delete account?"
                    body="Deleting your account will permanently remove all of your data: every check-in, journal entry, and memory. This can't be undone."
                    confirmLabel="Delete account"
                    confirmColor={colors.destructive}
                    onConfirm={deleteAccountForGood}
                    onCancel={() => setConfirming(null)}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    keyboard: {
        flex: 1,
    },
    content: {
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
    },
    // "‹ More" on the left and Save on the right, as the design draws them
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    // 44 wide and tall for the tap target, mirroring the back link's padding
    save: {
        minHeight: 44,
        minWidth: 44,
        alignItems: "flex-end",
        justifyContent: "center",
        paddingLeft: 12,
    },
    // The back link's label style, so the two read as a pair
    saveLabel: {
        ...type.callout,
        fontWeight: "700",
        lineHeight: 20,
        includeFontPadding: false,
        color: colors.sage,
    },
    saveLabelOff: {
        color: colors.disabledInk,
    },
    title: {
        ...type.title1,
        color: colors.ink,
        marginTop: 2,
    },
    form: {
        gap: 14,
        marginTop: 18,
    },
    row: {
        flexDirection: "row",
        gap: 12,
    },
    course: {
        flex: 1,
    },
    year: {
        width: 96,
    },
    divider: {
        height: 1,
        backgroundColor: colors.border,
        marginVertical: 22,
    },
    sectionTitle: {
        ...type.headline,
        color: colors.ink,
    },
    sectionBody: {
        ...type.footnote,
        lineHeight: 19.5,
        color: colors.muted,
        marginTop: 4,
    },
    inlineLink: {
        fontWeight: "700",
        color: colors.sage,
        textDecorationLine: "underline",
    },
    keyBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 15,
        paddingHorizontal: 16,
        marginTop: 12,
    },
    keyInput: {
        flex: 1,
        padding: 0,
        fontFamily: inputFont,
        fontSize: type.body.fontSize,
        color: colors.ink,
    },
    keyMask: {
        flex: 1,
        fontFamily: inputFont,
        fontSize: type.body.fontSize,
        color: colors.ink,
    },
    // 44px tall for the tap target, pulled in so the field keeps its height
    keyAction: {
        minWidth: 44,
        height: 44,
        marginVertical: -14,
        marginRight: -6,
        alignItems: "center",
        justifyContent: "center",
    },
    linkLabel: {
        ...type.footnote,
        fontWeight: "700",
        color: colors.sage,
    },
    keyActions: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 10,
    },
    keyActionsEnd: {
        flex: 1,
        flexDirection: "row",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: 8,
    },
    textButton: {
        minHeight: 44,
        justifyContent: "center",
        paddingHorizontal: 8,
    },
    removeLabel: {
        ...type.callout,
        fontWeight: "700",
        color: colors.destructive,
    },
    cancelLabel: {
        ...type.callout,
        fontWeight: "600",
        color: colors.muted,
    },
    panel: {
        backgroundColor: colors.sageFill,
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 16,
        marginTop: 12,
    },
    panelText: {
        ...type.footnote,
        lineHeight: 20,
        color: colors.forest,
    },
    panelBold: {
        fontWeight: "700",
    },
    accountActions: {
        gap: 10,
    },
    logOut: {
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 16,
        paddingVertical: 15,
    },
    logOutLabel: {
        ...type.callout,
        fontWeight: "700",
        color: colors.muted,
    },
    deleteAccount: {
        minHeight: 44,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 16,
        paddingVertical: 15,
    },
    deleteLabel: {
        ...type.callout,
        fontWeight: "700",
        color: colors.destructive,
    },
});
