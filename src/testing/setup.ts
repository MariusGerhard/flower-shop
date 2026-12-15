/**
 * Runs before every test. Test files can share one browser storage, so a language that one of them
 * has chosen would otherwise decide the texts in the next one, depending on their order.
 */
beforeEach(() => localStorage.clear());
