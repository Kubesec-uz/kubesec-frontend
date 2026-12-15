/**
 * Screens whose API does not exist yet show the design's sample data when this is on, and say
 * that they are not available when it is off. The list of those screens is in README.md.
 */
export const mocksEnabled = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
