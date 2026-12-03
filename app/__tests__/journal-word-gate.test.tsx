// REQ_F204: a journal entry under 10 words is rejected, and the user is
// prompted to add more: the counter shows the target and Done stays disabled.
// The backend checks the same minimum again (tested in pytest).
import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import JournalScreen from "@/app/check-in/journal";
import {
    CheckInContext,
    CheckInDraft,
    countWords,
} from "@/contexts/check-in";

jest.mock("expo-router", () => ({
    router: { replace: jest.fn(), push: jest.fn(), back: jest.fn() },
}));

const NINE_WORDS = "Today was long and I feel quite tired now";
const TEN_WORDS = "Today was long and I feel quite tired right now";

// The journal screen inside a working check-in context, starting from `text`
function Journal({ text }: { text: string }) {
    const [draft, setDraft] = useState<CheckInDraft>({
        mood: 3,
        sleep_quality: 3,
        anxiety: 3,
        social_connectedness: 3,
        journal_text: text,
        template_used: null,
    });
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
    await render(<Journal text="" />);
    expect(doneButton()).toBeDisabled();

    await fireEvent.changeText(screen.getByDisplayValue(""), TEN_WORDS);

    expect(doneButton()).toBeEnabled();
});
