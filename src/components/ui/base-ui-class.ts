import { cn } from "@/lib/utils";

/** A Base UI className: a string, or a function of the part's state that returns one. */
type PartClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Puts a part's shared classes ahead of the caller's, keeping a state function a state function. A caller's class
 * that conflicts with a shared one (my-0 against my-1) replaces it, through cn's Tailwind-aware merge. */
export function withBaseClass<State>(base: string, className: PartClassName<State>): PartClassName<State> {
  if (typeof className === "function") return (state: State) => joinClasses(base, className(state));
  return joinClasses(base, className);
}

function joinClasses(base: string, className: string | undefined) {
  return className ? cn(base, className) : base;
}
