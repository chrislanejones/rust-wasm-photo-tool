// The question a save asks when its file changed on disk since this app last
// wrote or opened it (Night 7, ADR-117 §8). save.ts asks; the dialog in
// components/ProjectFileChangedDialog.tsx answers. Kept in a store so the save
// code needs no React.
import { create } from "zustand";

export type FileChangedChoice = "replace" | "saveAs" | "cancel";

interface Question {
  readonly name: string;
  answer(choice: FileChangedChoice): void;
}

export const useFileChangedStore = create<{ question: Question | null }>(() => ({ question: null }));

/** Ask what to do with the changed file `name`. Only one question is open at
 *  a time: a new one cancels the last. */
export function askFileChanged(name: string): Promise<FileChangedChoice> {
  useFileChangedStore.getState().question?.answer("cancel");
  return new Promise((resolve) => {
    const question: Question = {
      name,
      answer(choice) {
        if (useFileChangedStore.getState().question === question) useFileChangedStore.setState({ question: null });
        resolve(choice);
      },
    };
    useFileChangedStore.setState({ question });
  });
}
