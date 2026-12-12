import { version, type ReactElement, type Ref } from 'react';

// Keep retained content out of the tab order until it becomes visible again.
// React 18 forwards this as a custom attribute, so presence needs the empty
// string. React 19 and the current JSX types use the boolean representation.
export const inertValue = (Number.parseInt(version, 10) >= 19 ? true : '') as true;

// Reading the wrong location invokes a development warning getter. React 18
// puts the ref directly on the element, React 19 puts it on props.
export function getElementRef<T>(element: ReactElement): Ref<T> | undefined {
  return (
    Object.getOwnPropertyDescriptor(element.props, 'ref')?.value ??
    Object.getOwnPropertyDescriptor(element, 'ref')?.value
  );
}
