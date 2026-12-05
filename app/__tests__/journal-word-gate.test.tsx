// REQ_F204: a journal entry under 10 words is rejected, and the user is
// prompted to add more: the counter shows the target and Done stays disabled.
// Only the user's own words count, never a template's headings (CP-68). A
// template's headings are fixed text with a box under each (CP-70). The
// backend checks the plain 10-word floor again (tested in pytest).
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import JournalScreen from "@/app/check-in/journal";
import {
    CheckInContext,
    CheckInDraft,
    composeJournal,
    countSectionWords,
    countWords,
} from "@/contexts/check-in";

jest.mock("expo-router", () => ({
    router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

const NINE_WORDS = "Today was long and I feel quite tired now";
const TEN_WORDS = "Today was long and I feel quite tired right now";

const REFLECTION_HEADINGS = [
    "What went well today:",
    "What was hard:",
    "What might help tomorrow:",
];

// The draft as the screen last left it, for checking what would be sent
let latest: CheckInDraft | null = null;

// The journal screen inside a working check-in context
function Journal({
    text = "",
    template = null,
    sections = [],
}: {
    text?: string;
    template?: string | null;
    sections?: string[];
}) {
    const [draft, setDraft] = useState<CheckInDraft>({
        mood: 3,
        sleep_quality: 3,
        anxiety: 3,
        social_connectedness: 3,
        journal_text: text,
        template_used: template,
        sections,
    });
    latest = draft;
    const box = {
        draft,
        update: (changes: Partial<CheckInDraft>) =>
            setDraft((current) => ({ ...current, ...changes })),
        response: null,
        setResponse: () => {},
    };
    return (
        <CheckInContext.Provider value={box}>
            <JournalScreen />
        </CheckInContext.Provider>
    );
}

function doneButton() {
    return screen.getByRole("button", { name: "Done" });
}

beforeEach(() => {
    jest.clearAllMocks();
    latest = null;
});

describe("countWords", () => {
    test("counts words split by any spaces or line breaks", () => {
        expect(countWords(NINE_WORDS)).toBe(9);
        expect(countWords("  one\ntwo   three\t four  ")).toBe(4);
    });

    test("an empty or blank entry has no words", () => {
        expect(countWords("")).toBe(0);
        expect(countWords("   \n  ")).toBe(0);
    });
});

describe("free-form", () => {
    test("REQ_F204: nine words keep Done disabled and show the target", async () => {
        await render(<Journal text={NINE_WORDS} />);

        expect(screen.getByText("9 / 10 words")).toBeOnTheScreen();
        expect(doneButton()).toBeDisabled();
        await fireEvent.press(doneButton());
        expect(router.replace).not.toHaveBeenCalled();
    });

    test("REQ_F204: ten words enable Done, which submits", async () => {
        await render(<Journal text={TEN_WORDS} />);

        expect(screen.getByText("10 words")).toBeOnTheScreen();
        expect(doneButton()).toBeEnabled();
        await fireEvent.press(doneButton());
        expect(router.replace).toHaveBeenCalledWith("/check-in/processing");
    });

    test("REQ_F204: typing the tenth word enables Done", async () => {
        await render(<Journal />);
        expect(doneButton()).toBeDisabled();

        await fireEvent.changeText(screen.getByDisplayValue(""), TEN_WORDS);

        expect(doneButton()).toBeEnabled();
    });
});

describe("templates (CP-70)", () => {
    test("CP-68: only the words in the boxes count", () => {
        expect(countSectionWords(["my exam went well", "", "sleep early"])).toBe(6);
        expect(countSectionWords(["", "", ""])).toBe(0);
    });

    test("the text sent keeps the headings, with the user's words under them", () => {
        const sent = composeJournal(null, REFLECTION_HEADINGS, [
            "my exam",
            "",
            "sleep early",
        ]);
        expect(sent).toBe(
            "What went well today:\nmy exam\n\nWhat was hard:\n\nWhat might help tomorrow:\nsleep early",
        );
    });

    test("an intro line comes first", () => {
        const sent = composeJournal("Today I'm grateful for", ["Something small:"], ["tea"]);
        expect(sent).toBe("Today I'm grateful for\n\nSomething small:\ntea");
    });

    test("headings are fixed text, not something the user can edit", async () => {
        await render(<Journal template="self_reflection" sections={["", "", ""]} />);

        for (const heading of REFLECTION_HEADINGS) {
            expect(screen.getByText(heading)).toBeOnTheScreen();
            expect(screen.queryByDisplayValue(heading)).not.toBeOnTheScreen();
        }
    });

    test("CP-68: an untouched template does not unlock Done", async () => {
        await render(<Journal template="gratitude" sections={["", "", ""]} />);

        expect(screen.getByText("0 / 10 words")).toBeOnTheScreen();
        expect(doneButton()).toBeDisabled();
    });

    test("REQ_F204: ten words across the boxes unlock Done and are sent under their headings", async () => {
        await render(<Journal template="self_reflection" sections={["", "", ""]} />);

        await fireEvent.changeText(
            screen.getByLabelText("What went well today:"),
            "My exam went better than I expected",
        );
        await fireEvent.changeText(
            screen.getByLabelText("What might help tomorrow:"),
            "Sleeping early tonight",
        );

        expect(screen.getByText("10 words")).toBeOnTheScreen();
        expect(doneButton()).toBeEnabled();
        expect(latest?.journal_text).toBe(
            "What went well today:\nMy exam went better than I expected\n\nWhat was hard:\n\nWhat might help tomorrow:\nSleeping early tonight",
        );
        expect(latest?.template_used).toBe("self_reflection");
    });
});
