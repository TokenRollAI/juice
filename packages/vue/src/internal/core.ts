// During development both adapters use the same module graph. The package build
// compiles the original, framework-neutral core into this slot, including its
// declarations. Vue applications never have to install the React package.
export * from '@tokenroll/juice/core';
