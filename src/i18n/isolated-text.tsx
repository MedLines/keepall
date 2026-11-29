import { Fragment } from "react";

/** Stands in for the user text in a message that IsolatedText renders: a private-use character no message contains. */
export const USER_TEXT = "";

/**
 * A translated sentence with user text (a collection or tag name) in its own <bdi>, so the name keeps its
 * own direction without isolate()'s invisible marks: the accessible name and copied text read exactly as
 * the sentence and the name. Pass USER_TEXT as the placeholder's value:
 * `<IsolatedText message={t("createNamed", { name: USER_TEXT })} text={name} />`.
 */
export function IsolatedText({ message, text }: { message: string; text: string }) {
  const [first, ...rest] = message.split(USER_TEXT);
  return <>{first}{rest.map((part, index) => <Fragment key={index}><bdi>{text}</bdi>{part}</Fragment>)}</>;
}
